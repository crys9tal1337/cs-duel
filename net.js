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

let sse = null, pc = null, dc = null;
let isHost = false, vsBot = false, myScore = 0, enemyScore = 0, roomCode = '';
const NTFY_BASE = atob('aHR0cHM6Ly9udGZ5LnNoLw==');
const ICE_CFG = { iceServers: [{ urls: atob('c3R1bjpzdHVuLmwuZ29vZ2xlLmNvbToxOTMwMg==') }, { urls: atob('c3R1bjpzdHVuLmNsb3VkZmxhcmUuY29tOjM0Nzg=') }] };

function genRoomCode() {
  const c = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let r = '';
  for (let i = 0; i < 6; i++) r += c[Math.floor(Math.random() * c.length)];
  return r;
}

async function postSignal(topic, payload) {
  await fetch(NTFY_BASE + topic, { method: 'POST', body: JSON.stringify(payload) });
}

function listenSignal(topic, onMsg, onOpen, onErr) {
  if (sse) sse.close();
  sse = new EventSource(NTFY_BASE + topic + '/sse');
  sse.onopen = () => { if (onOpen) onOpen(); };
  sse.onerror = () => { if (onErr) onErr(); };
  sse.onmessage = e => {
    try {
      const w = JSON.parse(e.data);
      if (w.event === 'message' && w.message) onMsg(JSON.parse(w.message));
    } catch {}
  };
}

function createPeerConnection(topic) {
  pc = new RTCPeerConnection(ICE_CFG);
  pc.onicecandidate = e => {
    if (e.candidate && topic) postSignal(topic, { sender: isHost ? 'host' : 'guest', type: 'ice', candidate: e.candidate }).catch(() => {});
  };
  pc.ondatachannel = e => { dc = e.channel; setupDataChannel(); };
}

function setupDataChannel() {
  dc.onopen = () => {
    if (sse) sse.close();
    document.getElementById('ui-overlay').style.display = 'none';
    document.getElementById('hud').style.display = 'block';
    init3D();
    if (isHost) startNewRound();
  };
  dc.onmessage = e => handleNetworkData(JSON.parse(e.data));
  dc.onclose = () => alert('Соперник отключился от матча.');
}

document.getElementById('btn-create').onclick = () => {
  isHost = true; roomCode = genRoomCode();
  const topic = 'cs1v1duel_perm_' + roomCode;
  statusEl.style.color = '#d29922';
  statusEl.innerText = 'Создание комнаты...';
  listenSignal(topic, async msg => {
    if (msg.sender === 'host') return;
    if (msg.type === 'hello') {
      statusEl.innerText = 'Друг найден! Устанавливаем соединение...';
      createPeerConnection(topic);
      dc = pc.createDataChannel('game', { ordered: false, maxRetransmits: 0 });
      setupDataChannel();
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      await postSignal(topic, { sender: 'host', type: 'offer', sdp: offer });
    } else if (msg.type === 'answer' && pc) {
      await pc.setRemoteDescription(new RTCSessionDescription(msg.sdp));
    } else if (msg.type === 'ice' && pc) {
      await pc.addIceCandidate(new RTCIceCandidate(msg.candidate)).catch(() => {});
    }
  }, () => {
    document.getElementById('room-box').style.display = 'block';
    document.getElementById('room-id-text').innerText = roomCode;
    statusEl.style.color = '#3fb950';
    statusEl.innerText = 'Комната создана! Отправьте код или ссылку другу.';
    document.getElementById('btn-copy-link').onclick = () => {
      navigator.clipboard.writeText(location.origin + location.pathname + '?room=' + roomCode);
      statusEl.innerText = 'Ссылка скопирована! Ждём входа друга...';
    };
  }, () => {
    statusEl.style.color = '#f85149';
    statusEl.innerText = 'Облако недоступно. Используйте «Прямое подключение кодом»!';
    document.getElementById('manual-box').style.display = 'block';
  });
};

document.getElementById('btn-join').onclick = () => {
  const code = joinInput.value.trim().toUpperCase();
  if (!code) return alert('Введите 6-значный код комнаты друга!');
  isHost = false; roomCode = code;
  const topic = 'cs1v1duel_perm_' + code;
  statusEl.style.color = '#d29922';
  statusEl.innerText = 'Поиск комнаты ' + code + '...';
  listenSignal(topic, async msg => {
    if (msg.sender === 'guest') return;
    if (msg.type === 'offer') {
      statusEl.innerText = 'Комната найдена! Подключаемся...';
      createPeerConnection(topic);
      await pc.setRemoteDescription(new RTCSessionDescription(msg.sdp));
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      await postSignal(topic, { sender: 'guest', type: 'answer', sdp: answer });
    } else if (msg.type === 'ice' && pc) {
      await pc.addIceCandidate(new RTCIceCandidate(msg.candidate)).catch(() => {});
    }
  }, async () => {
    statusEl.innerText = 'Запрос на вход отправлен хосту...';
    await postSignal(topic, { sender: 'guest', type: 'hello' });
  }, () => {
    statusEl.style.color = '#f85149';
    statusEl.innerText = 'Облако недоступно. Используйте «Прямое подключение кодом»!';
    document.getElementById('manual-box').style.display = 'block';
  });
};

document.getElementById('btn-toggle-manual').onclick = () => {
  const b = document.getElementById('manual-box');
  b.style.display = b.style.display === 'none' ? 'block' : 'none';
};

document.getElementById('btn-manual-host').onclick = async () => {
  isHost = true; statusEl.style.color = '#d29922'; statusEl.innerText = 'Генерация ключа...';
  pc = new RTCPeerConnection(ICE_CFG);
  pc.onicecandidate = e => {
    if (!e.candidate) {
      document.getElementById('manual-out').value = btoa(JSON.stringify(pc.localDescription));
      statusEl.style.color = '#3fb950'; statusEl.innerText = 'Ключ готов! Скопируйте и отправьте другу.';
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
      isHost = false; statusEl.innerText = 'Создание ответного ключа...';
      pc = new RTCPeerConnection(ICE_CFG);
      pc.ondatachannel = e => { dc = e.channel; setupDataChannel(); };
      pc.onicecandidate = e => {
        if (!e.candidate) {
          document.getElementById('manual-out').value = btoa(JSON.stringify(pc.localDescription));
          statusEl.style.color = '#3fb950'; statusEl.innerText = 'Скопируйте ответный ключ сверху и отправьте Хосту!';
        }
      };
      await pc.setRemoteDescription(desc);
      const ans = await pc.createAnswer();
      await pc.setLocalDescription(ans);
    } else if (desc.type === 'answer' && pc) {
      await pc.setRemoteDescription(desc); statusEl.innerText = 'Соединение устанавливается...';
    }
  } catch { alert('Неверный ключ.'); }
};

document.getElementById('btn-bot').onclick = () => {
  vsBot = true; isHost = true;
  document.getElementById('ui-overlay').style.display = 'none';
  document.getElementById('hud').style.display = 'block';
  init3D();
  startNewRound();
};
