(function() {
  if ('speechSynthesis' in window) {
    try { window.speechSynthesis.cancel(); } catch (e) {}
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

  let wasWheelOpen = false;
  let prevScore = 0;
  let prevEnemy = 0;
  let endAnnounced = false;

  setInterval(() => {
    const toggle = document.getElementById('chk-voice-wrap');
    if (toggle) toggle.remove();

    const wheel = document.getElementById('wheel-overlay');
    const isWheelOpen = wheel && wheel.style.display === 'flex';
    if (wasWheelOpen && !isWheelOpen) {
      playSynthCue([330, 440, 659], 0.35, 'sine');
    }
    wasWheelOpen = isWheelOpen;

    if (typeof myScore !== 'undefined' && typeof enemyScore !== 'undefined') {
      if (myScore === 0 && enemyScore === 0) {
        endAnnounced = false;
      }

      if (myScore > prevScore && myScore >= 10 && !endAnnounced) {
        endAnnounced = true;
        playSynthCue([261.6, 329.6, 392.0, 523.2, 784.0], 0.9, 'triangle');
      }

      if (enemyScore > prevEnemy && enemyScore >= 10 && !endAnnounced) {
        endAnnounced = true;
        playSynthCue([311.1, 277.2, 233.1, 174.6], 0.85, 'sawtooth');
      }

      prevScore = myScore;
      prevEnemy = enemyScore;
    }
  }, 150);
})();
