const WEAPONS = {
  deagle: { name: 'Desert Eagle', dmg: 45, rate: 0.35, ammo: 7, reload: 1.5, auto: false },
  ak47:   { name: 'АК-47', dmg: 27, rate: 0.11, ammo: 30, reload: 2.0, auto: true },
  awp:    { name: 'Снайперская винтовка', dmg: 100, rate: 1.3, ammo: 5, reload: 2.4, auto: false }
};
let currentWeaponKey = 'deagle', activeSlot = 1, ammo = 7, isReloading = false;
let isInspecting = false, inspectTimer = 0, lastShotTime = 0, isZoomed = false, canPlay = false;

function rollWeaponKey() { const r = Math.random() * 100; return r < 10 ? 'awp' : (r < 50 ? 'ak47' : 'deagle'); }
function startNewRound() { const chosen = rollWeaponKey(); sendNet({ type: 'round_start', weapon: chosen }); runWheelAnimation(chosen); }

function runWheelAnimation(chosenKey) {
  canPlay = false; isZoomed = false; updateZoomVisual();
  const overlay = document.getElementById('wheel-overlay'), track = document.getElementById('wheel-track');
  overlay.style.display = 'flex'; track.style.transition = 'none'; track.style.transform = 'translateX(0px)'; track.innerHTML = '';
  const pool = ['deagle','deagle','deagle','deagle','deagle','ak47','ak47','ak47','ak47','awp'];
  for (let i = 0; i < 35; i++) {
    const key = (i === 28) ? chosenKey : pool[Math.floor(Math.random() * pool.length)];
    const div = document.createElement('div');
    div.className = 'wheel-item w-' + key; div.innerText = WEAPONS[key].name;
    track.appendChild(div);
  }
  requestAnimationFrame(() => {
    const offset = (28 * 130) - 260 + 65;
    track.style.transition = 'transform 2.6s cubic-bezier(0.12, 0.85, 0.25, 1)';
    track.style.transform = 'translateX(-' + offset + 'px)';
  });
  setTimeout(() => {
    overlay.style.display = 'none';
    equipRoundWeapon(chosenKey); resetPositions(); canPlay = true;
    if (document.body.requestPointerLock) document.body.requestPointerLock();
  }, 2900);
}

function equipRoundWeapon(key) {
  currentWeaponKey = key; activeSlot = 1; ammo = WEAPONS[key].ammo; isReloading = false;
  renderPlayerWeapon();
  updateHUD();
}

let scene, camera, renderer, weaponGroup, enemyMesh;
let playerPos, playerVel, enemyTargetPos;
let yaw = 0, pitch = 0, hp = 100, botHp = 100, botShootTimer = 0, isGrounded = false;
let enemyTargetYaw = 0, enemyCrouch = false;
const colliders = [], tracers = [];
let clock;

function init3D() {
  playerPos = new THREE.Vector3(0, 1.7, 14);
  playerVel = new THREE.Vector3();
  enemyTargetPos = new THREE.Vector3(0, 0, -14);
  clock = new THREE.Clock();

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x1b2432);
  scene.fog = new THREE.Fog(0x1b2432, 18, 75);

  camera = new THREE.PerspectiveCamera(75, innerWidth / innerHeight, 0.05, 100);
  camera.up.set(0, 1, 0);
  camera.rotation.order = 'YXZ';

  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(innerWidth, innerHeight);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.style.position = 'fixed';
  renderer.domElement.style.inset = '0';
  renderer.domElement.style.zIndex = '1';
  document.body.appendChild(renderer.domElement);

  scene.add(new THREE.HemisphereLight(0xa5c8ff, 0x2d333b, 0.85));
  const sun = new THREE.DirectionalLight(0xfff4e0, 1.2);
  sun.position.set(16, 28, 14);
  sun.castShadow = true;
  scene.add(sun);

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(44, 44), new THREE.MeshStandardMaterial({ color: 0x333b48, roughness: 0.85 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
  scene.add(floor);
  scene.add(new THREE.GridHelper(44, 22, 0x58a6ff, 0x2a313c));

  buildArena();
  weaponGroup = new THREE.Group();
  camera.add(weaponGroup);
  scene.add(camera);
  renderPlayerWeapon();

  enemyMesh = window.createHumanModel(0xd9383a);
  scene.add(enemyMesh);

  setupControls();
  animate();
}

function addBox(x, y, z, w, h, d, color = 0x545d68) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color, roughness: 0.65, metalness: 0.25 }));
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
  scene.add(m); colliders.push(new THREE.Box3().setFromObject(m));
}

