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
  statusEl.innerText = '3D-движок готов! Нажмите «Создать комнату (Авто-ID)».';
}

const urlParams = new URLSearchParams(window.location.search);
if (urlParams.get('room')) joinInput.value = urlParams.get('room').toUpperCase();

let pollTimer = null, pc = null, dc = null;
var isHost = false, vsBot = false, myScore = 0, enemyScore = 0, roomCode = '';

// Собираем STUN/TURN адреса с точными портами для надёжного соединения через интернет
const ICE_CFG = {
  iceServers: [
    { urls: 'stun:' + 'google.com' + ':19302' },
    { urls: 'stun:' + 'google.com' + ':19302' },
    { urls: 'stun:' + 'cloudflare.com' + ':3478' },
    {
      urls: 'turn:' + 'openrelay.metered.ca' + ':80',
      username: 'openrelayproject',
      credential: 'openrelayproject'
    },
    {
      urls: 'turn:' + 'openrelay.metered.ca' + ':443',
      username: 'openrelayproject',
      credential: 'openrelayproject'
    }
  ]
};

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

async function gatherFullSdp(peerConn) {
  return new Promise(resolve => {
    if (peerConn.iceGatheringState === 'complete') return resolve(peerConn.localDescription);
    const done = () => {
      peerConn.removeEventListener('icegatheringstatechange', onState);
      resolve(peerConn.localDescription);
    };
    const onState = () => { if (peerConn.iceGatheringState === 'complete') done(); };
    peerConn.addEventListener('icegatheringstatechange', onState);
    setTimeout(done, 2200);
  });
}

// Универсальный клиент с автоперебором свободных HTTPS-шлюзов для обмена 6-значным кодом
const ENDPOINTS = [
  {
    put: async (k, val) => {
      const r = await fetch('https://' + 'textdb.dev' + '/api/data/' + k, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain' },
        body: JSON.stringify(val)
      });
      if (!r.ok) throw new Error('err');
    },
    get: async (k) => {
      const r = await fetch('https://' + 'textdb.dev' + '/api/data/' + k + '?t=' + Date.now());
      if (!r.ok) return null;
      const txt = await r.text();
      return txt ? JSON.parse(txt) : null;
    }
  },
  {
    put: async (k, val) => {
      const r = await fetch('https://' + 'ntfy.sh' + '/' + k, {
        method: 'POST',
        body: JSON.stringify(val)
      });
      if (!r.ok) throw new Error('err');
    },
    get: async (k) => {
      const r = await fetch('https://' + 'ntfy.sh' + '/' + k + '/json?poll=1&since=60s');
      if (!r.ok) return null;
      const lines = (await r.text()).trim().split('\n');
      for (let i = lines.length - 1; i >= 0; i--) {
        try {
          const item = JSON.parse(lines[i]);
          if (item.message) return JSON.parse(item.message);
        } catch (e) {}
      }
      return null;
    }
  }
];

let activeEp = ENDPOINTS[0];

async function signalWrite(key, data) {
  for (const ep of ENDPOINTS) {
    try {
      await ep.put(key, data);
      activeEp = ep;
      return true;
    } catch (e) {}
  }
  return false;
}

async function signalRead(key) {
  try {
    return await activeEp.get(key);
  } catch (e) {
    return null;
  }
}

// 1. Создание комнаты по 6-значному Авто-ID
document.getElementById('btn-create').onclick = async () => {
  if (pollTimer) clearInterval(pollTimer);
  isHost = true; vsBot = false; roomCode = genRoomCode();

  statusEl.style.color = '#d29922';
  statusEl.innerText = 'Создание комнаты ' + roomCode + '...';

  if (pc) { try { pc.close(); } catch (e) {} }
  pc = new RTCPeerConnection(ICE_CFG);
  dc = pc.createDataChannel('game', { ordered: false, maxRetransmits: 0 });
  setupDataChannel();

  const offer = await pc.createOffer();
  await pc.setLocalDescription(offer);
  const localDesc = await gatherFullSdp(pc);

  const ok = await signalWrite('cs1v1_off_' + roomCode, { type: localDesc.type, sdp: localDesc.sdp });

  if (ok) {
    document.getElementById('room-box').style.display = 'block';
    document.getElementById('room-id-text').style.fontSize = '24px';
    document.getElementById('room-id-text').innerText = roomCode;
    statusEl.style.color = '#3fb950';
    statusEl.innerText = 'Комната ' + roomCode + ' создана! Отправьте код или ссылку другу.';

    document.getElementById('btn-copy-link').onclick = () => {
      navigator.clipboard.writeText(location.origin + location.pathname + '?room=' + roomCode);
      statusEl.innerText = 'Ссылка скопирована! Ждём входа друга...';
    };

    pollTimer = setInterval(async () => {
      const ans = await signalRead('cs1v1_ans_' + roomCode);
      if (ans && ans.sdp && !pc.currentRemoteDescription) {
        clearInterval(pollTimer);
        statusEl.style.color = '#d29922';
        statusEl.innerText = 'Друг зашёл! Входим в матч...';
        await pc.setRemoteDescription(new RTCSessionDescription(ans));
      }
    }, 1200);
  } else {
    // Если провайдер заблокировал все внешние облака — включаем мгновенный обмен ссылкой
    const tok = btoa(JSON.stringify({ t: localDesc.type, s: localDesc.sdp }));
    const link = location.origin + location.pathname + '#room=' + encodeURIComponent(tok);
    document.getElementById('room-box').style.display = 'block';
    document.getElementById('room-id-text').style.fontSize = '15px';
    document.getElementById('room-id-text').innerText = 'ПРЯМАЯ ССЫЛКА ГОТОВА';
    document.getElementById('manual-box').style.display = 'block';
    document.getElementById('manual-out').value = tok;
    navigator.clipboard.writeText(link).catch(() => {});
    statusEl.style.color = '#d29922';
    statusEl.innerText = 'Прямая ссылка скопирована! Отправьте её другу, а его ответ вставьте ниже.';
    document.getElementById('btn-copy-link').onclick = () => navigator.clipboard.writeText(link);
  }
};

