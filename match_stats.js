(function() {
  const WIN_SCORE = 10;
  let shotsFired = 0;
  let shotsHit = 0;
  let totalDamage = 0;
  let curStreak = 0;
  let maxStreak = 0;
  let matchEnded = false;

  // Создаём окно итогов матча
  const modal = document.createElement('div');
  modal.id = 'match-summary-modal';
  modal.style.cssText = 'position:fixed;inset:0;background:rgba(9,12,16,0.92);backdrop-filter:blur(12px);display:none;align-items:center;justify-content:center;z-index:40;';
  modal.innerHTML = `
    <div style="background:#161b22;border:1px solid #30363d;border-radius:18px;padding:28px;width:440px;max-width:94vw;text-align:center;color:#fff;box-shadow:0 24px 70px rgba(0,0,0,0.9);">
      <div id="ms-title" style="font-size:32px;font-weight:900;letter-spacing:3px;margin-bottom:6px;">ПОБЕДА!</div>
      <div id="ms-score" style="font-size:22px;font-weight:bold;color:#8b949e;margin-bottom:20px;">10 : 0</div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:22px;text-align:left;">
        <div style="background:#0d1117;padding:12px;border-radius:10px;border:1px solid #21262d;">
          <div style="font-size:11px;color:#8b949e;">УБИЙСТВА / СМЕРТИ</div>
          <div id="ms-kd" style="font-size:20px;font-weight:bold;color:#58a6ff;margin-top:2px;">0 / 0</div>
        </div>
        <div style="background:#0d1117;padding:12px;border-radius:10px;border:1px solid #21262d;">
          <div style="font-size:11px;color:#8b949e;">ТОЧНОСТЬ</div>
          <div id="ms-acc" style="font-size:20px;font-weight:bold;color:#3fb950;margin-top:2px;">0%</div>
        </div>
        <div style="background:#0d1117;padding:12px;border-radius:10px;border:1px solid #21262d;">
          <div style="font-size:11px;color:#8b949e;">НАНЕСЕНО УРОНА</div>
          <div id="ms-dmg" style="font-size:20px;font-weight:bold;color:#f0883e;margin-top:2px;">0 DMG</div>
        </div>
        <div style="background:#0d1117;padding:12px;border-radius:10px;border:1px solid #21262d;">
          <div style="font-size:11px;color:#8b949e;">ЛУЧШАЯ СЕРИЯ</div>
          <div id="ms-streak" style="font-size:20px;font-weight:bold;color:#fbbf24;margin-top:2px;">0</div>
        </div>
      </div>
      <button id="btn-rematch" style="width:100%;padding:13px;border:none;border-radius:10px;background:linear-gradient(135deg,#238636,#2ea043);color:#fff;font-size:15px;font-weight:bold;cursor:pointer;">Реванш (Новый матч)</button>
    </div>
  `;
  document.body.appendChild(modal);

  function showSummary(isWin) {
    if (matchEnded) return;
    matchEnded = true;
    window._restartingRound = true;
    try { document.exitPointerLock(); } catch (e) {}

    const me = typeof myScore !== 'undefined' ? myScore : 0;
    const en = typeof enemyScore !== 'undefined' ? enemyScore : 0;
    const acc = shotsFired > 0 ? Math.min(100, Math.round((shotsHit / shotsFired) * 100)) : 0;

    const titleEl = document.getElementById('ms-title');
    titleEl.innerText = isWin ? 'ПОБЕДА В МАТЧЕ!' : 'ПОРАЖЕНИЕ';
    titleEl.style.color = isWin ? '#3fb950' : '#f85149';
    titleEl.style.textShadow = isWin ? '0 0 24px rgba(63,185,80,0.6)' : '0 0 24px rgba(248,81,73,0.6)';

    document.getElementById('ms-score').innerText = `${me}  :  ${en}`;
    document.getElementById('ms-kd').innerText = `${me} / ${en}`;
    document.getElementById('ms-acc').innerText = `${acc}%`;
    document.getElementById('ms-dmg').innerText = `${totalDamage} DMG`;
    document.getElementById('ms-streak').innerText = `${maxStreak} фрагов`;

    modal.style.display = 'flex';
  }

  document.getElementById('btn-rematch').onclick = () => {
    shotsFired = 0;
    shotsHit = 0;
    totalDamage = 0;
    curStreak = 0;
    maxStreak = 0;
    matchEnded = false;
    window._restartingRound = false;

    if (typeof myScore !== 'undefined') myScore = 0;
    if (typeof enemyScore !== 'undefined') enemyScore = 0;
    if (typeof updateScoreUI === 'function') updateScoreUI();

    modal.style.display = 'none';
    if (typeof startNewRound === 'function') startNewRound();
  };

  let prevAmmo = -1, prevBotHp = 100, prevMe = 0, prevEn = 0;
  setInterval(() => {
    if (matchEnded) return;

    if (typeof ammo !== 'undefined') {
      if (prevAmmo !== -1 && ammo < prevAmmo && (typeof activeSlot === 'undefined' || activeSlot === 1)) {
        shotsFired++;
      }
      prevAmmo = ammo;
    }

    if (typeof botHp !== 'undefined') {
      if (botHp < prevBotHp && prevBotHp > 0) {
        shotsHit++;
        totalDamage += (prevBotHp - Math.max(0, botHp));
      }
      prevBotHp = botHp;
    }

    if (typeof myScore !== 'undefined' && typeof enemyScore !== 'undefined') {
      if (myScore > prevMe) {
        curStreak++;
        if (curStreak > maxStreak) maxStreak = curStreak;
      }
      if (enemyScore > prevEn) {
        curStreak = 0;
      }
      prevMe = myScore;
      prevEn = enemyScore;

      if (myScore >= WIN_SCORE) showSummary(true);
      else if (enemyScore >= WIN_SCORE) showSummary(false);
    }
  }, 100);
})();
