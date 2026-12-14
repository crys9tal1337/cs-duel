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
  statusEl.innerText = '3D-движок готов! Нажмите «Создать комнату».';
}

const urlParams = new URLSearchParams(window.location.search);
if (urlParams.get('room')) joinInput.value = urlParams.get('room').toUpperCase();

let pollTimer = null, pc = null, dc = null;
var isHost = false, vsBot = false, myScore = 0, enemyScore = 0, roomCode = '';

const ICE_CFG = {
  iceServers: [
    { urls: 'stun:stun.yandex.ru:3478' },
    { urls: 'stun:stun.sipnet.ru:3478' },
    { urls: 'stun:google.com' }
  ]
};

// Используем открытое HTTPS-хранилище комнат (работает в РФ по порту 443 без блокировок)
const DB_URL = 'https://firebasedatabase.app';

function genRoomCode() {
  const c = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let r = '';
  for (let i = 0; i < 6; i++) r += c[Math.floor(Math.random() * c.length)];
  return r;
}

function startOnlineMatch() {
  if (pollTimer) clearInterval(pollTimer);
  document.getElementById('ui-overlay').style.display = 'none';
  document.getElementById('hud').style.display = 'block';
  init3D();
  if (isHost && typeof startNewRound === 'function') startNewRound();
}

window.sendNet = function(data) {
  if (dc && dc.readyState === 'open') {
    try { dc.send(JSON.stringify(data)); } catch (e) {}
  }
};

function setupDataChannel() {
  dc.onopen = () => startOnlineMatch();
  dc.onmessage = e => {
    if (typeof handleNetworkData === 'function') handleNetworkData(JSON.parse(e.data));
  };
  dc.onclose = () => alert('Соперник отключился от матча.');
}

async function dbSet(path, data) {
  const res = await fetch(DB_URL + path + '.json', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error('HTTP ' + res.status);
  return res.json();
}

async function dbGet(path) {
  const res = await fetch(DB_URL + path + '.json');
  if (!res.ok) throw new Error('HTTP ' + res.status);
  return res.json();
}

// 1. Создание комнаты по 6-значному коду
document.getElementById('btn-create').onclick = async () => {
  if (pollTimer) clearInterval(pollTimer);
  isHost = true; vsBot = false; roomCode = genRoomCode();

  statusEl.style.color = '#d29922';
  statusEl.innerText = 'Создание комнаты ' + roomCode + '...';

  try {
    if (pc) { try { pc.close(); } catch (e) {} }
    pc = new RTCPeerConnection(ICE_CFG);
    dc = pc.createDataChannel('game', { ordered: false, maxRetransmits: 0 });
    setupDataChannel();

    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);

    // Ждём сбора всех ICE-кандидатов (включая Яндекс STUN) в один пакет
    await new Promise(resolve => {
      if (pc.iceGatheringState === 'complete') return resolve();
      const check = () => {
        if (pc.iceGatheringState === 'complete') {
          pc.removeEventListener('icegatheringstatechange', check);
          resolve();
        }
      };
      pc.addEventListener('icegatheringstatechange', check);
      setTimeout(resolve, 2500);
    });

    await dbSet(roomCode, {
      offer: { type: pc.localDescription.type, sdp: pc.localDescription.sdp },
      created: Date.now()
    });

    document.getElementById('room-box').style.display = 'block';
    document.getElementById('room-id-text').style.fontSize = '24px';
    document.getElementById('room-id-text').innerText = roomCode;
    statusEl.style.color = '#3fb950';
    statusEl.innerText = 'Комната ' + roomCode + ' создана! Отправьте код или ссылку другу.';

    document.getElementById('btn-copy-link').onclick = () => {
      navigator.clipboard.writeText(location.origin + location.pathname + '?room=' + roomCode);
      statusEl.innerText = 'Ссылка скопирована! Ждём входа друга...';
    };

    // Ожидаем подключения друга по коду комнаты
    pollTimer = setInterval(async () => {
      try {
        const roomData = await dbGet(roomCode);
        if (roomData && roomData.answer && !pc.currentRemoteDescription) {
          clearInterval(pollTimer);
          statusEl.style.color = '#d29922';
          statusEl.innerText = 'Друг найден! Входим в матч...';
          await pc.setRemoteDescription(new RTCSessionDescription(roomData.answer));
        }
      } catch (e) {}
    }, 1000);
  } catch (e) {
    statusEl.style.color = '#f85149';
    statusEl.innerText = 'Не удалось связаться с облаком. Используйте «Ручной обмен ключами» ниже.';
    document.getElementById('manual-box').style.display = 'block';
  }
};

