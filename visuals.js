(function() {
  let prevYaw = 0, prevPitch = 0, bobTime = 0, lastAmmo = -1, flashTimer = 0;
  let muzzleLight = null, muzzleMesh = null, styled = false;

  function makeBrickTex() {
    const c = document.createElement('canvas'); c.width = 128; c.height = 128;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#3b4252'; ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = '#434c5e';
    for (let y = 0; y < 128; y += 32) {
      const off = (y / 32) % 2 === 0 ? 0 : 32;
      for (let x = -32; x < 128; x += 64) ctx.fillRect(x + off + 2, y + 2, 60, 28);
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(6, 2);
    return t;
  }

  function enhanceArena() {
    if (styled || typeof scene === 'undefined' || !scene) return;
    styled = true;

    scene.background = new THREE.Color(0x1e293b);
    scene.fog = new THREE.FogExp2(0x1e293b, 0.018);

    const rim = new THREE.DirectionalLight(0x60a5fa, 0.65);
    rim.position.set(-18, 14, -18);
    scene.add(rim);

    const wallTex = makeBrickTex();
    scene.traverse(obj => {
      if (obj.isMesh && obj.geometry && obj.geometry.type === 'BoxGeometry') {
        const p = obj.geometry.parameters;
        if (p && p.width > 20) {
          obj.material = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.85, metalness: 0.1 });
        } else if (p && p.width > 2.5 && p.height > 2) {
          obj.material = new THREE.MeshStandardMaterial({ color: 0xb47b44, roughness: 0.75 });
          const edge = new THREE.LineSegments(
            new THREE.EdgesGeometry(obj.geometry),
            new THREE.LineBasicMaterial({ color: 0x3e2723 })
          );
          obj.add(edge);
        }
      }
    });

    muzzleLight = new THREE.PointLight(0xffaa33, 0, 7);
    muzzleMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.055, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0 })
    );
    if (typeof weaponGroup !== 'undefined' && weaponGroup) {
      muzzleLight.position.set(0, 0.04, -0.55);
      muzzleMesh.position.set(0, 0.04, -0.55);
      weaponGroup.add(muzzleLight, muzzleMesh);
    }
  }

  function spawnSpark(pos) {
    if (typeof scene === 'undefined' || !scene) return;
    for (let i = 0; i < 6; i++) {
      const p = new THREE.Mesh(
        new THREE.BoxGeometry(0.04, 0.04, 0.04),
        new THREE.MeshBasicMaterial({ color: 0xffd166 })
      );
      p.position.copy(pos);
      scene.add(p);
      const vx = (Math.random() - 0.5) * 4;
      const vy = Math.random() * 3 + 1;
      const vz = (Math.random() - 0.5) * 4;
      let life = 0.25;
      const iv = setInterval(() => {
        life -= 0.03;
        p.position.x += vx * 0.03;
        p.position.y += vy * 0.03;
        p.position.z += vz * 0.03;
        if (life <= 0) { scene.remove(p); clearInterval(iv); }
      }, 30);
    }
  }

  let lastTime = performance.now();
  function visualLoop() {
    requestAnimationFrame(visualLoop);
    const now = performance.now();
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;

    if (typeof scene === 'undefined' || !scene || typeof weaponGroup === 'undefined' || !weaponGroup) return;
    enhanceArena();

    if (typeof ammo !== 'undefined') {
      if (lastAmmo !== -1 && ammo < lastAmmo) {
        flashTimer = 0.06;
        weaponGroup.rotation.x += 0.16;
        weaponGroup.position.z += 0.08;
        if (typeof enemyMesh !== 'undefined' && enemyMesh) spawnSpark(enemyMesh.position.clone().add(new THREE.Vector3(0, 1.2, 0)));
      }
      lastAmmo = ammo;
    }

    if (muzzleLight && muzzleMesh) {
      if (flashTimer > 0) {
        flashTimer -= dt;
        muzzleLight.intensity = 4.5;
        muzzleMesh.material.opacity = 0.9;
        muzzleMesh.scale.setScalar(0.8 + Math.random() * 0.6);
      } else {
        muzzleLight.intensity = 0;
        muzzleMesh.material.opacity = 0;
      }
    }

    const speed = typeof playerVel !== 'undefined' ? Math.hypot(playerVel.x, playerVel.z) : 0;
    const baseX = (typeof activeSlot !== 'undefined' && activeSlot === 3) ? 0.26 : 0.25;
    const baseY = -0.22;

    if (speed > 0.3 && typeof isGrounded !== 'undefined' && isGrounded) {
      bobTime += dt * speed * 1.45;
      weaponGroup.position.x += (baseX + Math.cos(bobTime) * 0.014 - weaponGroup.position.x) * 12 * dt;
      weaponGroup.position.y += (baseY + Math.abs(Math.sin(bobTime)) * 0.016 - weaponGroup.position.y) * 12 * dt;
    } else {
      bobTime += dt * 1.8;
      weaponGroup.position.x += (baseX - weaponGroup.position.x) * 10 * dt;
      weaponGroup.position.y += (baseY + Math.sin(bobTime) * 0.003 - weaponGroup.position.y) * 10 * dt;
    }

    if (typeof yaw !== 'undefined' && typeof pitch !== 'undefined') {
      const dyaw = yaw - prevYaw;
      const dpitch = pitch - prevPitch;
      prevYaw = yaw; prevPitch = pitch;

      if (typeof isInspecting !== 'undefined' && isInspecting && typeof activeSlot !== 'undefined' && activeSlot === 3) {
        weaponGroup.rotation.z += 14 * dt;
        weaponGroup.rotation.x = 0.35;
      } else if (typeof isInspecting === 'undefined' || !isInspecting) {
        weaponGroup.rotation.y += (dyaw * 2.5 - weaponGroup.rotation.y) * 10 * dt;
        weaponGroup.rotation.z += (-dyaw * 3.0 - weaponGroup.rotation.z) * 10 * dt;
        weaponGroup.rotation.x += (dpitch * 1.8 - weaponGroup.rotation.x) * 10 * dt;
      }
    }

    if (typeof enemyMesh !== 'undefined' && enemyMesh) {
      enemyMesh.position.y = Math.abs(Math.sin(now * 0.008)) * 0.04;
    }
  }
  visualLoop();
})();
