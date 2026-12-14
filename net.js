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

let pc = null, dc = null;
var isHost = false, vsBot = false, myScore = 0, enemyScore = 0, roomCode = '';

// Обязательно указываем STUN-серверы для соединения через интернет между разными сетями
const ICE_CFG = {
  iceServers: [
    { urls: 'stun:google.com' },
    { urls: 'stun:google.com' },
    { urls: 'stun:cloudflare.com' }
  ]
};

function startOnlineMatch() {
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
    setTimeout(done, 1800);
  });
}

function packToken(desc) {
  return btoa(JSON.stringify({ t: desc.type, s: desc.sdp }));
}

function unpackToken(raw) {
  const clean = raw.includes('#room=') ? raw.split('#room=')[1] : raw.trim();
  const obj = JSON.parse(atob(decodeURIComponent(clean)));
  return { type: obj.t, sdp: obj.s };
}

// 1. Создание комнаты
document.getElementById('btn-create').onclick = async () => {
  isHost = true; vsBot = false;

  statusEl.style.color = '#d29922';
  statusEl.innerText = 'Сбор сетевых адресов (1.5 сек)...';

  if (pc) { try { pc.close(); } catch (e) {} }
  pc = new RTCPeerConnection(ICE_CFG);
  dc = pc.createDataChannel('game', { ordered: false, maxRetransmits: 0 });
  setupDataChannel();

  const offer = await pc.createOffer();
  await pc.setLocalDescription(offer);
  const localDesc = await gatherFullSdp(pc);

  const token = packToken(localDesc);
  const inviteUrl = location.origin + location.pathname + '#room=' + encodeURIComponent(token);

  document.getElementById('room-box').style.display = 'block';
  document.getElementById('room-id-text').style.fontSize = '15px';
  document.getElementById('room-id-text').innerText = 'КОМНАТА СОЗДАНА!';
  document.getElementById('manual-box').style.display = 'block';
  document.getElementById('manual-out').value = token;

  navigator.clipboard.writeText(inviteUrl).catch(() => {});
  statusEl.style.color = '#3fb950';
  statusEl.innerText = 'Ссылка скопирована! Отправьте её другу, а его код вставьте ниже.';

  document.getElementById('btn-copy-link').onclick = () => {
    navigator.clipboard.writeText(inviteUrl);
    statusEl.innerText = 'Ссылка-приглашение скопирована в буфер!';
  };
};

// 2. Вход в комнату и приём ответа
async function processToken(raw) {
  try {
    const desc = unpackToken(raw);
    if (desc.type === 'offer') {
      isHost = false; vsBot = false;
      statusEl.style.color = '#d29922';
      statusEl.innerText = 'Подключаемся к комнате друга...';

      if (pc) { try { pc.close(); } catch (e) {} }
      pc = new RTCPeerConnection(ICE_CFG);
      pc.ondatachannel = e => { dc = e.channel; setupDataChannel(); };

      await pc.setRemoteDescription(new RTCSessionDescription(desc));
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      const localAns = await gatherFullSdp(pc);

      const ansToken = packToken(localAns);
      document.getElementById('room-box').style.display = 'block';
      document.getElementById('room-id-text').style.fontSize = '15px';
      document.getElementById('room-id-text').innerText = 'ОТВЕТНЫЙ КОД ГОТОВ!';
      document.getElementById('manual-box').style.display = 'block';
      document.getElementById('manual-out').value = ansToken;

      navigator.clipboard.writeText(ansToken).catch(() => {});
      statusEl.style.color = '#3fb950';
      statusEl.innerText = 'Ответный код скопирован! Отправьте его другу в чат.';

      document.getElementById('btn-copy-link').innerText = 'Скопировать ответный код';
      document.getElementById('btn-copy-link').onclick = () => {
        navigator.clipboard.writeText(ansToken);
        statusEl.innerText = 'Ответный код скопирован!';
      };
    } else if (desc.type === 'answer' && pc) {
      await pc.setRemoteDescription(new RTCSessionDescription(desc));
      statusEl.style.color = '#d29922';
      statusEl.innerText = 'Установка прямого соединения...';

      // Если провайдеры обоих игроков блокируют прямой P2P (симметричный NAT)
      setTimeout(() => {
        if (!dc || dc.readyState !== 'open') {
          statusEl.style.color = '#f85149';
          statusEl.innerText = 'Прямое P2P-соединение заблокировано NAT провайдера. Попробуйте с VPN или через мобильный интернет/раздачу Wi-Fi!';
        }
      }, 6000);
    }
  } catch (e) {
    statusEl.style.color = '#f85149';
    statusEl.innerText = 'Ошибка: вставьте ссылку или код полностью.';
  }
}

document.getElementById('btn-join').onclick = () => {
  const val = joinInput.value.trim();
  if (!val) return alert('Вставьте ссылку или код от друга!');
  processToken(val);
};

document.getElementById('btn-manual-accept').onclick = () => {
  const val = document.getElementById('manual-in').value.trim();
  if (!val) return alert('Вставьте ответный код от друга!');
  processToken(val);
};

document.getElementById('btn-toggle-manual').onclick = () => {
  const b = document.getElementById('manual-box');
  b.style.display = b.style.display === 'none' ? 'block' : 'none';
};

document.getElementById('btn-bot').onclick = () => {
  vsBot = true; isHost = true;
  startOnlineMatch();
};

if (location.hash && location.hash.startsWith('#room=')) {
  setTimeout(() => processToken(location.hash), 300);
}