// 2. Подключение друга по 6-значному коду комнаты
document.getElementById('btn-join').onclick = async () => {
  const code = joinInput.value.trim().toUpperCase();
  if (!code) return alert('Введите 6-значный код комнаты друга!');
  if (pollTimer) clearInterval(pollTimer);

  isHost = false; vsBot = false; roomCode = code;
  statusEl.style.color = '#d29922';
  statusEl.innerText = 'Поиск комнаты ' + code + '...';

  try {
    const roomData = await dbGet(code);
    if (!roomData || !roomData.offer) {
      statusEl.style.color = '#f85149';
      statusEl.innerText = 'Комната ' + code + ' не найдена! Проверьте код или попросите друга пересоздать её.';
      return;
    }

    statusEl.innerText = 'Комната найдена! Подключаемся...';
    if (pc) { try { pc.close(); } catch (e) {} }
    pc = new RTCPeerConnection(ICE_CFG);
    pc.ondatachannel = e => { dc = e.channel; setupDataChannel(); };

    await pc.setRemoteDescription(new RTCSessionDescription(roomData.offer));
    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);

    await new Promise(resolve => {
      if (pc.iceGatheringState === 'complete') return resolve();
      const check = () => {
        if (pc.iceGatheringState === 'complete') {
          pc.removeEventListener('icegatheringstatechange', check);
          resolve();
        }
      };
      pc.addEventListener('icegatheringstatechange', check);
      setTimeout(resolve, 2500);
    });

    await dbSet(code + '/answer', {
      type: pc.localDescription.type,
      sdp: pc.localDescription.sdp
    });

    statusEl.style.color = '#3fb950';
    statusEl.innerText = 'Ответ отправлен! Запускаем 3D-арену...';
  } catch (e) {
    statusEl.style.color = '#f85149';
    statusEl.innerText = 'Ошибка подключения к комнате. Попробуйте ещё раз.';
  }
};

// Резервный ручной режим
document.getElementById('btn-toggle-manual').onclick = () => {
  const b = document.getElementById('manual-box');
  b.style.display = b.style.display === 'none' ? 'block' : 'none';
};

document.getElementById('btn-manual-host').onclick = async () => {
  isHost = true; vsBot = false;
  pc = new RTCPeerConnection(ICE_CFG);
  pc.onicecandidate = e => {
    if (!e.candidate) {
      const tok = btoa(JSON.stringify(pc.localDescription));
      document.getElementById('manual-out').value = tok;
      navigator.clipboard.writeText(tok).catch(() => {});
      statusEl.innerText = 'Ключ скопирован! Отправьте его другу.';
    }
  };
  dc = pc.createDataChannel('game', { ordered: false, maxRetransmits: 0 });
  setupDataChannel();
  const off = await pc.createOffer();
  await pc.setLocalDescription(off);
};

document.getElementById('btn-manual-accept').onclick = async () => {
  const raw = document.getElementById('manual-in').value.trim();
  if (!raw) return alert('Вставьте ключ от друга!');
  try {
    const desc = JSON.parse(atob(raw));
    if (desc.type === 'offer') {
      isHost = false; vsBot = false;
      pc = new RTCPeerConnection(ICE_CFG);
      pc.ondatachannel = e => { dc = e.channel; setupDataChannel(); };
      pc.onicecandidate = e => {
        if (!e.candidate) {
          const ansTok = btoa(JSON.stringify(pc.localDescription));
          document.getElementById('manual-out').value = ansTok;
          navigator.clipboard.writeText(ansTok).catch(() => {});
          statusEl.innerText = 'Ответный ключ скопирован! Отправьте Хосту.';
        }
      };
      await pc.setRemoteDescription(desc);
      const ans = await pc.createAnswer();
      await pc.setLocalDescription(ans);
    } else if (desc.type === 'answer' && pc) {
      await pc.setRemoteDescription(desc);
    }
  } catch (e) {
    alert('Неверный ключ.');
  }
};

document.getElementById('btn-bot').onclick = () => {
  vsBot = true; isHost = true;
  startOnlineMatch();
};

// Автоматический вход, если друг открыл ссылку с ?room=XXXXXX
if (urlParams.get('room')) {
  setTimeout(() => document.getElementById('btn-join').click(), 500);
}
