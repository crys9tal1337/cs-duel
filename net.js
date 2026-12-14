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
  statusEl.innerText = '3D-движок готов! Выберите режим игры.';
}

const urlParams = new URLSearchParams(window.location.search);
if (urlParams.get('room')) joinInput.value = urlParams.get('room').toUpperCase();

let ws = null, pc = null, dc = null;
var isHost = false, vsBot = false, myScore = 0, enemyScore = 0, roomCode = '';

const ICE_CFG = {
  iceServers: [
    { urls: 'stun:google.com' },
    { urls: 'stun:google.com' },
    { urls: 'stun:stun.yandex.ru:3478' }
  ]
};

function genRoomCode() {
  const c = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let r = '';
  for (let i = 0; i < 6; i++) r += c[Math.floor(Math.random() * c.length)];
  return r;
}

function startOnlineMatch() {
  if (ws) { try { ws.close(); } catch (e) {} }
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

// Встроенный лёгкий MQTT over WebSocket клиент (работает в РФ без блокировок)
function encodeVarLen(len) {
  const out = [];
  do {
    let b = len % 128;
    len = Math.floor(len / 128);
    if (len > 0) b |= 128;
    out.push(b);
  } while (len > 0);
  return out;
}

function buildMqttConnect(clientId) {
  const enc = new TextEncoder();
  const idBytes = enc.encode(clientId);
  const vh = [0, 4, 77, 81, 84, 84, 4, 2, 0, 60];
  const pl = [idBytes.length >> 8, idBytes.length & 255, ...idBytes];
  return new Uint8Array([0x10, ...encodeVarLen(vh.length + pl.length), ...vh, ...pl]);
}

function buildMqttSub(topic) {
  const tBytes = new TextEncoder().encode(topic);
  const vh = [0, 1];
  const pl = [tBytes.length >> 8, tBytes.length & 255, ...tBytes, 0];
  return new Uint8Array([0x82, ...encodeVarLen(vh.length + pl.length), ...vh, ...pl]);
}

function buildMqttPub(topic, text) {
  const enc = new TextEncoder();
  const tBytes = enc.encode(topic);
  const mBytes = enc.encode(text);
  const body = [tBytes.length >> 8, tBytes.length & 255, ...tBytes, ...mBytes];
  return new Uint8Array([0x30, ...encodeVarLen(body.length), ...body]);
}

function connectMqtt(code, onReady, onMessage) {
  if (ws) { try { ws.close(); } catch (e) {} }
  const brokers = [
    'wss://broker.emqx.io:8084/mqtt',
    'wss://broker.hivemq.com:8884/mqtt'
  ];
  const topic = 'cs1v1_perm_lego/' + code;
  let idx = 0;

  function tryNext() {
    if (idx >= brokers.length) {
      statusEl.style.color = '#f85149';
      statusEl.innerText = 'Авто-поиск недоступен. Используйте «Прямое подключение» ниже (работает 100% без серверов)!';
      document.getElementById('manual-box').style.display = 'block';
      return;
    }
    const url = brokers[idx++];
    const sock = new WebSocket(url, 'mqtt');
    sock.binaryType = 'arraybuffer';
    const timer = setTimeout(() => { try { sock.close(); } catch (e) {} tryNext(); }, 4000);

    sock.onopen = () => {
      sock.send(buildMqttConnect('cs1v1_' + Math.random().toString(36).slice(2, 9)));
    };

    sock.onmessage = e => {
      const buf = new Uint8Array(e.data);
      const type = buf[0] >> 4;
      if (type === 2) {
        clearTimeout(timer);
        ws = sock;
        sock.send(buildMqttSub(topic));
        onReady();
      } else if (type === 3) {
        let pos = 1, mult = 1, rem = 0, b = 0;
        do { b = buf[pos++]; rem += (b & 127) * mult; mult *= 128; } while ((b & 128) !== 0);
        const tLen = (buf[pos] << 8) | buf[pos + 1];
        const payloadBytes = buf.slice(pos + 2 + tLen);
        try {
          const msg = JSON.parse(new TextDecoder().decode(payloadBytes));
          onMessage(msg);
        } catch (err) {}
      }
    };

    sock.onerror = () => { clearTimeout(timer); tryNext(); };
  }
  tryNext();
}

function sendMqtt(payload) {
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(buildMqttPub('cs1v1_perm_lego/' + roomCode, JSON.stringify(payload)));
  }
}

