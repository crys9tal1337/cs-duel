(function() {
  const VAL_COLORS = {
    default: { main: 0x2dd4bf, glow: '#2dd4bf' }, // Бирюзовый Valorant
    fade:    { main: 0xff4d94, glow: '#ff4d94' }, // Неоново-розовый Glitchpop
    asiimov: { main: 0xf97316, glow: '#fb923c' }, // Оранжевый Prime
    case:    { main: 0x38bdf8, glow: '#38bdf8' }  // Электрический синий Ion
  };

  // Значок добивания в стиле Valorant внизу экрана
  const badge = document.createElement('div');
  badge.style.cssText = 'position:fixed;bottom:115px;left:50%;transform:translateX(-50%) scale(0.5);width:64px;height:64px;pointer-events:none;z-index:15;opacity:0;transition:all 0.25s cubic-bezier(0.18,0.89,0.32,1.28);display:flex;align-items:center;justify-content:center;';
  badge.innerHTML = `<div id="val-diamond" style="width:44px;height:44px;transform:rotate(45deg);border:3px solid #2dd4bf;background:rgba(13,17,23,0.9);box-shadow:0 0 20px #2dd4bf;display:flex;align-items:center;justify-content:center;"><span style="transform:rotate(-45deg);font-size:20px;font-weight:900;color:#fff;">✕</span></div>`;
  document.body.appendChild(badge);

  function playValorantChime(streakCount) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    const notes = [261.63, 329.63, 392.00, 523.25, 659.25];
    const pitchShift = 1 + Math.min(streakCount, 4) * 0.08;

    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i === 0 ? 'sawtooth' : 'sine';
      osc.frequency.setValueAtTime(freq * pitchShift, ctx.currentTime + i * 0.04);
      gain.gain.setValueAtTime(0.16, ctx.currentTime + i * 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.1);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + i * 0.04);
      osc.stop(ctx.currentTime + 1.15);
    });
  }

  window.triggerValorantFinisher = function(pos, streakCount) {
    if (typeof scene === 'undefined' || !scene || !pos) return;
    const s = window.selectedSkin || 'default';
    const cfg = VAL_COLORS[s] || VAL_COLORS.default;

    playValorantChime(streakCount || 1);

    // Показываем ромб добивания на экране
    const dm = document.getElementById('val-diamond');
    if (dm) {
      dm.style.borderColor = cfg.glow;
      dm.style.boxShadow = `0 0 25px ${cfg.glow}, inset 0 0 12px ${cfg.glow}`;
    }
    badge.style.opacity = '1';
    badge.style.transform = 'translateX(-50%) scale(1.15)';
    setTimeout(() => {
      badge.style.opacity = '0';
      badge.style.transform = 'translateX(-50%) scale(0.7)';
    }, 1300);

    // 1. Световой столб в небо
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.15, 0.85, 22, 16, 1, true),
      new THREE.MeshBasicMaterial({ color: cfg.main, transparent: true, opacity: 0.45, side: THREE.DoubleSide })
    );
    beam.position.set(pos.x, pos.y + 11, pos.z);
    scene.add(beam);

    // 2. Тёмный портал на полу
    const portal = new THREE.Mesh(
      new THREE.CircleGeometry(1.1, 24),
      new THREE.MeshBasicMaterial({ color: 0x090d16, transparent: true, opacity: 0.85 })
    );
    portal.rotation.x = -Math.PI / 2;
    portal.position.set(pos.x, pos.y + 0.03, pos.z);
    scene.add(portal);

    // 3. Расходящееся неоновое кольцо по полу
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.5, 0.72, 24),
      new THREE.MeshBasicMaterial({ color: cfg.main, transparent: true, opacity: 0.9, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(pos.x, pos.y + 0.05, pos.z);
    scene.add(ring);

    // 4. Парящая голограмма-кристалл над местом убийства
    const crest = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.45, 0),
      new THREE.MeshBasicMaterial({ color: cfg.main, wireframe: true })
    );
    crest.position.set(pos.x, pos.y + 2.2, pos.z);
    scene.add(crest);

    let t = 0;
    const iv = setInterval(() => {
      t += 0.03;
      beam.scale.x = Math.max(0.05, 1 - t * 0.75);
      beam.scale.z = beam.scale.x;
      beam.material.opacity = Math.max(0, 0.45 - t * 0.35);

      ring.scale.addScalar(0.18);
      ring.material.opacity = Math.max(0, 0.9 - t * 0.85);

      crest.rotation.y += 0.14;
      crest.position.y += 0.015;
      crest.scale.setScalar(Math.max(0.01, 1 - t * 0.6));

      if (t >= 1.25) {
        scene.remove(beam, portal, ring, crest);
        clearInterval(iv);
      }
    }, 30);
  };

  let prevScore = 0, prevBotHp = 100, streak = 0;
  setInterval(() => {
    if (typeof myScore !== 'undefined') {
      if (myScore > prevScore) {
        streak++;
        const target = typeof enemyTargetPos !== 'undefined' && enemyTargetPos ? enemyTargetPos : new THREE.Vector3(0, 0, -10);
        window.triggerValorantFinisher(target, streak);
      }
      prevScore = myScore;
    }
    if (typeof botHp !== 'undefined') {
      if (prevBotHp > 0 && botHp <= 0 && typeof enemyTargetPos !== 'undefined') {
        window.triggerValorantFinisher(enemyTargetPos, streak + 1);
      }
      prevBotHp = botHp;
    }
    if (typeof hp !== 'undefined' && hp <= 0) streak = 0;
  }, 100);
})();
