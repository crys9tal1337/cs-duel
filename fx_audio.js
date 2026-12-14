(function() {
  let ctx = null;
  function getCtx() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function playNoise(dur, freq, vol) {
    const c = getCtx(); if (!c) return;
    const buf = c.createBuffer(1, c.sampleRate * dur, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const s = c.createBufferSource(); s.buffer = buf;
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq;
    const g = c.createGain();
    g.gain.setValueAtTime(vol, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
    s.connect(f); f.connect(g); g.connect(c.destination);
    s.start();
  }

  function playTone(f1, f2, dur, vol, type) {
    const c = getCtx(); if (!c) return;
    const o = c.createOscillator(); o.type = type || 'triangle';
    o.frequency.setValueAtTime(f1, c.currentTime);
    o.frequency.exponentialRampToValueAtTime(f2, c.currentTime + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(vol, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
    o.connect(g); g.connect(c.destination);
    o.start(); o.stop(c.currentTime + dur);
  }

  window.playShotSound = function(key, slot) {
    if (slot === 3) { playNoise(0.12, 2400, 0.25); return; }
    if (key === 'awp') { playNoise(0.55, 900, 0.65); playTone(160, 32, 0.45, 0.6, 'sawtooth'); }
    else if (key === 'ak47') { playNoise(0.22, 1600, 0.45); playTone(210, 55, 0.16, 0.4, 'square'); }
    else { playNoise(0.32, 1200, 0.55); playTone(190, 42, 0.25, 0.5, 'sawtooth'); }
  };

  window.restoreEnemyBody = function() {
    if (typeof enemyMesh !== 'undefined' && enemyMesh) {
      enemyMesh.visible = true;
    }
  };

  window.explodeBody = function(pos, hideEnemy) {
    if (typeof scene === 'undefined' || !scene || !pos) return;
    playNoise(1.0, 480, 0.95);
    playTone(120, 18, 0.9, 0.9, 'sawtooth');

    const center = pos.clone().add(new THREE.Vector3(0, 1.0, 0));
    const wave = new THREE.Mesh(
      new THREE.SphereGeometry(0.45, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xff4500, transparent: true, opacity: 0.9 })
    );
    wave.position.copy(center);
    scene.add(wave);

    const flying = [];
    if (hideEnemy && typeof enemyMesh !== 'undefined' && enemyMesh) {
      enemyMesh.visible = false;
      enemyMesh.updateMatrixWorld(true);
      enemyMesh.children.forEach(part => {
        const clone = part.clone();
        part.getWorldPosition(clone.position);
        part.getWorldQuaternion(clone.quaternion);
        scene.add(clone);
        flying.push({
          mesh: clone,
          vx: (Math.random() - 0.5) * 14,
          vy: Math.random() * 9 + 4,
          vz: (Math.random() - 0.5) * 14
        });
      });
    }

    const gibs = [];
    for (let i = 0; i < 28; i++) {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.18, 0.18),
        new THREE.MeshBasicMaterial({ color: i % 3 === 0 ? 0xff9900 : 0xb91c1c })
      );
      m.position.copy(center);
      scene.add(m);
      gibs.push({ mesh: m, vx: (Math.random() - 0.5) * 15, vy: Math.random() * 10 + 3, vz: (Math.random() - 0.5) * 15 });
    }

    let t = 0;
    const iv = setInterval(() => {
      t += 0.03;
      wave.scale.addScalar(0.55);
      wave.material.opacity = Math.max(0, 0.9 - t * 2.5);
      for (const f of flying) {
        f.vy -= 22 * 0.03;
        f.mesh.position.x += f.vx * 0.03;
        f.mesh.position.y += f.vy * 0.03;
        f.mesh.position.z += f.vz * 0.03;
        f.mesh.rotation.x += 0.35;
        if (f.mesh.position.y < 0.12) { f.mesh.position.y = 0.12; f.vy *= -0.35; }
      }
      for (const g of gibs) {
        g.vy -= 20 * 0.03;
        g.mesh.position.x += g.vx * 0.03;
        g.mesh.position.y += g.vy * 0.03;
        g.mesh.position.z += g.vz * 0.03;
        if (g.mesh.position.y < 0.08) { g.mesh.position.y = 0.08; g.vy *= -0.4; }
      }
      if (t >= 1.15) {
        scene.remove(wave);
        for (const f of flying) scene.remove(f.mesh);
        for (const g of gibs) scene.remove(g.mesh);
        clearInterval(iv);
      }
    }, 30);
  };

  window.addEventListener('keydown', e => {
    if (e.code === 'ShiftLeft') {
      e.preventDefault();
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'ControlLeft', key: 'Control', bubbles: true }));
    }
    if (e.code === 'KeyR') playTone(320, 520, 0.25, 0.25, 'sine');
  }, true);

  window.addEventListener('keyup', e => {
    if (e.code === 'ShiftLeft') {
      e.preventDefault();
      window.dispatchEvent(new KeyboardEvent('keyup', { code: 'ControlLeft', key: 'Control', bubbles: true }));
    }
  }, true);

  let prevAmmo = -1, prevBotHp = 100, prevHp = 100, stepTimer = 0, exploded = false;
  setInterval(() => {
    if (typeof ammo !== 'undefined') {
      if (prevAmmo !== -1 && ammo < prevAmmo) {
        window.playShotSound(typeof currentWeaponKey !== 'undefined' ? currentWeaponKey : 'deagle', typeof activeSlot !== 'undefined' ? activeSlot : 1);
      }
      prevAmmo = ammo;
    }
    if (typeof botHp !== 'undefined' && typeof enemyMesh !== 'undefined' && enemyMesh) {
      if (prevBotHp > 0 && botHp <= 0 && !exploded) {
        exploded = true;
        window.explodeBody(enemyMesh.position, true);
      } else if (botHp > 0 && exploded) {
        exploded = false;
        window.restoreEnemyBody();
      }
      prevBotHp = botHp;
    }
    if (typeof hp !== 'undefined') {
      if (prevHp > 0 && hp <= 0 && typeof playerPos !== 'undefined') {
        window.explodeBody(playerPos, false);
      }
      prevHp = hp;
    }
    if (typeof playerVel !== 'undefined' && typeof isGrounded !== 'undefined' && isGrounded) {
      const spd = Math.hypot(playerVel.x, playerVel.z);
      if (spd > 1.5) {
        stepTimer -= 0.05;
        if (stepTimer <= 0) { stepTimer = spd > 6 ? 0.32 : 0.48; playNoise(0.06, 380, 0.15); }
      }
    }
  }, 50);
})();
