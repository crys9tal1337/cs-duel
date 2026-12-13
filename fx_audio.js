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
    playNoise(1.0, 480, 0.95);
    playTone(120, 18, 0.9, 0.9, 'sawtooth');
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

  let savedParts = [];
  window.explodeBody = function(pos) {
    if (typeof scene === 'undefined' || !scene || !pos) return;
    window.playExplosionSound();

    const center = pos.clone().add(new THREE.Vector3(0, 1.0, 0));
    const wave = new THREE.Mesh(
      new THREE.SphereGeometry(0.45, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xff4500, transparent: true, opacity: 0.9 })
    );
    wave.position.copy(center);
    scene.add(wave);

    const flash = new THREE.PointLight(0xff6600, 8, 18);
    flash.position.copy(center);
    scene.add(flash);

    const flying = [];
    if (typeof enemyMesh !== 'undefined' && enemyMesh && savedParts.length === 0) {
      enemyMesh.children.forEach(part => {
        savedParts.push({ mesh: part, pos: part.position.clone(), rot: part.rotation.clone() });
        flying.push({
          mesh: part,
          vx: (Math.random() - 0.5) * 14,
          vy: Math.random() * 9 + 4,
          vz: (Math.random() - 0.5) * 14,
          rx: (Math.random() - 0.5) * 14,
          rz: (Math.random() - 0.5) * 14
        });
      });
    }

    const gibs = [];
    for (let i = 0; i < 32; i++) {
      const isFire = i % 3 === 0;
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(0.14 + Math.random() * 0.16, 0.14 + Math.random() * 0.16, 0.14 + Math.random() * 0.16),
        new THREE.MeshBasicMaterial({ color: isFire ? 0xff9900 : 0xb91c1c })
      );
      m.position.copy(center);
      scene.add(m);
      gibs.push({
        mesh: m,
        vx: (Math.random() - 0.5) * 15,
        vy: Math.random() * 10 + 3,
        vz: (Math.random() - 0.5) * 15
      });
    }

    let t = 0;
    const iv = setInterval(() => {
      t += 0.03;
      wave.scale.addScalar(0.55);
      wave.material.opacity = Math.max(0, 0.9 - t * 2.5);
      flash.intensity = Math.max(0, 8 - t * 18);

      for (const f of flying) {
        f.vy -= 22 * 0.03;
        f.mesh.position.x += f.vx * 0.03;
        f.mesh.position.y += f.vy * 0.03;
        f.mesh.position.z += f.vz * 0.03;
        f.mesh.rotation.x += f.rx * 0.03;
        f.mesh.rotation.z += f.rz * 0.03;
        if (f.mesh.position.y < 0.12) { f.mesh.position.y = 0.12; f.vy *= -0.35; f.vx *= 0.7; f.vz *= 0.7; }
      }

      for (const g of gibs) {
        g.vy -= 20 * 0.03;
        g.mesh.position.x += g.vx * 0.03;
        g.mesh.position.y += g.vy * 0.03;
        g.mesh.position.z += g.vz * 0.03;
        g.mesh.rotation.x += 0.3; g.mesh.rotation.y += 0.25;
        if (g.mesh.position.y < 0.08) { g.mesh.position.y = 0.08; g.vy *= -0.4; }
      }

      if (t >= 1.15) {
        scene.remove(wave); scene.remove(flash);
        for (const g of gibs) scene.remove(g.mesh);
        clearInterval(iv);
      }
    }, 30);
  };

  function restoreBody() {
    if (savedParts.length === 0) return;
    for (const s of savedParts) {
      s.mesh.position.copy(s.pos);
      s.mesh.rotation.copy(s.rot);
    }
    savedParts = [];
  }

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
        spawnShell();
      }
      prevAmmo = ammo;
    }

    if (typeof botHp !== 'undefined' && typeof enemyMesh !== 'undefined' && enemyMesh) {
      if (prevBotHp > 0 && botHp <= 0 && !exploded) {
        exploded = true;
        window.explodeBody(enemyMesh.position);
      } else if (botHp > 0 && exploded) {
        exploded = false;
        restoreBody();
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
