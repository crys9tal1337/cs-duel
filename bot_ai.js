(function() {
  let botVelY = 0;
  let botGrounded = true;
  let targetPt = new THREE.Vector3(0, 0, -12);
  let moveTimer = 0;
  let strafeDir = 1;
  let strafeTimer = 0;
  let jumpCooldown = 0;
  let shootCooldown = 1.2;

  const WAYPOINTS = [
    new THREE.Vector3(0, 0, -13),
    new THREE.Vector3(-5, 0, -14),
    new THREE.Vector3(5, 0, -14),
    new THREE.Vector3(-11, 2.4, -5),
    new THREE.Vector3(-11, 1.2, -2.4),
    new THREE.Vector3(11, 2.4, 5),
    new THREE.Vector3(11, 1.2, 2.4),
    new THREE.Vector3(-3.0, 1.1, 0),
    new THREE.Vector3(3.0, 1.1, 0),
    new THREE.Vector3(0, 2.2, 0),
    new THREE.Vector3(0, 0, 13)
  ];

  const BLOCKS = [
    { minX: -2.2, maxX: 2.2, minZ: -1.8, maxZ: 1.8, topY: 2.2 },
    { minX: -1.1, maxX: 1.1, minZ: -1.1, maxZ: 1.1, topY: 3.4 },
    { minX: -3.8, maxX: -2.2, minZ: -1.2, maxZ: 1.2, topY: 1.1 },
    { minX: 2.2, maxX: 3.8, minZ: -1.2, maxZ: 1.2, topY: 1.1 },
    { minX: -12.8, maxX: -9.2, minZ: -6.8, maxZ: -3.2, topY: 2.4 },
    { minX: -12.2, maxX: -9.8, minZ: -3.2, maxZ: -1.6, topY: 1.2 },
    { minX: 9.2, maxX: 12.8, minZ: 3.2, maxZ: 6.8, topY: 2.4 },
    { minX: 9.8, maxX: 12.2, minZ: 1.6, maxZ: 3.2, topY: 1.2 },
    { minX: -6.1, maxX: -2.9, minZ: 9.4, maxZ: 10.6, topY: 1.5 },
    { minX: 2.9, maxX: 6.1, minZ: 9.4, maxZ: 10.6, topY: 1.5 },
    { minX: -6.1, maxX: -2.9, minZ: -10.6, maxZ: -9.4, topY: 1.5 },
    { minX: 2.9, maxX: 6.1, minZ: -10.6, maxZ: -9.4, topY: 1.5 }
  ];

  function getFloorAt(x, z, curY) {
    let h = 0;
    for (const p of BLOCKS) {
      if (x >= p.minX - 0.35 && x <= p.maxX + 0.35 && z >= p.minZ - 0.35 && z <= p.maxZ + 0.35) {
        if (curY >= p.topY - 0.35 && p.topY > h) h = p.topY;
      }
    }
    return h;
  }

  function isBlocked(nx, nz, curY) {
    if (nx < -20.0 || nx > 20.0 || nz < -20.0 || nz > 20.0) return true;
    const r = 0.55;
    for (const b of BLOCKS) {
      if (nx + r > b.minX && nx - r < b.maxX && nz + r > b.minZ && nz - r < b.maxZ) {
        if (b.topY > curY + 0.35) return true;
      }
    }
    return false;
  }

  // Выталкивание бота, если он оказался внутри блока
  function resolvePenetration(pos) {
    const r = 0.55;
    for (const b of BLOCKS) {
      if (b.topY > pos.y + 0.35 && pos.x + r > b.minX && pos.x - r < b.maxX && pos.z + r > b.minZ && pos.z - r < b.maxZ) {
        const dLeft = Math.abs((pos.x + r) - b.minX);
        const dRight = Math.abs(b.maxX - (pos.x - r));
        const dFront = Math.abs((pos.z + r) - b.minZ);
        const dBack = Math.abs(b.maxZ - (pos.z - r));
        const minD = Math.min(dLeft, dRight, dFront, dBack);
        if (minD === dLeft) pos.x = b.minX - r;
        else if (minD === dRight) pos.x = b.maxX + r;
        else if (minD === dFront) pos.z = b.minZ - r;
        else pos.z = b.maxZ + r;
      }
    }
  }

  function hasLineOfSight(fromPos, toPos) {
    if (typeof colliders === 'undefined') return true;
    const dir = toPos.clone().sub(fromPos);
    const dist = dir.length();
    dir.normalize();
    const ray = new THREE.Ray(fromPos, dir);
    for (const box of colliders) {
      const hit = new THREE.Vector3();
      if (ray.intersectBox(box, hit) && fromPos.distanceTo(hit) < dist - 0.4) return false;
    }
    return true;
  }

  let lastTime = performance.now();
  function aiLoop() {
    requestAnimationFrame(aiLoop);
    const now = performance.now();
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;

    if (typeof vsBot === 'undefined' || !vsBot) return;
    if (typeof botHp === 'undefined' || botHp <= 0) return;
    if (typeof canPlay !== 'undefined' && !canPlay) return;
    if (typeof enemyTargetPos === 'undefined' || typeof playerPos === 'undefined') return;

    if (typeof botShootTimer !== 'undefined') botShootTimer = 99;

    moveTimer -= dt;
    strafeTimer -= dt;
    jumpCooldown -= dt;
    shootCooldown -= dt;

    const botEye = enemyTargetPos.clone().add(new THREE.Vector3(0, 1.55, 0));
    const canSee = hasLineOfSight(botEye, playerPos);

    const distToWp = Math.hypot(targetPt.x - enemyTargetPos.x, targetPt.z - enemyTargetPos.z);
    if (moveTimer <= 0 || distToWp < 1.1) {
      moveTimer = 2.6 + Math.random() * 2.2;
      targetPt = WAYPOINTS[Math.floor(Math.random() * WAYPOINTS.length)].clone();
    }

    if (strafeTimer <= 0) {
      strafeTimer = 0.55 + Math.random() * 0.7;
      strafeDir = Math.random() < 0.5 ? 1 : -1;
      if (typeof enemyCrouch !== 'undefined') enemyCrouch = canSee && Math.random() < 0.25;
    }

    const toWp = new THREE.Vector3(targetPt.x - enemyTargetPos.x, 0, targetPt.z - enemyTargetPos.z);
    if (toWp.lengthSq() > 0.01) toWp.normalize();

    const toPlayer = new THREE.Vector3(playerPos.x - enemyTargetPos.x, 0, playerPos.z - enemyTargetPos.z);
    const rightVec = new THREE.Vector3(-toPlayer.z, 0, toPlayer.x).normalize();

    const moveDir = new THREE.Vector3();
    if (canSee) {
      moveDir.addScaledVector(rightVec, strafeDir * 0.85);
      moveDir.addScaledVector(toWp, 0.45);
    } else {
      moveDir.copy(toWp);
    }
    if (moveDir.lengthSq() > 0.01) moveDir.normalize();

    const speed = (typeof enemyCrouch !== 'undefined' && enemyCrouch) ? 3.8 : 6.2;
    const stepX = moveDir.x * speed * dt;
    const stepZ = moveDir.z * speed * dt;

    // Прыжок при приближении к ступеньке или невысокому препятствию
    const blockedAhead = isBlocked(enemyTargetPos.x + moveDir.x * 0.85, enemyTargetPos.z + moveDir.z * 0.85, enemyTargetPos.y);
    if (botGrounded && jumpCooldown <= 0 && (blockedAhead || (canSee && Math.random() < 0.015))) {
      botVelY = 8.4;
      botGrounded = false;
      jumpCooldown = 0.8;
    }

    if (!isBlocked(enemyTargetPos.x + stepX, enemyTargetPos.z, enemyTargetPos.y)) {
      enemyTargetPos.x += stepX;
    } else {
      strafeDir *= -1;
      targetPt = WAYPOINTS[Math.floor(Math.random() * WAYPOINTS.length)].clone();
    }

    if (!isBlocked(enemyTargetPos.x, enemyTargetPos.z + stepZ, enemyTargetPos.y)) {
      enemyTargetPos.z += stepZ;
    } else {
      strafeDir *= -1;
      targetPt = WAYPOINTS[Math.floor(Math.random() * WAYPOINTS.length)].clone();
    }

    resolvePenetration(enemyTargetPos);

    botVelY -= 20 * dt;
    enemyTargetPos.y += botVelY * dt;
    const floorY = getFloorAt(enemyTargetPos.x, enemyTargetPos.z, enemyTargetPos.y);
    if (enemyTargetPos.y <= floorY) {
      enemyTargetPos.y = floorY;
      botVelY = 0;
      botGrounded = true;
    }

    if (typeof enemyTargetYaw !== 'undefined') enemyTargetYaw = Math.atan2(-toPlayer.x, -toPlayer.z);

    if (canSee && shootCooldown <= 0 && typeof hp !== 'undefined' && hp > 0) {
      const wKey = typeof currentWeaponKey !== 'undefined' ? currentWeaponKey : 'deagle';
      shootCooldown = wKey === 'ak47' ? 0.32 : (wKey === 'awp' ? 1.65 : 0.65);

      if (typeof window.playShotSound === 'function') window.playShotSound(wKey, 1);

      const hitChance = wKey === 'awp' ? 0.38 : (wKey === 'ak47' ? 0.22 : 0.28);
      if (Math.random() < hitChance) {
        const dmg = wKey === 'awp' ? 85 : (wKey === 'ak47' ? 22 : 34);
        hp = Math.max(0, hp - dmg);
        if (typeof updateHUD === 'function') updateHUD();
        if (hp === 0) {
          if (typeof enemyScore !== 'undefined') enemyScore++;
          if (typeof updateScoreUI === 'function') updateScoreUI();
          if (typeof window.forceNextRound === 'function') window.forceNextRound();
        }
      }
    }
  }
  aiLoop();
})();
