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
    { urls: 'stun:google.com' },
    { urls: 'stun:google.com' }
  ]
};

// Используем открытый CORS-совместимый REST-сервис keyvalue.immanuel.co (не требует ключей и работает по HTTPS 443)
const KV_API = 'https://immanuel.co';
const APP_KEY = 'cs1v1perm2026';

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

async function gatherFastSdp(peerConn) {
  return new Promise(resolve => {
    if (peerConn.iceGatheringState === 'complete') return resolve(peerConn.localDescription);
    const done = () => {
      peerConn.removeEventListener('icegatheringstatechange', onState);
      resolve(peerConn.localDescription);
    };
    const onState = () => { if (peerConn.iceGatheringState === 'complete') done(); };
    peerConn.addEventListener('icegatheringstatechange', onState);
    setTimeout(done, 1000);
  });
}

async function kvWrite(key, obj) {
  const encoded = encodeURIComponent(btoa(JSON.stringify(obj)));
  const res = await fetch(`${KV_API}UpdateValue/${APP_KEY}/${key}/${encoded}`, { method: 'POST' });
  if (!res.ok) throw new Error('KV Write Error');
}

async function kvRead(key) {
  const res = await fetch(`${KV_API}GetValue/${APP_KEY}/${key}?t=${Date.now()}`);
  if (!res.ok) return null;
  const raw = await res.json();
  if (!raw || raw === 'null' || raw === '') return null;
  try {
    return JSON.parse(atob(decodeURIComponent(raw)));
  } catch (e) {
    return null;
  }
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
    const localDesc = await gatherFastSdp(pc);

    await kvWrite('OFFER_' + roomCode, { type: localDesc.type, sdp: localDesc.sdp });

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
      try {
        const ans = await kvRead('ANS_' + roomCode);
        if (ans && ans.sdp && !pc.currentRemoteDescription) {
          clearInterval(pollTimer);
          statusEl.style.color = '#d29922';
          statusEl.innerText = 'Друг зашёл! Входим в матч...';
          await pc.setRemoteDescription(new RTCSessionDescription(ans));
        }
      } catch (e) {}
    }, 1200);
  } catch (e) {
    statusEl.style.color = '#f85149';
    statusEl.innerText = 'Облако недоступно. Используйте «Прямое подключение кодом» ниже!';
    document.getElementById('manual-box').style.display = 'block';
  }
};

// 2. Подключение друга по 6-значному коду
document.getElementById('btn-join').onclick = async () => {
  const code = joinInput.value.trim().toUpperCase();
  if (!code) return alert('Введите 6-значный код комнаты друга!');
  if (pollTimer) clearInterval(pollTimer);

  isHost = false; vsBot = false; roomCode = code;
  statusEl.style.color = '#d29922';
  statusEl.innerText = 'Поиск комнаты ' + code + '...';

  try {
    const offer = await kvRead('OFFER_' + code);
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
    const localAns = await gatherFastSdp(pc);

    await kvWrite('ANS_' + code, { type: localAns.type, sdp: localAns.sdp });

    statusEl.style.color = '#3fb950';
    statusEl.innerText = 'Подключено! Запускаем 3D-арену...';
  } catch (e) {
    statusEl.style.color = '#f85149';
    statusEl.innerText = 'Не удалось подключиться. Попробуйте ещё раз.';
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
  dc = pc.createDataChannel('game', { ordered: false, maxRetransmits: 0 });
  setupDataChannel();
  const off = await pc.createOffer();
  await pc.setLocalDescription(off);
  const localDesc = await gatherFastSdp(pc);
  const tok = btoa(JSON.stringify(localDesc));
  document.getElementById('manual-out').value = tok;
  navigator.clipboard.writeText(tok).catch(() => {});
  statusEl.innerText = 'Ключ скопирован! Отправьте его другу.';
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
      await pc.setRemoteDescription(desc);
      const ans = await pc.createAnswer();
      await pc.setLocalDescription(ans);
      const localAns = await gatherFastSdp(pc);
      const ansTok = btoa(JSON.stringify(localAns));
      document.getElementById('manual-out').value = ansTok;
      navigator.clipboard.writeText(ansTok).catch(() => {});
      statusEl.innerText = 'Ответный ключ скопирован! Отправьте Хосту.';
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

if (urlParams.get('room')) {
  setTimeout(() => document.getElementById('btn-join').click(), 500);
}