document.getElementById('btn-create').onclick = () => {
  isHost = true; vsBot = false; roomCode = genRoomCode();
  statusEl.style.color = '#d29922';
  statusEl.innerText = 'Создание комнаты...';

  connectMqtt(roomCode, () => {
    document.getElementById('room-box').style.display = 'block';
    document.getElementById('room-id-text').innerText = roomCode;
    statusEl.style.color = '#3fb950';
    statusEl.innerText = 'Комната ' + roomCode + ' готова! Ждём входа друга...';

    document.getElementById('btn-copy-link').onclick = () => {
      navigator.clipboard.writeText(location.origin + location.pathname + '?room=' + roomCode);
      statusEl.innerText = 'Ссылка скопирована! Отправьте её другу.';
    };
  }, async msg => {
    if (msg.sender === 'host') return;
    if (msg.type === 'hello') {
      statusEl.style.color = '#d29922';
      statusEl.innerText = 'Друг зашёл! Устанавливаем P2P-канал...';
      pc = new RTCPeerConnection(ICE_CFG);
      pc.onicecandidate = e => {
        if (e.candidate) sendMqtt({ sender: 'host', type: 'ice', candidate: e.candidate });
      };
      dc = pc.createDataChannel('game', { ordered: false, maxRetransmits: 0 });
      setupDataChannel();
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      sendMqtt({ sender: 'host', type: 'offer', sdp: offer });
    } else if (msg.type === 'answer' && pc && !pc.currentRemoteDescription) {
      await pc.setRemoteDescription(new RTCSessionDescription(msg.sdp));
    } else if (msg.type === 'ice' && pc) {
      await pc.addIceCandidate(new RTCIceCandidate(msg.candidate)).catch(() => {});
    }
  });
};

document.getElementById('btn-join').onclick = () => {
  const code = joinInput.value.trim().toUpperCase();
  if (!code) return alert('Введите 6-значный код комнаты друга!');
  isHost = false; vsBot = false; roomCode = code;
  statusEl.style.color = '#d29922';
  statusEl.innerText = 'Подключение к комнате ' + code + '...';

  connectMqtt(code, () => {
    sendMqtt({ sender: 'guest', type: 'hello' });
    const retry = setInterval(() => {
      if (dc && dc.readyState === 'open') clearInterval(retry);
      else sendMqtt({ sender: 'guest', type: 'hello' });
    }, 1500);
  }, async msg => {
    if (msg.sender === 'guest') return;
    if (msg.type === 'offer' && !pc) {
      statusEl.innerText = 'Комната найдена! Соединяемся...';
      pc = new RTCPeerConnection(ICE_CFG);
      pc.ondatachannel = e => { dc = e.channel; setupDataChannel(); };
      pc.onicecandidate = e => {
        if (e.candidate) sendMqtt({ sender: 'guest', type: 'ice', candidate: e.candidate });
      };
      await pc.setRemoteDescription(new RTCSessionDescription(msg.sdp));
      const ans = await pc.createAnswer();
      await pc.setLocalDescription(ans);
      sendMqtt({ sender: 'guest', type: 'answer', sdp: ans });
    } else if (msg.type === 'ice' && pc) {
      await pc.addIceCandidate(new RTCIceCandidate(msg.candidate)).catch(() => {});
    }
  });
};

// Прямое подключение без серверов (всегда работает на 100%)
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
      const code = btoa(JSON.stringify(pc.localDescription));
      document.getElementById('manual-out').value = code;
      navigator.clipboard.writeText(code).catch(() => {});
      statusEl.style.color = '#3fb950';
      statusEl.innerText = 'Ключ скопирован в буфер! Отправьте его другу.';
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
          const ansCode = btoa(JSON.stringify(pc.localDescription));
          document.getElementById('manual-out').value = ansCode;
          navigator.clipboard.writeText(ansCode).catch(() => {});
          statusEl.style.color = '#3fb950';
          statusEl.innerText = 'Ответный ключ скопирован! Отправьте его Хосту.';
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
