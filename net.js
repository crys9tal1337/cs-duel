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
    { urls: 'stun:stun.l.google.' + 'com:19302' },
    { urls: 'stun:stun1.l.google.' + 'com:19302' },
    { urls: 'stun:stun.cloudflare.' + 'com:3478' }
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

// Очередь пакетов для облачного канала (сохраняет и координаты, и выстрелы/раунды)
let latestState = null;
let eventQueue = [];
let sendingRelay = false;
let lastProcessedEventId = 0;

function startHttpRelayLoop() {
  const myTag = isHost ? 'h' : 'g';
  const enTag = isHost ? 'g' : 'h';

  relayTimer = setInterval(async () => {
    if ((latestState || eventQueue.length > 0) && !sendingRelay) {
      sendingRelay = true;
      const bundle = {
        st: latestState,
        ev: eventQueue.splice(0, eventQueue.length),
        ts: Date.now()
      };
      signalWrite('cs1v1_b_' + roomCode + '_' + myTag, bundle).finally(() => { sendingRelay = false; });
    }

    const inc = await signalRead('cs1v1_b_' + roomCode + '_' + enTag);
    if (inc && typeof handleNetworkData === 'function') {
      if (inc.st) handleNetworkData(inc.st);
      if (Array.isArray(inc.ev)) {
        for (const item of inc.ev) {
          if (item._eid && item._eid > lastProcessedEventId) {
            lastProcessedEventId = item._eid;
            handleNetworkData(item);
          }
        }
      }
    }
  }, 110);
}

window.sendNet = function(data) {
  if (dc && dc.readyState === 'open') {
    try { dc.send(JSON.stringify(data)); } catch (e) {}
  } else if (useHttpRelay) {
    if (data.type === 'state') {
      latestState = data;
    } else {
      data._eid = Date.now() + Math.random();
      eventQueue.push(data);
    }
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
    setTimeout(done, 1500);
  });
}

const TDB_BASE = 'https://' + 'textdb.dev/api/data/';
const NTFY_BASE = 'https://' + 'ntfy.sh/';

const ENDPOINTS = [
  {
    put: async (k, val) => {
      const r = await fetch(TDB_BASE + k, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain' },
        body: JSON.stringify(val)
      });
      if (!r.ok) throw new Error('err');
    },
    get: async (k) => {
      const r = await fetch(TDB_BASE + k + '?t=' + Date.now());
      if (!r.ok) return null;
      const txt = await r.text();
      return txt ? JSON.parse(txt) : null;
    }
  },
  {
    put: async (k, val) => {
      const r = await fetch(NTFY_BASE + k, {
        method: 'POST',
        body: JSON.stringify(val)
      });
      if (!r.ok) throw new Error('err');
    },
    get: async (k) => {
      const r = await fetch(NTFY_BASE + k + '/json?poll=1&since=60s');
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

  const ok = await signalWrite('cs1v1_o_' + roomCode, { type: localDesc.type, sdp: localDesc.sdp });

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
      const ans = await signalRead('cs1v1_a_' + roomCode);
      if (ans && ans.sdp && !pc.currentRemoteDescription) {
        clearInterval(pollTimer);
        statusEl.style.color = '#d29922';
        statusEl.innerText = 'Друг зашёл! Входим в матч...';
        await pc.setRemoteDescription(new RTCSessionDescription(ans));

        setTimeout(() => {
          if (!matchStarted) startOnlineMatch(true);
        }, 2500);
      }
    }, 1000);
  } else {
    statusEl.style.color = '#f85149';
    statusEl.innerText = 'Нет связи с сервером. Попробуйте обновить страницу.';
  }
};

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
      offer = await ep.get('cs1v1_o_' + code);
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

  await activeEp.put('cs1v1_a_' + code, { type: localAns.type, sdp: localAns.sdp });
  statusEl.style.color = '#3fb950';
  statusEl.innerText = 'Подключено! Запускаем 3D-арену...';

  setTimeout(() => {
    if (!matchStarted) startOnlineMatch(true);
  }, 2500);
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
