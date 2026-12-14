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
  statusEl.innerText = '3D-движок готов! Нажмите «Создать комнату» для игры с другом.';
}

let pc = null, dc = null;
var isHost = false, vsBot = false, myScore = 0, enemyScore = 0;

// Используем российский STUN-сервер Яндекса для пробития NAT без блокировок
const ICE_CFG = {
  iceServers: [
    { urls: 'stun:stun.yandex.ru:3478' },
    { urls: 'stun:stun.sipnet.ru:3478' }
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

// Сжатие SDP-ключа для компактной передачи в ссылке
function packSdp(desc) {
  return btoa(JSON.stringify({ t: desc.type, s: desc.sdp }));
}

function unpackSdp(str) {
  const clean = str.includes('#join=') ? str.split('#join=')[1] : str.trim();
  const obj = JSON.parse(atob(decodeURIComponent(clean)));
  return { type: obj.t, sdp: obj.s };
}

// 1. Кнопка «Создать комнату» — сразу генерирует прямую ссылку-приглашение без серверов
document.getElementById('btn-create').onclick = async () => {
  isHost = true; vsBot = false;
  statusEl.style.color = '#d29922';
  statusEl.innerText = 'Создание прямого P2P-канала...';

  if (pc) { try { pc.close(); } catch (e) {} }
  pc = new RTCPeerConnection(ICE_CFG);

  pc.onicecandidate = e => {
    if (!e.candidate) {
      const token = encodeURIComponent(packSdp(pc.localDescription));
      const inviteLink = location.origin + location.pathname + '#join=' + token;

      document.getElementById('room-box').style.display = 'block';
      document.getElementById('room-id-text').style.fontSize = '14px';
      document.getElementById('room-id-text').innerText = 'Ссылка-приглашение готова!';
      document.getElementById('manual-box').style.display = 'block';
      document.getElementById('manual-out').value = inviteLink;

      navigator.clipboard.writeText(inviteLink).catch(() => {});
      statusEl.style.color = '#3fb950';
      statusEl.innerText = 'Ссылка скопирована! Киньте её другу, а его ответ вставьте ниже.';

      document.getElementById('btn-copy-link').onclick = () => {
        navigator.clipboard.writeText(inviteLink);
        statusEl.innerText = 'Ссылка скопирована! Отправьте её другу в мессенджер.';
      };
    }
  };

  dc = pc.createDataChannel('game', { ordered: false, maxRetransmits: 0 });
  setupDataChannel();
  const offer = await pc.createOffer();
  await pc.setLocalDescription(offer);
};

// 2. Автоматический приём приглашения, если друг открыл ссылку с #join=...
async function handleIncomingInvite(rawToken) {
  try {
    const desc = unpackSdp(rawToken);
    if (desc.type === 'offer') {
      isHost = false; vsBot = false;
      statusEl.style.color = '#d29922';
      statusEl.innerText = 'Приглашение принято! Создаём ответ для друга...';

      if (pc) { try { pc.close(); } catch (e) {} }
      pc = new RTCPeerConnection(ICE_CFG);
      pc.ondatachannel = e => { dc = e.channel; setupDataChannel(); };

      pc.onicecandidate = e => {
        if (!e.candidate) {
          const ansToken = packSdp(pc.localDescription);
          document.getElementById('manual-box').style.display = 'block';
          document.getElementById('manual-out').value = ansToken;
          navigator.clipboard.writeText(ansToken).catch(() => {});
          statusEl.style.color = '#3fb950';
          statusEl.innerText = 'Ответный код скопирован! Просто отправьте его Хосту в чат.';
        }
      };

      await pc.setRemoteDescription(new RTCSessionDescription(desc));
      const ans = await pc.createAnswer();
      await pc.setLocalDescription(ans);
    } else if (desc.type === 'answer' && pc) {
      await pc.setRemoteDescription(new RTCSessionDescription(desc));
      statusEl.style.color = '#3fb950';
      statusEl.innerText = 'Соединение установлено! Запуск матча...';
    }
  } catch (e) {
    statusEl.style.color = '#f85149';
    statusEl.innerText = 'Неверный формат ссылки или кода. Скопируйте код целиком!';
  }
}

document.getElementById('btn-join').onclick = () => {
  const val = joinInput.value.trim();
  if (!val) return alert('Вставьте ссылку или код от друга!');
  handleIncomingInvite(val);
};

document.getElementById('btn-manual-accept').onclick = () => {
  const val = document.getElementById('manual-in').value.trim();
  if (!val) return alert('Вставьте ответный код от друга!');
  handleIncomingInvite(val);
};

document.getElementById('btn-toggle-manual').onclick = () => {
  const b = document.getElementById('manual-box');
  b.style.display = b.style.display === 'none' ? 'block' : 'none';
};

document.getElementById('btn-bot').onclick = () => {
  vsBot = true; isHost = true;
  startOnlineMatch();
};

// Если страница открыта по ссылке-приглашению друга — запускаем приём сразу
if (location.hash && location.hash.startsWith('#join=')) {
  setTimeout(() => handleIncomingInvite(location.hash), 300);
}