function buildArena() {
  addBox(0, 3, -22, 44, 6, 1, 0x373e47); addBox(0, 3, 22, 44, 6, 1, 0x373e47);
  addBox(-22, 3, 0, 1, 6, 44, 0x373e47); addBox(22, 3, 0, 1, 6, 44, 0x373e47);
  addBox(-5, 1.15, 0, 3.2, 2.3, 1.6, 0x9e6b3b); addBox(5, 1.15, 0, 3.2, 2.3, 1.6, 0x9e6b3b);
  addBox(0, 0.7, -6, 4.0, 1.4, 1.2, 0x636e7b); addBox(0, 0.7, 6, 4.0, 1.4, 1.2, 0x636e7b);
  addBox(-11, 1.5, -8, 2.6, 3.0, 2.6, 0x768390); addBox(11, 1.5, 8, 2.6, 3.0, 2.6, 0x768390);
}

function renderPlayerWeapon() {
  if (!weaponGroup) return;
  while (weaponGroup.children.length) weaponGroup.remove(weaponGroup.children[0]);
  const met = new THREE.MeshStandardMaterial({ color: 0x1f242c, metalness: 0.85, roughness: 0.25 });
  const slv = new THREE.MeshStandardMaterial({ color: 0xd8dee9, metalness: 0.9, roughness: 0.18 });
  const wod = new THREE.MeshStandardMaterial({ color: 0x854d27, roughness: 0.6 });
  const rub = new THREE.MeshStandardMaterial({ color: 0x12161c, roughness: 0.9 });
  const glv = new THREE.MeshStandardMaterial({ color: 0x1c2128, roughness: 0.75 });
  const slvArm = new THREE.MeshStandardMaterial({ color: 0x2b313a, roughness: 0.85 });

  const rHand = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.085, 0.1), glv);
  const rArm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.085, 0.28), slvArm);
  rArm.position.set(0.03, -0.04, 0.16); rArm.rotation.set(-0.25, -0.15, 0);

  if (activeSlot === 3) {
    const hnd = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.024, 0.16, 14), rub); hnd.rotation.x = Math.PI / 2;
    const grd = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.092, 0.022), slv); grd.position.z = -0.085;
    const bld = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.038, 0.26), slv); bld.position.set(0, 0.008, -0.22);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.019, 0.055, 4), slv); tip.rotation.x = -Math.PI / 2; tip.scale.x = 0.25; tip.position.set(0, 0.008, -0.375);
    rHand.position.set(0.005, -0.01, 0.01);
    weaponGroup.add(hnd, grd, bld, tip, rHand, rArm);
    weaponGroup.position.set(0.26, -0.22, -0.42);
    return;
  }

  if (currentWeaponKey === 'deagle') {
    const frm = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.028, 0.29), slv); frm.position.set(0, -0.012, 0);
    const sld = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.046, 0.29), slv); sld.position.set(0, 0.018, 0);
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.014, 0.28), met); rib.position.set(0, 0.044, -0.005);
    const grp = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.145, 0.064), rub); grp.position.set(0, -0.08, 0.082); grp.rotation.x = 0.27;
    rHand.position.set(0.005, -0.085, 0.085);
    const lHand = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.08, 0.09), glv); lHand.position.set(-0.025, -0.095, 0.065);
    weaponGroup.add(frm, sld, rib, grp, rHand, rArm, lHand);
  } else if (currentWeaponKey === 'ak47') {
    const rec = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.072, 0.36), met);
    const brl = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.36, 12), met); brl.rotation.x = Math.PI / 2; brl.position.set(0, 0.015, -0.33);
    const hnd = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.06, 0.2), wod); hnd.position.set(0, 0.01, -0.25);
    const stk = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.09, 0.25), wod); stk.position.set(0, -0.02, 0.29);
    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.19, 0.072), met); mag.position.set(0, -0.11, -0.04); mag.rotation.x = -0.26;
    rHand.position.set(0.005, -0.075, 0.095);
    const lHand = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.075, 0.1), glv); lHand.position.set(-0.015, -0.035, -0.22);
    weaponGroup.add(rec, brl, hnd, stk, mag, rHand, rArm, lHand);
  } else {
    const awpM = new THREE.MeshStandardMaterial({ color: 0x2d4a22, roughness: 0.58 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.082, 0.58), awpM);
    const brl = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.017, 0.5, 14), met); brl.rotation.x = Math.PI / 2; brl.position.set(0, 0.022, -0.48);
    const scp = new THREE.Mesh(new THREE.CylinderGeometry(0.029, 0.022, 0.32, 16), met); scp.rotation.x = Math.PI / 2; scp.position.set(0, 0.08, -0.05);
    rHand.position.set(0.005, -0.075, 0.095);
    const lHand = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.075, 0.1), glv); lHand.position.set(-0.015, -0.035, -0.22);
    weaponGroup.add(body, brl, scp, rHand, rArm, lHand);
  }
  weaponGroup.position.set(0.25, -0.22, -0.45);
}

