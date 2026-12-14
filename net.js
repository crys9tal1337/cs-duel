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

let pollTimer = null, relayTimer = null, pc = null, dc = null;
var isHost = false, vsBot = false, myScore = 0, enemyScore = 0, roomCode = '';
let matchStarted = false, useHttpRelay = false;

const ICE_CFG = {
  iceServers: [
    { urls: 'stun:google.com' },
    { urls: 'stun:google.com' },
    { urls: 'stun:google.com' },
    { urls: 'stun:cloudflare.com' }
  ]
};

function genRoomCode() {
  const c = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let r = '';
  for (let i = 0; i < 6; i++) r += c[Math.floor(Math.random() * c.length)];
  return r;
}

function startOnlineMatch(viaRelay) {
  if (matchStarted) return;
  matchStarted = true;
  useHttpRelay = Boolean(viaRelay);
  if (pollTimer) clearInterval(pollTimer);

  document.getElementById('ui-overlay').style.display = 'none';
  document.getElementById('hud').style.display = 'block';
  init3D();
  if (isHost && typeof startNewRound === 'function') startNewRound();

  if (useHttpRelay && roomCode) {
    startHttpRelayLoop();
  }
}

// Резервный облачный канал, если NAT провайдера блокирует прямой P2P
let lastOutPacket = null, sendingRelay = false;
function startHttpRelayLoop() {
  const myTag = isHost ? 'h' : 'g';
  const enTag = isHost ? 'g' : 'h';

  relayTimer = setInterval(async () => {
    if (lastOutPacket && !sendingRelay) {
      sendingRelay = true;
      const pkt = lastOutPacket;
      lastOutPacket = null;
      signalWrite('cs1v1_pkt_' + roomCode + '_' + myTag, pkt).finally(() => { sendingRelay = false; });
    }
    const inc = await signalRead('cs1v1_pkt_' + roomCode + '_' + enTag);
    if (inc && typeof handleNetworkData === 'function') {
      handleNetworkData(inc);
    }
  }, 120);
}

window.sendNet = function(data) {
  if (dc && dc.readyState === 'open') {
    try { dc.send(JSON.stringify(data)); } catch (e) {}
  } else if (useHttpRelay) {
    lastOutPacket = data;
  }
};

function setupDataChannel() {
  dc.onopen = () => startOnlineMatch(false);
  dc.onmessage = e => {
    if (typeof handleNetworkData === 'function') handleNetworkData(JSON.parse(e.data));
  };
  dc.onclose = () => {
    if (!useHttpRelay) alert('Соперник отключился от матча.');
  };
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
    setTimeout(done, 1800);
  });
}

const ENDPOINTS = [
  {
    put: async (k, val) => {
      const r = await fetch('https://textdb.dev' + k, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain' },
        body: JSON.stringify(val)
      });
      if (!r.ok) throw new Error('err');
    },
    get: async (k) => {
      const r = await fetch('https://textdb.dev' + k + '?t=' + Date.now());
      if (!r.ok) return null;
      const txt = await r.text();
      return txt ? JSON.parse(txt) : null;
    }
  },
  {
    put: async (k, val) => {
      const r = await fetch('https://ntfy.sh' + k, {
        method: 'POST',
        body: JSON.stringify(val)
      });
      if (!r.ok) throw new Error('err');
    },
    get: async (k) => {
      const r = await fetch('https://ntfy.sh' + k + '/json?poll=1&since=60s');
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
  matchStarted = false;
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

        // Если прямой P2P не пробил NAT за 3.5 сек — запускаем матч через облачный мост без зависания!
        setTimeout(() => {
          if (!matchStarted) startOnlineMatch(true);
        }, 3500);
      }
    }, 1000);
  }
};

// 2. Подключение друга по 6-значному коду или ссылке
document.getElementById('btn-join').onclick = async () => {
  const raw = joinInput.value.trim();
  if (!raw) return alert('Введите 6-значный код комнаты друга!');
  if (pollTimer) clearInterval(pollTimer);
  matchStarted = false;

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

  // Гарантированный вход на арену через 3.5 сек, даже если у провайдера закрыт прямой P2P
  setTimeout(() => {
    if (!matchStarted) startOnlineMatch(true);
  }, 3500);
};

document.getElementById('btn-toggle-manual').onclick = () => {
  const b = document.getElementById('manual-box');
  b.style.display = b.style.display === 'none' ? 'block' : 'none';
};

document.getElementById('btn-bot').onclick = () => {
  vsBot = true; isHost = true;
  startOnlineMatch(false);
};

if (urlParams.get('room')) {
  setTimeout(() => document.getElementById('btn-join').click(), 500);
}
