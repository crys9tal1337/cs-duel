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

let peer = null, conn = null, pc = null, dc = null;
var isHost = false, vsBot = false, myScore = 0, enemyScore = 0, roomCode = '';

const ICE_CFG = {
  iceServers: [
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

function startOnlineMatch() {
  document.getElementById('ui-overlay').style.display = 'none';
  document.getElementById('hud').style.display = 'block';
  init3D();
  if (isHost && typeof startNewRound === 'function') startNewRound();
}

function setupPeerConnection(c) {
  conn = c;
  conn.on('open', () => {
    startOnlineMatch();
  });
  conn.on('data', data => {
    const parsed = typeof data === 'string' ? JSON.parse(data) : data;
    if (typeof handleNetworkData === 'function') handleNetworkData(parsed);
  });
  conn.on('close', () => alert('Соперник отключился от матча.'));
  conn.on('error', () => {
    statusEl.style.color = '#f85149';
    statusEl.innerText = 'Ошибка связи. Попробуйте «Прямое подключение кодом» ниже!';
    document.getElementById('manual-box').style.display = 'block';
  });
}

// Переопределяем отправку пакетов для работы и через PeerJS, и через ручной WebRTC
window.sendNet = function(data) {
  if (conn && conn.open) {
    try { conn.send(data); } catch (e) {}
  } else if (dc && dc.readyState === 'open') {
    try { dc.send(JSON.stringify(data)); } catch (e) {}
  }
};

document.getElementById('btn-create').onclick = () => {
  if (typeof Peer === 'undefined') {
    statusEl.style.color = '#f85149';
    statusEl.innerText = 'Библиотека PeerJS не загрузилась. Используйте «Прямое подключение кодом»!';
    document.getElementById('manual-box').style.display = 'block';
    return;
  }

  isHost = true; vsBot = false; roomCode = genRoomCode();
  const peerId = 'cs1v1-lego-' + roomCode;
  statusEl.style.color = '#d29922';
  statusEl.innerText = 'Регистрация комнаты в сети...';

  if (peer) { try { peer.destroy(); } catch (e) {} }
  peer = new Peer(peerId, { config: ICE_CFG });

  peer.on('open', () => {
    document.getElementById('room-box').style.display = 'block';
    document.getElementById('room-id-text').innerText = roomCode;
    statusEl.style.color = '#3fb950';
    statusEl.innerText = 'Комната готова! Отправьте код или ссылку другу.';

    document.getElementById('btn-copy-link').onclick = () => {
      navigator.clipboard.writeText(location.origin + location.pathname + '?room=' + roomCode);
      statusEl.innerText = 'Ссылка скопирована! Ждём входа друга...';
    };
  });

  peer.on('connection', c => {
    statusEl.style.color = '#d29922';
    statusEl.innerText = 'Друг подключается...';
    setupPeerConnection(c);
  });

  peer.on('error', err => {
    statusEl.style.color = '#f85149';
    statusEl.innerText = 'Ошибка сети (' + err.type + '). Используйте «Прямое подключение кодом» ниже!';
    document.getElementById('manual-box').style.display = 'block';
  });
};

document.getElementById('btn-join').onclick = () => {
  const code = joinInput.value.trim().toUpperCase();
  if (!code) return alert('Введите 6-значный код комнаты друга!');
  if (typeof Peer === 'undefined') {
    document.getElementById('manual-box').style.display = 'block';
    return;
  }

  isHost = false; vsBot = false; roomCode = code;
  const targetId = 'cs1v1-lego-' + code;
  statusEl.style.color = '#d29922';
  statusEl.innerText = 'Поиск комнаты ' + code + '...';

  if (peer) { try { peer.destroy(); } catch (e) {} }
  peer = new Peer({ config: ICE_CFG });

  peer.on('open', () => {
    const c = peer.connect(targetId, { reliable: false });
    setupPeerConnection(c);
  });

  peer.on('error', err => {
    statusEl.style.color = '#f85149';
    statusEl.innerText = 'Не удалось найти комнату (' + err.type + '). Проверьте код или используйте «Прямое подключение»!';
    document.getElementById('manual-box').style.display = 'block';
  });
};

// Резервное ручное P2P-соединение (работает вообще без серверов)
function setupManualDataChannel() {
  dc.onopen = () => startOnlineMatch();
  dc.onmessage = e => {
    if (typeof handleNetworkData === 'function') handleNetworkData(JSON.parse(e.data));
  };
  dc.onclose = () => alert('Соперник отключился от матча.');
}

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
  setupManualDataChannel();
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
      pc.ondatachannel = e => { dc = e.channel; setupManualDataChannel(); };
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
  startOnlineMatch();
};