const keys = {}; let mouseDownLeft = false;
function setupControls() {
  addEventListener('keydown', e => {
    keys[e.code] = true; if (!canPlay) return;
    if (e.code === 'Digit1') { activeSlot = 1; isZoomed = false; updateZoomVisual(); renderPlayerWeapon(); updateHUD(); }
    if (e.code === 'Digit3') { activeSlot = 3; isZoomed = false; updateZoomVisual(); renderPlayerWeapon(); updateHUD(); }
    if (e.code === 'KeyF') { isInspecting = true; inspectTimer = 1.6; }
    if (e.code === 'KeyR' && activeSlot === 1 && !isReloading && ammo < WEAPONS[currentWeaponKey].ammo) {
      isReloading = true; updateHUD();
      setTimeout(() => { ammo = WEAPONS[currentWeaponKey].ammo; isReloading = false; updateHUD(); }, WEAPONS[currentWeaponKey].reload * 1000);
    }
  });
  addEventListener('keyup', e => { keys[e.code] = false; });

  document.addEventListener('mousemove', e => {
    if (document.pointerLockElement !== document.body) return;
    const sens = isZoomed ? 0.0008 : 0.0022;
    yaw -= Math.max(-120, Math.min(120, e.movementX)) * sens;
    pitch -= Math.max(-120, Math.min(120, e.movementY)) * sens;
    const lim = Math.PI / 2 - 0.12;
    pitch = Math.max(-lim, Math.min(lim, pitch));
  });

  document.addEventListener('mousedown', e => {
    if (!canPlay) return;
    if (document.pointerLockElement !== document.body) { document.body.requestPointerLock(); return; }
    if (e.button === 0) { mouseDownLeft = true; tryShoot(); }
    else if (e.button === 2) {
      if (activeSlot === 1 && currentWeaponKey === 'awp') { isZoomed = !isZoomed; updateZoomVisual(); }
      else if (activeSlot === 3) tryKnifeAttack(55);
    }
  });
  document.addEventListener('mouseup', e => { if (e.button === 0) mouseDownLeft = false; });
  document.addEventListener('contextmenu', e => e.preventDefault());
}

function updateZoomVisual() {
  if (!camera) return;
  camera.fov = isZoomed ? 22 : 75; camera.updateProjectionMatrix();
  document.getElementById('sniper-scope').style.display = isZoomed ? 'block' : 'none';
  if (weaponGroup) weaponGroup.visible = !isZoomed;
}

function showHitmarker() {
  const hm = document.getElementById('hitmarker'); hm.style.opacity = '1';
  setTimeout(() => { hm.style.opacity = '0'; }, 140);
}

function tryShoot() {
  if (activeSlot === 3) return tryKnifeAttack(35);
  if (isReloading || ammo <= 0) return;
  const w = WEAPONS[currentWeaponKey], now = performance.now() / 1000;
  if (now - lastShotTime < w.rate) return;
  lastShotTime = now; ammo--; isInspecting = false; weaponGroup.position.z += 0.065; updateHUD();

  const ray = new THREE.Raycaster();
  ray.setFromCamera(new THREE.Vector2(0, 0), camera);
  const endPoint = ray.ray.origin.clone().add(ray.ray.direction.clone().multiplyScalar(50));
  const hits = ray.intersectObjects(enemyMesh.children, true);

  let hitDamage = 0;
  if (hits.length > 0) {
    let blocked = false;
    const distToEnemy = hits[0].distance;
    for (const box of colliders) {
      const pt = new THREE.Vector3();
      if (ray.ray.intersectBox(box, pt) && ray.ray.origin.distanceTo(pt) < distToEnemy) { blocked = true; break; }
    }
    if (!blocked) { hitDamage = (hits[0].object.name === 'head') ? w.dmg * 2 : w.dmg; showHitmarker(); }
  }

  spawnTracer(camera.position.clone().add(new THREE.Vector3(0, -0.1, 0)), endPoint);
  if (vsBot && hitDamage > 0) {
    botHp = Math.max(0, botHp - hitDamage);
    if (botHp === 0) { myScore++; updateScoreUI(); setTimeout(startNewRound, 1200); }
  } else {
    sendNet({ type: 'shoot', from: camera.position.toArray(), to: endPoint.toArray(), damage: hitDamage });
  }
}

