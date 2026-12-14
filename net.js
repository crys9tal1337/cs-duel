const statusEl = document.getElementById('status-text');
const joinInput = document.getElementById('join-input');

if (typeof THREE === 'undefined' || !THREE.WebGLRenderer) {
  statusEl.style.color = '#f85149';
  statusEl.innerText = 'Ошибка: не найден three.min.js!';
} else if (typeof window.createHumanModel === 'undefined' || typeof init3D === 'undefined') {
  statusEl.style.color = '#f85149';
  statusEl.innerText = 'Ошибка: не загружены models.js или game.js!';
} else {
  statusEl.style.color = '#3fb950';
  statusEl.innerText = '3D-движок и модели загружены! Можно играть.';
}

const urlParams = new URLSearchParams(window.location.search);
if (urlParams.get('room')) joinInput.value = urlParams.get('room').toUpperCase();

let pollTimer = null, pc = null, dc = null;
var isHost = false, vsBot = false, myScore = 0, enemyScore = 0, roomCode = '';
const seenIds = new Set();

const NTFY_BASE = 'https://ntfy.sh';
const ICE_CFG = {
  iceServers: [
    { urls: 'stun:google.com' },
    { urls: 'stun:google.com' },
    { urls: 'stun:google.com' },
    { urls: 'stun:cloudflare.com' },
    { urls: 'stun:nextcloud.com' }
  ]
};

function genRoomCode() {
  const c = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let r = '';
  for (let i = 0; i < 6; i++) r += c[Math.floor(Math.random() * c.length)];
  return r;
}

async function postSignal(topic, payload) {
  const res = await fetch(NTFY_BASE + topic, {
    method: 'POST',
    body: JSON.stringify(payload)
  });
  if (!res.ok) throw new Error('HTTP ' + res.status);
}

function startPolling(topic, onMsg, onErr) {
  if (pollTimer) clearInterval(pollTimer);
  seenIds.clear();
  let failCount = 0;

  const check = async () => {
    try {
      const res = await fetch(NTFY_BASE + topic + '/json?poll=1&since=30s');
      if (!res.ok) throw new Error('Poll err');
      failCount = 0;
      const text = await res.text();
      const lines = text.trim().split('\n');
      for (const line of lines) {
        if (!line) continue;
        try {
          const w = JSON.parse(line);
          if (w.id && seenIds.has(w.id)) continue;
          if (w.id) seenIds.add(w.id);
          if (w.event === 'message' && w.message) {
            onMsg(JSON.parse(w.message));
          }
        } catch (e) {}
      }
    } catch (e) {
      failCount++;
      if (failCount >= 3 && onErr) {
        clearInterval(pollTimer);
        onErr();
      }
    }
  };

  check();
  pollTimer = setInterval(check, 1200);
}

function createPeerConnection(topic) {
  if (pc) { try { pc.close(); } catch (e) {} }
  pc = new RTCPeerConnection(ICE_CFG);
  pc.onicecandidate = e => {
    if (e.candidate && topic) {
      postSignal(topic, { sender: isHost ? 'host' : 'guest', type: 'ice', candidate: e.candidate }).catch(() => {});
    }
  };
  pc.ondatachannel = e => {
    dc = e.channel;
    setupDataChannel();
  };
}

function setupDataChannel() {
  dc.onopen = () => {
    if (pollTimer) clearInterval(pollTimer);
    document.getElementById('ui-overlay').style.display = 'none';
    document.getElementById('hud').style.display = 'block';
    init3D();
    if (isHost && typeof startNewRound === 'function') startNewRound();
  };
  dc.onmessage = e => {
    if (typeof handleNetworkData === 'function') handleNetworkData(JSON.parse(e.data));
  };
  dc.onclose = () => alert('Соперник отключился от матча.');
}

document.getElementById('btn-create').onclick = async () => {
  isHost = true; vsBot = false; roomCode = genRoomCode();
  const topic = 'cs1v1_duel_v2_' + roomCode;
  statusEl.style.color = '#d29922';
  statusEl.innerText = 'Создание комнаты...';

  try {
    await postSignal(topic, { sender: 'host', type: 'room_open' });
    document.getElementById('room-box').style.display = 'block';
    document.getElementById('room-id-text').innerText = roomCode;
    statusEl.style.color = '#3fb950';
    statusEl.innerText = 'Комната готова! Отправьте код или ссылку другу.';

    document.getElementById('btn-copy-link').onclick = () => {
      navigator.clipboard.writeText(location.origin + location.pathname + '?room=' + roomCode);
      statusEl.innerText = 'Ссылка скопирована! Ждём входа друга...';
    };

    startPolling(topic, async msg => {
      if (msg.sender === 'host') return;
      if (msg.type === 'hello') {
        statusEl.style.color = '#d29922';
        statusEl.innerText = 'Друг найден! Устанавливаем P2P-канал...';
        createPeerConnection(topic);
        dc = pc.createDataChannel('game', { ordered: false, maxRetransmits: 0 });
        setupDataChannel();
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        await postSignal(topic, { sender: 'host', type: 'offer', sdp: offer });
      } else if (msg.type === 'answer' && pc && !pc.currentRemoteDescription) {
        await pc.setRemoteDescription(new RTCSessionDescription(msg.sdp));
      } else if (msg.type === 'ice' && pc) {
        await pc.addIceCandidate(new RTCIceCandidate(msg.candidate)).catch(() => {});
      }
    }, () => {
      statusEl.style.color = '#f85149';
      statusEl.innerText = 'Облако недоступно. Используйте «Прямое подключение кодом» ниже!';
      document.getElementById('manual-box').style.display = 'block';
    });
  } catch (e) {
    statusEl.style.color = '#f85149';
    statusEl.innerText = 'Сервер заблокирован провайдером. Используйте «Прямое подключение кодом»!';
    document.getElementById('manual-box').style.display = 'block';
  }
};