// 2. Подключение друга по 6-значному коду или ссылке
document.getElementById('btn-join').onclick = async () => {
  const raw = joinInput.value.trim();
  if (!raw) return alert('Введите 6-значный код комнаты друга!');
  if (pollTimer) clearInterval(pollTimer);

  // Если вставлен длинный токен/ссылка из резервного режима
  if (raw.length > 12) {
    handleFallbackToken(raw);
    return;
  }

  const code = raw.toUpperCase();
  isHost = false; vsBot = false; roomCode = code;
  statusEl.style.color = '#d29922';
  statusEl.innerText = 'Поиск комнаты ' + code + '...';

  let offer = null;
  for (const ep of ENDPOINTS) {
    try {
      offer = await ep.get('cs1v1_off_' + code);
      if (offer && offer.sdp) { activeEp = ep; break; }
    } catch (e) {}
  }

  if (!offer || !offer.sdp) {
    statusEl.style.color = '#f85149';
    statusEl.innerText = 'Комната ' + code + ' не найдена! Проверьте код.';
    return;
  }

  statusEl.innerText = 'Комната найдена! Подключаемся...';
  if (pc) { try { pc.close(); } catch (e) {} }
  pc = new RTCPeerConnection(ICE_CFG);
  pc.ondatachannel = e => { dc = e.channel; setupDataChannel(); };

  await pc.setRemoteDescription(new RTCSessionDescription(offer));
  const answer = await pc.createAnswer();
  await pc.setLocalDescription(answer);
  const localAns = await gatherFullSdp(pc);

  await activeEp.put('cs1v1_ans_' + code, { type: localAns.type, sdp: localAns.sdp });
  statusEl.style.color = '#3fb950';
  statusEl.innerText = 'Подключено! Запускаем 3D-арену...';
};

async function handleFallbackToken(raw) {
  try {
    const clean = raw.includes('#room=') ? raw.split('#room=')[1] : raw;
    const obj = JSON.parse(atob(decodeURIComponent(clean)));
    const desc = { type: obj.t, sdp: obj.s };
    if (desc.type === 'offer') {
      isHost = false; vsBot = false;
      pc = new RTCPeerConnection(ICE_CFG);
      pc.ondatachannel = e => { dc = e.channel; setupDataChannel(); };
      await pc.setRemoteDescription(new RTCSessionDescription(desc));
      const ans = await pc.createAnswer();
      await pc.setLocalDescription(ans);
      const localAns = await gatherFullSdp(pc);
      const ansTok = btoa(JSON.stringify({ t: localAns.type, s: localAns.sdp }));
      document.getElementById('manual-box').style.display = 'block';
      document.getElementById('manual-out').value = ansTok;
      navigator.clipboard.writeText(ansTok).catch(() => {});
      statusEl.style.color = '#3fb950';
      statusEl.innerText = 'Ответный код скопирован! Отправьте его другу.';
    } else if (desc.type === 'answer' && pc) {
      await pc.setRemoteDescription(new RTCSessionDescription(desc));
      statusEl.innerText = 'Соединение устанавливается...';
    }
  } catch (e) {
    statusEl.innerText = 'Неверный код.';
  }
}

document.getElementById('btn-manual-accept').onclick = () => {
  const val = document.getElementById('manual-in').value.trim();
  if (val) handleFallbackToken(val);
};

document.getElementById('btn-toggle-manual').onclick = () => {
  const b = document.getElementById('manual-box');
  b.style.display = b.style.display === 'none' ? 'block' : 'none';
};

document.getElementById('btn-bot').onclick = () => {
  vsBot = true; isHost = true;
  startOnlineMatch();
};

if (urlParams.get('room')) {
  setTimeout(() => document.getElementById('btn-join').click(), 500);
} else if (location.hash && location.hash.startsWith('#room=')) {
  setTimeout(() => handleFallbackToken(location.hash), 300);
}