function tryKnifeAttack(dmg) {
  const now = performance.now() / 1000; if (now - lastShotTime < 0.45) return;
  lastShotTime = now; weaponGroup.position.z -= 0.16;
  if (playerPos.distanceTo(enemyTargetPos) < 2.6) {
    showHitmarker();
    if (vsBot) {
      botHp = Math.max(0, botHp - dmg);
      if (botHp === 0) { myScore++; updateScoreUI(); setTimeout(startNewRound, 1200); }
    } else {
      sendNet({ type: 'shoot', from: camera.position.toArray(), to: enemyTargetPos.toArray(), damage: dmg });
    }
  }
}

function spawnTracer(start, end) {
  const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([start, end]), new THREE.LineBasicMaterial({ color: 0xffd700 }));
  scene.add(line); tracers.push({ mesh: line, life: 0.12 });
}

function handleNetworkData(data) {
  if (data.type === 'round_start') runWheelAnimation(data.weapon);
  else if (data.type === 'state') { enemyTargetPos.set(data.x, data.y, data.z); enemyTargetYaw = data.yaw; enemyCrouch = data.crouch; }
  else if (data.type === 'shoot') {
    spawnTracer(new THREE.Vector3(...data.from), new THREE.Vector3(...data.to));
    if (data.damage > 0 && hp > 0) {
      hp = Math.max(0, hp - data.damage); updateHUD();
      if (hp === 0) { enemyScore++; updateScoreUI(); sendNet({ type: 'i_died' }); if (isHost) setTimeout(startNewRound, 1500); }
    }
  } else if (data.type === 'i_died') {
    myScore++; updateScoreUI(); if (isHost) setTimeout(startNewRound, 1500);
  }
}

function resetPositions() {
  hp = 100; botHp = 100;
  playerPos.set(0, 1.7, isHost ? 14 : -14); yaw = isHost ? 0 : Math.PI; pitch = 0; playerVel.set(0, 0, 0);
  enemyTargetPos.set(0, 0, isHost ? -14 : 14);
  updateHUD();
}

