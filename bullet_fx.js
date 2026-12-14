(function() {
  const BULLET_COLORS = {
    default: 0x38bdf8, // Неоново-голубой трассер
    fade:    0xff4d94, // Розовый трассер
    asiimov: 0xf97316, // Оранжевый трассер
    case:    0x60a5fa  // Синий плазменный трассер
  };

  const activeBullets = [];

  function spawnImpact(pos, colorHex) {
    if (typeof scene === 'undefined' || !scene) return;

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.03, 0.14, 12),
      new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.9, side: THREE.DoubleSide })
    );
    ring.position.copy(pos);
    if (typeof camera !== 'undefined' && camera) ring.lookAt(camera.position);
    scene.add(ring);

    const sparks = [];
    for (let i = 0; i < 6; i++) {
      const sp = new THREE.Mesh(
        new THREE.BoxGeometry(0.035, 0.035, 0.035),
        new THREE.MeshBasicMaterial({ color: 0xffffff })
      );
      sp.position.copy(pos);
      scene.add(sp);
      sparks.push({
        mesh: sp,
        vx: (Math.random() - 0.5) * 6,
        vy: Math.random() * 4 + 1,
        vz: (Math.random() - 0.5) * 6
      });
    }

    let t = 0;
    const iv = setInterval(() => {
      t += 0.03;
      ring.scale.addScalar(0.25);
      ring.material.opacity = Math.max(0, 0.9 - t * 3);
      for (const s of sparks) {
        s.vy -= 14 * 0.03;
        s.mesh.position.x += s.vx * 0.03;
        s.mesh.position.y += s.vy * 0.03;
        s.mesh.position.z += s.vz * 0.03;
      }
      if (t >= 0.3) {
        scene.remove(ring);
        for (const s of sparks) scene.remove(s.mesh);
        clearInterval(iv);
      }
    }, 30);
  }

  function spawnFlyingBullet() {
    if (typeof scene === 'undefined' || !scene || typeof camera === 'undefined' || !camera) return;

    const s = window.selectedSkin || 'default';
    const col = BULLET_COLORS[s] || BULLET_COLORS.default;
    const wKey = typeof currentWeaponKey !== 'undefined' ? currentWeaponKey : 'deagle';

    // Начальная точка — дуло оружия в правой руке (или центр при зуме AWP)
    const startPos = new THREE.Vector3();
    if (typeof isZoomed !== 'undefined' && isZoomed) {
      startPos.copy(camera.position).add(new THREE.Vector3(0, -0.05, -0.5).applyQuaternion(camera.quaternion));
    } else {
      startPos.copy(camera.position).add(new THREE.Vector3(0.22, -0.15, -0.65).applyQuaternion(camera.quaternion));
    }

    // Конечная точка по направлению прицела с учётом препятствий
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(0, 0), camera);
    let endPos = ray.ray.origin.clone().add(ray.ray.direction.clone().multiplyScalar(55));

    if (typeof colliders !== 'undefined') {
      for (const box of colliders) {
        const hit = new THREE.Vector3();
        if (ray.ray.intersectBox(box, hit) && ray.ray.origin.distanceTo(hit) < ray.ray.origin.distanceTo(endPos)) {
          endPos.copy(hit);
        }
      }
    }

    // Объёмный вытянутый снаряд (3D-пуля с трассером)
    const bulletLen = wKey === 'awp' ? 2.4 : 1.1;
    const bulletThick = wKey === 'awp' ? 0.024 : 0.014;
    const bulletMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(bulletThick * 0.3, bulletThick, bulletLen, 8),
      new THREE.MeshBasicMaterial({ color: col })
    );
    bulletMesh.geometry.rotateX(Math.PI / 2);
    bulletMesh.position.copy(startPos);
    bulletMesh.lookAt(endPos);
    scene.add(bulletMesh);

    // Если AWP — оставляем дополнительный энергетический луч-шлейф
    if (wKey === 'awp') {
      const dist = startPos.distanceTo(endPos);
      const beam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.012, 0.012, dist, 8),
        new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.55 })
      );
      beam.geometry.rotateX(Math.PI / 2);
      beam.position.copy(startPos).lerp(endPos, 0.5);
      beam.lookAt(endPos);
      scene.add(beam);
      setTimeout(() => scene.remove(beam), 260);
    }

    const dir = endPos.clone().sub(startPos);
    const totalDist = dir.length();
    dir.normalize();

    activeBullets.push({
      mesh: bulletMesh,
      dir,
      traveled: 0,
      totalDist,
      endPos,
      color: col,
      speed: wKey === 'awp' ? 160 : 115
    });
  }

  let prevAmmo = -1, lastTime = performance.now();
  function bulletLoop() {
    requestAnimationFrame(bulletLoop);
    const now = performance.now();
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;

    if (typeof ammo !== 'undefined') {
      if (prevAmmo !== -1 && ammo < prevAmmo && (typeof activeSlot === 'undefined' || activeSlot === 1)) {
        spawnFlyingBullet();
      }
      prevAmmo = ammo;
    }

    for (let i = activeBullets.length - 1; i >= 0; i--) {
      const b = activeBullets[i];
      const step = b.speed * dt;
      b.mesh.position.addScaledVector(b.dir, step);
      b.traveled += step;

      if (b.traveled >= b.totalDist) {
        scene.remove(b.mesh);
        spawnImpact(b.endPos, b.color);
        activeBullets.splice(i, 1);
      }
    }
  }
  bulletLoop();
})();
