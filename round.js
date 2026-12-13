window.forceNextRound = function() {
  if (window._restartingRound) return;
  window._restartingRound = true;

  setTimeout(() => {
    const r = Math.random() * 100;
    const chosen = r < 10 ? 'awp' : (r < 50 ? 'ak47' : 'deagle');

    if (typeof vsBot !== 'undefined' && !vsBot && typeof sendNet === 'function') {
      try { sendNet({ type: 'round_start', weapon: chosen }); } catch (e) {}
    }

    if (typeof runWheelAnimation === 'function') {
      runWheelAnimation(chosen);
    }

    setTimeout(() => {
      window._restartingRound = false;
    }, 3100);
  }, 1200);
};

setInterval(() => {
  if (typeof scene === 'undefined' || !scene) return;
  if (window._restartingRound) return;

  if (typeof vsBot !== 'undefined' && vsBot && typeof botHp !== 'undefined' && botHp <= 0) {
    window.forceNextRound();
  }
  if (typeof hp !== 'undefined' && hp <= 0) {
    window.forceNextRound();
  }
}, 250);
