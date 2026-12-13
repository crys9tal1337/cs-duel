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

  function playNoise(dur, filterFreq, vol, type = 'lowpass') {
    const c = getCtx(); if (!c) return;
    const buf = c.createBuffer(1, c.sampleRate * dur, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const src = c.createBufferSource(); src.buffer = buf;
    const flt = c.createBiquadFilter(); flt.type = type; flt.frequency.value = filterFreq;
    const gain = c.createGain();
    gain.gain.setValueAtTime(vol, c.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
    src.connect(flt); flt.connect(gain); gain.connect(c.destination);
    src.start();
  }

  function playTone(f1, f2, dur, vol, type = 'triangle') {
    const c = getCtx(); if (!c) return;
    const osc = c.createOscillator(); osc.type = type;
    osc.frequency.setValueAtTime(f1, c.currentTime);
    osc.frequency.exponentialRampToValueAtTime(f2, c.currentTime + dur);
    const gain = c.createGain();
    gain.gain.setValueAtTime(vol, c.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
    osc.connect(gain); gain.connect(c.destination);
    osc.start(); osc.stop(c.currentTime + dur);
  }

  window.playShotSound = function(key, slot) {
    if (slot === 3) { playNoise(0.12, 2400, 0.25, 'bandpass'); return; }
    if (key === 'awp') {
      playNoise(0.55, 900, 0.65); playTone(160, 32, 0.45, 0.6, 'sawtooth');
    } else if (key === 'ak47') {
      playNoise(0.22, 1600, 0.45); playTone(210, 55, 0.16, 0.4, 'square');
    } else {
      playNoise(0.32, 1200, 0.55); playTone(190, 42, 0.25, 0.5, 'sawtooth');
    }
  };

  window.playExplosionSound = function() {
    playNoise(0.9, 550, 0.85);
    playTone(110, 22, 0.8, 0.8, 'sawtooth');
  };

  function spawnShell() {
    if (typeof scene === 'undefined' || !scene || typeof camera === 'undefined') return;
    const shell = new THREE.Mesh(
      new THREE.CylinderGeometry(0.008, 0.008, 0.03, 6),
      new THREE.MeshBasicMaterial({ color: 0xfbbf24 })
    );
    shell.position.copy(camera.position).add(new THREE.Vector3(0.2, -0.15, -0.2).applyQuaternion(camera.quaternion));
    scene.add(shell);
    const vel = new THREE.Vector3(1.8 + Math.random(), 2.2, 0.5).applyQuaternion(camera.quaternion);
    let life = 0.6;
    const iv = setInterval(() => {
      life -= 0.03; vel.y -= 9.8 * 0.03;
      shell.position.addScaledVector(vel, 0.03);
      shell.rotation.x += 0.4; shell.rotation.z += 0.3;
      if (life <= 0) { scene.remove(shell); clearInterval(iv); }
    }, 30);
  }

  window.explodeBody = function(pos) {
    if (typeof scene === 'undefined' || !scene || !pos) return;
    window.playExplosionSound();

    const wave = new THREE.Mesh(
      new THREE.SphereGeometry(0.4, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xff5500, transparent: true, opacity: 0.85 })
    );
    wave.position.copy(pos).add(new THREE.Vector3(0, 1.0, 0));
    scene.add(wave);

    const pieces = [];
    for (let i = 0; i < 26; i++) {
      const col = i % 3 === 0 ? 0xffaa00 : (i % 2 === 0 ? 0xd9383a : 0x1c2128);
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(0.14 + Math.random() * 0.14, 0.14 + Math.random() * 0.14, 0.14 + Math.random() * 0.14),
        new THREE.MeshStandardMaterial({ color: col, roughness: 0.5 })
      );
      m.position.copy(wave.position);
      scene.add(m);
      pieces.push({
        mesh: m,
        vx: (Math.random() - 0.5) * 11,
        vy: Math.random() * 8 + 3,
        vz: (Math.random() - 0.5) * 11
      });
    }

    let t = 0;
    const iv = setInterval(() => {
      t += 0.03;
      wave.scale.addScalar(0.45);
      wave.material.opacity = Math.max(0, 0.85 - t * 2.2);
      for (const p of pieces) {
        p.vy -= 18 * 0.03;
        p.mesh.position.x += p.vx * 0.03;
        p.mesh.position.y += p.vy * 0.03;
        p.mesh.position.z += p.vz * 0.03;
        p.mesh.rotation.x += 0.25; p.mesh.rotation.y += 0.2;
        if (p.mesh.position.y < 0.08) { p.mesh.position.y = 0.08; p.vy *= -0.4; }
      }
      if (t >= 1.2) {
        scene.remove(wave);
        for (const p of pieces) scene.remove(p.mesh);
        clearInterval(iv);
      }
    }, 30);
  };

  window.addEventListener('keydown', e => {
    if (typeof keys !== 'undefined' && (e.code === 'ShiftLeft' || e.code === 'ShiftRight')) {
      keys['ControlLeft'] = true;
    }
    if (e.code === 'KeyR') playTone(320, 520, 0.25, 0.25, 'sine');
  });

  window.addEventListener('keyup', e => {
    if (typeof keys !== 'undefined' && (e.code === 'ShiftLeft' || e.code === 'ShiftRight')) {
      keys['ControlLeft'] = false;
    }
  });

  let prevAmmo = -1, prevBotHp = 100, prevHp = 100, stepTimer = 0, exploded = false;
  setInterval(() => {
    if (typeof ammo !== 'undefined') {
      if (prevAmmo !== -1 && ammo < prevAmmo) {
        window.playShotSound(typeof currentWeaponKey !== 'undefined' ? currentWeaponKey : 'deagle', typeof activeSlot !== 'undefined' ? activeSlot : 1);
        spawnShell();
      }
      prevAmmo = ammo;
    }

    if (typeof botHp !== 'undefined' && typeof enemyMesh !== 'undefined' && enemyMesh) {
      if (prevBotHp > 0 && botHp <= 0 && !exploded) {
        exploded = true;
        enemyMesh.visible = false;
        window.explodeBody(enemyMesh.position);
      } else if (botHp > 0 && exploded) {
        exploded = false;
        enemyMesh.visible = true;
      }
      if (botHp < prevBotHp && botHp > 0) playTone(950, 600, 0.07, 0.35, 'sine');
      prevBotHp = botHp;
    }

    if (typeof hp !== 'undefined') {
      if (prevHp > 0 && hp <= 0 && typeof playerPos !== 'undefined') window.explodeBody(playerPos);
      prevHp = hp;
    }

    if (typeof playerVel !== 'undefined' && typeof isGrounded !== 'undefined' && isGrounded) {
      const spd = Math.hypot(playerVel.x, playerVel.z);
      if (spd > 1.5) {
        stepTimer -= 0.05;
        if (stepTimer <= 0) {
          stepTimer = spd > 6 ? 0.32 : 0.48;
          playNoise(0.06, 380, 0.15);
        }
      }
    }
  }, 50);
})();