function updateHUD() {
  document.getElementById('hp-val').innerText = hp;
  document.getElementById('weapon-name').innerText = activeSlot === 3 ? 'M9 Bayonet' : WEAPONS[currentWeaponKey].name;
  document.getElementById('ammo-val').innerText = activeSlot === 3 ? '∞' : (isReloading ? 'Перезарядка...' : ammo + '/' + WEAPONS[currentWeaponKey].ammo);
}
function updateScoreUI() { document.getElementById('score-me').innerText = myScore; document.getElementById('score-enemy').innerText = enemyScore; }

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);

  if (canPlay) {
    if (mouseDownLeft && activeSlot === 1 && WEAPONS[currentWeaponKey].auto) tryShoot();
    const crouching = keys['ControlLeft'] || keys['KeyC'];
    const targetEyeY = crouching ? 1.05 : 1.7;

    camera.up.set(0, 1, 0);
    camera.rotation.order = 'YXZ';
    camera.rotation.y = yaw;
    camera.rotation.x = pitch;
    camera.rotation.z = 0;

    const forward = new THREE.Vector3();
    camera.getWorldDirection(forward);
    forward.y = 0;
    if (forward.lengthSq() > 0.0001) forward.normalize();
    else forward.set(0, 0, -1);

    const right = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0)).normalize();
    const wishDir = new THREE.Vector3();
    if (keys['KeyW']) wishDir.add(forward);
    if (keys['KeyS']) wishDir.sub(forward);
    if (keys['KeyD']) wishDir.add(right);
    if (keys['KeyA']) wishDir.sub(right);
    if (wishDir.lengthSq() > 0) wishDir.normalize();

    const baseSpeed = activeSlot === 3 ? 9.5 : (crouching ? 4.0 : 7.5);
    if (isGrounded) {
      playerVel.x = wishDir.x * baseSpeed; playerVel.z = wishDir.z * baseSpeed;
      if (keys['Space']) { playerVel.y = 7.6; isGrounded = false; playerVel.x *= 1.12; playerVel.z *= 1.12; }
    } else {
      playerVel.x += wishDir.x * 14 * dt; playerVel.z += wishDir.z * 14 * dt;
      const hs = Math.hypot(playerVel.x, playerVel.z);
      if (hs > 15) { playerVel.x = (playerVel.x / hs) * 15; playerVel.z = (playerVel.z / hs) * 15; }
    }

    playerVel.y -= 20 * dt;
    playerPos.addScaledVector(playerVel, dt);
    if (playerPos.y <= targetEyeY) { playerPos.y = targetEyeY; playerVel.y = 0; isGrounded = true; }
    playerPos.x = Math.max(-20.8, Math.min(20.8, playerPos.x));
    playerPos.z = Math.max(-20.8, Math.min(20.8, playerPos.z));

    for (const box of colliders) {
      const pBox = new THREE.Box3().setFromCenterAndSize(new THREE.Vector3(playerPos.x, playerPos.y - targetEyeY / 2, playerPos.z), new THREE.Vector3(0.7, targetEyeY, 0.7));
      if (pBox.intersectsBox(box)) {
        const c = box.getCenter(new THREE.Vector3());
        const dx = playerPos.x - c.x, dz = playerPos.z - c.z;
        if (Math.abs(dx) > Math.abs(dz)) playerPos.x += Math.sign(dx) * 0.15;
        else playerPos.z += Math.sign(dz) * 0.15;
      }
    }

    camera.position.copy(playerPos);
    document.getElementById('speed-meter').innerText = 'Скорость: ' + Math.round(Math.hypot(playerVel.x, playerVel.z) * 35) + ' u/s';

    weaponGroup.position.z += (-0.45 - weaponGroup.position.z) * 12 * dt;
    if (isReloading) {
      weaponGroup.rotation.x = Math.sin(performance.now() * 0.008) * 0.4 - 0.3;
    } else if (isInspecting) {
      inspectTimer -= dt;
      weaponGroup.rotation.y = Math.sin(inspectTimer * 4) * 0.85;
      weaponGroup.rotation.z = Math.sin(inspectTimer * 4) * 0.35;
      if (inspectTimer <= 0) { isInspecting = false; weaponGroup.rotation.set(0, 0, 0); }
    } else {
      weaponGroup.rotation.x += (0 - weaponGroup.rotation.x) * 10 * dt;
    }

    if (vsBot && botHp > 0) {
      const toPlayer = new THREE.Vector3(playerPos.x - enemyTargetPos.x, 0, playerPos.z - enemyTargetPos.z);
      enemyTargetYaw = Math.atan2(-toPlayer.x, -toPlayer.z);
      enemyTargetPos.x = Math.sin(performance.now() * 0.0018) * 4.5;
      botShootTimer -= dt;
      if (botShootTimer <= 0) {
        botShootTimer = 1.4;
        const bHead = enemyTargetPos.clone().add(new THREE.Vector3(0, 1.5, 0));
        spawnTracer(bHead, playerPos.clone());
        if (Math.random() < 0.3) {
          hp = Math.max(0, hp - 20); updateHUD();
          if (hp === 0) { enemyScore++; updateScoreUI(); startNewRound(); }
        }
      }
    } else {
      sendNet({ type: 'state', x: playerPos.x, y: playerPos.y - targetEyeY, z: playerPos.z, yaw: yaw, crouch: crouching });
    }
  }

  enemyMesh.position.lerp(enemyTargetPos, 0.25);
  enemyMesh.rotation.y = enemyTargetYaw + Math.PI;
  enemyMesh.scale.y = enemyCrouch ? 0.65 : 1.0;

  for (let i = tracers.length - 1; i >= 0; i--) {
    tracers[i].life -= dt;
    if (tracers[i].life <= 0) { scene.remove(tracers[i].mesh); tracers.splice(i, 1); }
  }

  renderer.render(scene, camera);
}

addEventListener('resize', () => {
  if (!camera || !renderer) return;
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});
