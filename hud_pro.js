(function() {
  // 1. Создаём элемент радара в левом верхнем углу
  const radarWrap = document.createElement('div');
  radarWrap.id = 'cs-radar-wrap';
  radarWrap.style.cssText = 'position:fixed;top:16px;left:24px;width:136px;height:136px;border-radius:50%;background:rgba(13,17,23,0.78);border:2px solid rgba(88,166,255,0.45);box-shadow:0 8px 24px rgba(0,0,0,0.6);z-index:12;pointer-events:none;display:none;overflow:hidden;';
  const canvas = document.createElement('canvas');
  canvas.width = 136; canvas.height = 136;
  radarWrap.appendChild(canvas);
  document.body.appendChild(radarWrap);
  const rctx = canvas.getContext('2d');

  // 2. Виньетка получения урона и баннер серии убийств
  const dmgFlash = document.createElement('div');
  dmgFlash.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:11;box-shadow:inset 0 0 70px rgba(239,68,68,0);transition:box-shadow 0.15s;';
  document.body.appendChild(dmgFlash);

  const streakBanner = document.createElement('div');
  streakBanner.style.cssText = 'position:fixed;top:72px;left:50%;transform:translateX(-50%);font-size:22px;font-weight:900;letter-spacing:2px;color:#fbbf24;text-shadow:0 2px 12px rgba(251,191,36,0.7);z-index:13;pointer-events:none;opacity:0;transition:opacity 0.25s, transform 0.25s;';
  document.body.appendChild(streakBanner);

  let streak = 0, prevScore = 0, prevHp = 100;

  function triggerStreak(count) {
    if (count < 2) return;
    const names = { 2: 'DOUBLE KILL!', 3: 'TRIPLE KILL!', 4: 'ULTRA KILL!' };
    streakBanner.innerText = names[count] || ('RAMPAGE x' + count + '!');
    streakBanner.style.opacity = '1';
    streakBanner.style.transform = 'translateX(-50%) scale(1.12)';
    setTimeout(() => {
      streakBanner.style.opacity = '0';
      streakBanner.style.transform = 'translateX(-50%) scale(1.0)';
    }, 1800);
  }

  function drawRadar() {
    requestAnimationFrame(drawRadar);
    const hud = document.getElementById('hud');
    if (!hud || hud.style.display === 'none') {
      radarWrap.style.display = 'none';
      return;
    }
    radarWrap.style.display = 'block';

    rctx.clearRect(0, 0, 136, 136);
    const cx = 68, cy = 68, scale = 2.6;

    // Сетка радара
    rctx.strokeStyle = 'rgba(88,166,255,0.18)';
    rctx.lineWidth = 1;
    rctx.beginPath(); rctx.moveTo(cx, 0); rctx.lineTo(cx, 136); rctx.moveTo(0, cy); rctx.lineTo(136, cy); rctx.stroke();

    if (typeof playerPos === 'undefined' || !playerPos) return;
    const pYaw = typeof yaw !== 'undefined' ? yaw : 0;

    // Конус обзора игрока
    rctx.fillStyle = 'rgba(88,166,255,0.16)';
    rctx.beginPath();
    rctx.moveTo(cx, cy);
    rctx.arc(cx, cy, 44, -Math.PI / 2 - 0.55, -Math.PI / 2 + 0.55);
    rctx.closePath();
    rctx.fill();

    // Центральная башня карты относительно игрока
    const towerDx = (0 - playerPos.x) * Math.cos(-pYaw) - (0 - playerPos.z) * Math.sin(-pYaw);
    const towerDz = (0 - playerPos.x) * Math.sin(-pYaw) + (0 - playerPos.z) * Math.cos(-pYaw);
    rctx.fillStyle = 'rgba(250,204,21,0.35)';
    rctx.fillRect(cx + towerDx * scale - 6, cy + towerDz * scale - 5, 12, 10);

    // Точка противника
    if (typeof enemyTargetPos !== 'undefined' && enemyTargetPos) {
      const dx = enemyTargetPos.x - playerPos.x;
      const dz = enemyTargetPos.z - playerPos.z;
      const rx = dx * Math.cos(-pYaw) - dz * Math.sin(-pYaw);
      const rz = dx * Math.sin(-pYaw) + dz * Math.cos(-pYaw);
      const ex = Math.max(10, Math.min(126, cx + rx * scale));
      const ey = Math.max(10, Math.min(126, cy + rz * scale));

      rctx.fillStyle = '#ef4444';
      rctx.beginPath();
      rctx.arc(ex, ey, 4.5, 0, Math.PI * 2);
      rctx.fill();
    }

    // Точка самого игрока в центре
    rctx.fillStyle = '#38bdf8';
    rctx.beginPath();
    rctx.arc(cx, cy, 4, 0, Math.PI * 2);
    rctx.fill();
  }
  drawRadar();

  setInterval(() => {
    if (typeof myScore !== 'undefined') {
      if (myScore > prevScore) {
        streak++;
        triggerStreak(streak);
      }
      prevScore = myScore;
    }
    if (typeof hp !== 'undefined') {
      if (hp < prevHp && hp > 0) {
        dmgFlash.style.boxShadow = 'inset 0 0 85px rgba(239,68,68,0.75)';
        setTimeout(() => { dmgFlash.style.boxShadow = 'inset 0 0 70px rgba(239,68,68,0)'; }, 220);
      }
      if (hp <= 0) streak = 0;
      prevHp = hp;
    }
  }, 100);
})();