document.getElementById('btn-join').onclick = async () => {
  const code = joinInput.value.trim().toUpperCase();
  if (!code) return alert('Введите 6-значный код комнаты друга!');
  isHost = false; vsBot = false; roomCode = code;
  const topic = 'cs1v1_duel_v2_' + code;
  statusEl.style.color = '#d29922';
  statusEl.innerText = 'Подключение к комнате ' + code + '...';

  try {
    await postSignal(topic, { sender: 'guest', type: 'hello' });
    startPolling(topic, async msg => {
      if (msg.sender === 'guest') return;
      if (msg.type === 'offer' && !pc) {
        statusEl.innerText = 'Комната найдена! Соединяемся...';
        createPeerConnection(topic);
        await pc.setRemoteDescription(new RTCSessionDescription(msg.sdp));
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        await postSignal(topic, { sender: 'guest', type: 'answer', sdp: answer });
      } else if (msg.type === 'ice' && pc) {
        await pc.addIceCandidate(new RTCIceCandidate(msg.candidate)).catch(() => {});
      }
    }, () => {
      statusEl.style.color = '#f85149';
      statusEl.innerText = 'Облако недоступно. Используйте «Прямое подключение кодом» ниже!';
      document.getElementById('manual-box').style.display = 'block';
    });
  } catch (e) {
    statusEl.style.color = '#f85149';
    statusEl.innerText = 'Сервер недоступен. Используйте «Прямое подключение кодом» ниже!';
    document.getElementById('manual-box').style.display = 'block';
  }
};

document.getElementById('btn-toggle-manual').onclick = () => {
  const b = document.getElementById('manual-box');
  b.style.display = b.style.display === 'none' ? 'block' : 'none';
};

document.getElementById('btn-manual-host').onclick = async () => {
  isHost = true; vsBot = false;
  statusEl.style.color = '#d29922';
  statusEl.innerText = 'Генерация ключа...';
  pc = new RTCPeerConnection(ICE_CFG);
  pc.onicecandidate = e => {
    if (!e.candidate) {
      document.getElementById('manual-out').value = btoa(JSON.stringify(pc.localDescription));
      statusEl.style.color = '#3fb950';
      statusEl.innerText = 'Ключ готов! Скопируйте и отправьте другу.';
    }
  };
  dc = pc.createDataChannel('game', { ordered: false, maxRetransmits: 0 });
  setupDataChannel();
  const offer = await pc.createOffer();
  await pc.setLocalDescription(offer);
};

document.getElementById('btn-manual-accept').onclick = async () => {
  const raw = document.getElementById('manual-in').value.trim();
  if (!raw) return alert('Вставьте ключ от друга!');
  try {
    const desc = JSON.parse(atob(raw));
    if (desc.type === 'offer') {
      isHost = false; vsBot = false;
      statusEl.innerText = 'Создание ответного ключа...';
      pc = new RTCPeerConnection(ICE_CFG);
      pc.ondatachannel = e => { dc = e.channel; setupDataChannel(); };
      pc.onicecandidate = e => {
        if (!e.candidate) {
          document.getElementById('manual-out').value = btoa(JSON.stringify(pc.localDescription));
          statusEl.style.color = '#3fb950';
          statusEl.innerText = 'Скопируйте ответный ключ сверху и отправьте Хосту!';
        }
      };
      await pc.setRemoteDescription(desc);
      const ans = await pc.createAnswer();
      await pc.setLocalDescription(ans);
    } else if (desc.type === 'answer' && pc) {
      await pc.setRemoteDescription(desc);
      statusEl.innerText = 'Соединение устанавливается...';
    }
  } catch (e) {
    alert('Неверный ключ.');
  }
};

document.getElementById('btn-bot').onclick = () => {
  vsBot = true; isHost = true;
  document.getElementById('ui-overlay').style.display = 'none';
  document.getElementById('hud').style.display = 'block';
  init3D();
  if (typeof startNewRound === 'function') startNewRound();
};
