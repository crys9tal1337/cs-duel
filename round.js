(function() {
  window._restartingRound = false;

  const origWheel = window.runWheelAnimation;
  if (typeof origWheel === 'function') {
    window.runWheelAnimation = function(chosenKey) {
      window._restartingRound = true;
      if (typeof window.restoreEnemyBody === 'function') window.restoreEnemyBody();
      origWheel(chosenKey);
      setTimeout(() => {
        window._restartingRound = false;
      }, 3100);
    };
  }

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
      } else {
        window._restartingRound = false;
      }
    }, 1200);
  };

  setInterval(() => {
    if (typeof scene === 'undefined' || !scene) return;
    if (window._restartingRound) return;
    const wheel = document.getElementById('wheel-overlay');
    if (wheel && wheel.style.display === 'flex') return;

    if (typeof vsBot !== 'undefined' && vsBot && typeof botHp !== 'undefined' && botHp <= 0) {
      window.forceNextRound();
    }
    if (typeof hp !== 'undefined' && hp <= 0) {
      window.forceNextRound();
    }
  }, 250);
})();
