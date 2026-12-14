(function() {
  window.voiceEnabled = localStorage.getItem('cs_voice') !== '0';

  function speak(text, pitch = 0.85, rate = 1.08) {
    if (!window.voiceEnabled || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'ru-RU';
      u.pitch = pitch;
      u.rate = rate;
      u.volume = 0.95;
      window.speechSynthesis.speak(u);
    } catch (e) {}
  }

  function playSynthCue(freqs, dur = 0.5, wave = 'triangle') {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = wave;
      osc.frequency.setValueAtTime(f, ctx.currentTime + idx * 0.08);
      gain.gain.setValueAtTime(0.18, ctx.currentTime + idx * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.08 + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + idx * 0.08);
      osc.stop(ctx.currentTime + idx * 0.08 + dur + 0.05);
    });
  }

  // Переключатель озвучки в меню настроек (Tab / M)
  function injectVoiceToggle() {
    const btnClose = document.getElementById('btn-close-settings');
    if (btnClose && !document.getElementById('chk-voice-wrap')) {
      const wrap = document.createElement('label');
      wrap.id = 'chk-voice-wrap';
      wrap.style.cssText = 'display:flex;align-items:center;gap:8px;font-size:13px;margin-bottom:14px;cursor:pointer;color:#c9d1d9;';
      wrap.innerHTML = `<input type="checkbox" id="chk-voice" ${window.voiceEnabled ? 'checked' : ''} style="width:16px;height:16px;accent-color:#238636;"> Голосовая озвучка диктора`;
      btnClose.insertAdjacentElement('beforebegin', wrap);
      document.getElementById('chk-voice').onchange = e => {
        window.voiceEnabled = e.target.checked;
        localStorage.setItem('cs_voice', window.voiceEnabled ? '1' : '0');
      };
    }
  }

  let wasWheelOpen = false;
  let prevScore = 0;
  let prevEnemy = 0;
  let streak = 0;
  let endAnnounced = false;

  setInterval(() => {
    injectVoiceToggle();

    // 1. Озвучка начала раунда сразу после закрытия рулетки
    const wheel = document.getElementById('wheel-overlay');
    const isWheelOpen = wheel && wheel.style.display === 'flex';
    if (wasWheelOpen && !isWheelOpen) {
      playSynthCue([330, 440, 659], 0.35, 'sine');
      speak('Раунд начался! Вперёд!', 0.82, 1.12);
    }
    wasWheelOpen = isWheelOpen;

    // 2. Озвучка серий убийств и финала матча (10 побед)
    if (typeof myScore !== 'undefined' && typeof enemyScore !== 'undefined') {
      if (myScore === 0 && enemyScore === 0) {
        endAnnounced = false;
      }

      if (myScore > prevScore) {
        streak++;
        if (myScore >= 10 && !endAnnounced) {
          endAnnounced = true;
          playSynthCue([261.6, 329.6, 392.0, 523.2, 784.0], 0.9, 'triangle');
          speak('Победа в матче! Отличная игра!', 0.9, 1.05);
        } else if (streak === 2) {
          speak('Двойное убийство!', 0.92, 1.15);
        } else if (streak === 3) {
          speak('Тройное убийство!', 0.98, 1.18);
        } else if (streak === 4) {
          speak('Ультра убийство!', 1.05, 1.2);
        } else if (streak >= 5) {
          speak('Неудержимый!', 1.1, 1.22);
        }
      }

      if (enemyScore > prevEnemy) {
        streak = 0;
        if (enemyScore >= 10 && !endAnnounced) {
          endAnnounced = true;
          playSynthCue([311.1, 277.2, 233.1, 174.6], 0.85, 'sawtooth');
          speak('Матч окончен. Поражение.', 0.72, 0.95);
        }
      }

      prevScore = myScore;
      prevEnemy = enemyScore;
    }
  }, 150);
})();
