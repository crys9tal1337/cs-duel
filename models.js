function createHumanModel(shirtColor) {
  const group = new THREE.Group();
  const matUniform = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.65 });
  const matKevlar = new THREE.MeshStandardMaterial({ color: 0x1c2128, roughness: 0.45, metalness: 0.35 });
  const matMetal = new THREE.MeshStandardMaterial({ color: 0x30363d, roughness: 0.3, metalness: 0.8 });
  const matSkin = new THREE.MeshStandardMaterial({ color: 0xe0ac69, roughness: 0.55 });
  const matPants = new THREE.MeshStandardMaterial({ color: 0x22272e, roughness: 0.8 });
  const matVisor = new THREE.MeshStandardMaterial({ color: 0x388bfd, roughness: 0.1, metalness: 0.95 });

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.72, 0.28), matUniform);
  torso.position.y = 1.16; torso.castShadow = true; torso.name = 'body';

  const chestRig = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.54, 0.34), matKevlar);
  chestRig.position.y = 1.19; chestRig.castShadow = true; chestRig.name = 'body';

  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.08, 0.32), matKevlar);
  belt.position.y = 0.82; belt.name = 'body';

  for (let i = -1; i <= 1; i++) {
    const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.16, 0.06), matMetal);
    pouch.position.set(i * 0.14, 1.04, 0.18); pouch.name = 'body';
    group.add(pouch);
  }

  const padL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.26), matKevlar);
  padL.position.set(-0.34, 1.42, 0); padL.rotation.z = 0.25; padL.name = 'body';
  const padR = padL.clone();
  padR.position.x = 0.34; padR.rotation.z = -0.25;
  group.add(torso, chestRig, belt, padL, padR);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.28), matSkin);
  head.position.y = 1.7; head.castShadow = true; head.name = 'head';

  const mask = new THREE.Mesh(new THREE.BoxGeometry(0.29, 0.13, 0.29), matKevlar);
  mask.position.set(0, 1.63, 0.01); mask.name = 'head';

  const helmet = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.18, 0.35), matKevlar);
  helmet.position.set(0, 1.82, -0.01); helmet.castShadow = true; helmet.name = 'head';

  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 0.05), matVisor);
  visor.position.set(0, 1.73, 0.14); visor.name = 'head';

  const earL = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.04, 12), matMetal);
  earL.rotation.z = Math.PI / 2; earL.position.set(-0.18, 1.73, 0); earL.name = 'head';
  const earR = earL.clone(); earR.position.x = 0.18;
  group.add(head, mask, helmet, visor, earL, earR);

  const legL = new THREE.Group();
  legL.position.set(-0.15, 0.78, 0);
  const thighL = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.72, 0.21), matPants);
  thighL.position.y = -0.36; thighL.castShadow = true;
  const kneeL = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.12, 0.24), matKevlar);
  kneeL.position.set(0, -0.36, 0.02);
  const bootL = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.14, 0.27), matKevlar);
  bootL.position.set(0, -0.71, 0.03);
  legL.add(thighL, kneeL, bootL);

  const legR = legL.clone();
  legR.position.x = 0.15;
  group.userData.legL = legL;
  group.userData.legR = legR;
  group.add(legL, legR);

  const armL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.56, 0.15), matUniform);
  armL.position.set(-0.34, 1.22, 0.16); armL.rotation.set(-0.85, 0.35, 0);
  const armR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.56, 0.15), matUniform);
  armR.position.set(0.32, 1.2, 0.18); armR.rotation.set(-1.1, -0.2, 0);
  const enemyGun = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.1, 0.65), matMetal);
  enemyGun.position.set(0.08, 1.18, 0.36); enemyGun.rotation.y = -0.22;
  group.add(armL, armR, enemyGun);

  return group;
}

function attachFirstPersonGloves(weaponGroup, type) {
  const matGlove = new THREE.MeshStandardMaterial({ color: 0x1c2128, roughness: 0.75 });
  const matKnuckle = new THREE.MeshStandardMaterial({ color: 0x3b4252, roughness: 0.35, metalness: 0.6 });
  const matSleeve = new THREE.MeshStandardMaterial({ color: 0x2b313a, roughness: 0.85 });

  const rHand = new THREE.Group();
  const rPalm = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.085, 0.095), matGlove);
  const rKnuck = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.022, 0.03), matKnuckle);
  rKnuck.position.set(0, 0.038, -0.02);
  const rArm = new THREE.Mesh(new THREE.BoxGeometry(0.078, 0.082, 0.26), matSleeve);
  rArm.position.set(0.03, -0.04, 0.16);
  rArm.rotation.set(-0.25, -0.15, 0);
  rHand.add(rPalm, rKnuck, rArm);

  if (type === 'deagle') {
    rHand.position.set(0.005, -0.085, 0.085);
    const lHand = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.08, 0.09), matGlove);
    lHand.position.set(-0.025, -0.095, 0.065);
    weaponGroup.add(rHand, lHand);
  } else if (type === 'knife') {
    rHand.position.set(0.005, -0.01, 0.01);
    weaponGroup.add(rHand);
  } else {
    rHand.position.set(0.005, -0.075, 0.095);
    const lHand = new THREE.Group();
    const lPalm = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.072, 0.095), matGlove);
    const lArm = new THREE.Mesh(new THREE.BoxGeometry(0.078, 0.082, 0.28), matSleeve);
    lArm.position.set(-0.14, -0.08, 0.14);
    lArm.rotation.set(-0.2, 0.55, 0.2);
    lHand.add(lPalm, lArm);
    lHand.position.set(-0.015, -0.035, -0.22);
    weaponGroup.add(rHand, lHand);
  }
}

function buildDetailedWeapon(weaponGroup, activeSlot, weaponKey) {
  while (weaponGroup.children.length) weaponGroup.remove(weaponGroup.children[0]);
  weaponGroup.userData.slide = null;

  const metal = new THREE.MeshStandardMaterial({ color: 0x1f242c, metalness: 0.88, roughness: 0.24 });
  const silver = new THREE.MeshStandardMaterial({ color: 0xd8dee9, metalness: 0.94, roughness: 0.15 });
  const wood = new THREE.MeshStandardMaterial({ color: 0x854d27, roughness: 0.6 });
  const rubber = new THREE.MeshStandardMaterial({ color: 0x12161c, roughness: 0.9 });
  const glowGreen = new THREE.MeshBasicMaterial({ color: 0x00ff66 });

  if (activeSlot === 3) {
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.024, 0.16, 16), rubber);
    handle.rotation.x = Math.PI / 2;
    for (let i = -2; i <= 2; i++) {
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.023, 0.023, 0.008, 16), metal);
      ring.rotation.x = Math.PI / 2; ring.position.z = i * 0.026;
      weaponGroup.add(ring);
    }
    const pommel = new THREE.Mesh(new THREE.CylinderGeometry(0.027, 0.027, 0.022, 16), silver);
    pommel.rotation.x = Math.PI / 2; pommel.position.z = 0.088;
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.092, 0.022), silver);
    guard.position.z = -0.085;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.038, 0.26), silver);
    blade.position.set(0, 0.008, -0.22);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.019, 0.055, 4), silver);
    tip.rotation.x = -Math.PI / 2; tip.scale.x = 0.25; tip.position.set(0, 0.008, -0.375);
    const fuller = new THREE.Mesh(new THREE.BoxGeometry(0.007, 0.01, 0.17), metal);
    fuller.position.set(0, 0.008, -0.2);

    weaponGroup.add(handle, pommel, guard, blade, tip, fuller);
    attachFirstPersonGloves(weaponGroup, 'knife');
    weaponGroup.position.set(0.26, -0.22, -0.42);
    return;
  }

  if (weaponKey === 'deagle') {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.028, 0.29), silver);
    frame.position.set(0, -0.012, 0);
    const slide = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.046, 0.29), silver);
    slide.position.set(0, 0.018, 0);
    weaponGroup.userData.slide = slide;

    const barrelRib = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.014, 0.28), metal);
    barrelRib.position.set(0, 0.044, -0.005);
    const frontSight = new THREE.Mesh(new THREE.BoxGeometry(0.007, 0.016, 0.018), metal);
    frontSight.position.set(0, 0.054, -0.13);
    const sightDot = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.004, 0.004), glowGreen);
    sightDot.position.set(0, 0.056, -0.12);

    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.145, 0.064), metal);
    grip.position.set(0, -0.08, 0.082); grip.rotation.x = 0.27;
    const gripPanel = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.115, 0.052), rubber);
    gripPanel.position.set(0, -0.08, 0.082); gripPanel.rotation.x = 0.27;
    const baseplate = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.018, 0.075), silver);
    baseplate.position.set(0, -0.152, 0.102); baseplate.rotation.x = 0.27;
    const triggerGuard = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.036, 0.055), silver);
    triggerGuard.position.set(0, -0.042, 0.015);

    weaponGroup.add(frame, slide, barrelRib, frontSight, sightDot, grip, gripPanel, baseplate, triggerGuard);
    attachFirstPersonGloves(weaponGroup, 'deagle');
  } else if (weaponKey === 'ak47') {
    const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.072, 0.36), metal);
    const topCover = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.34, 12, 1, false, 0, Math.PI), metal);
    topCover.rotation.z = Math.PI / 2; topCover.rotation.y = Math.PI / 2;
    topCover.position.set(0, 0.036, 0);

    const bolt = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.022, 0.11), silver);
    bolt.position.set(0.026, 0.018, -0.02);
    weaponGroup.userData.slide = bolt;

    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.36, 14), metal);
    barrel.rotation.x = Math.PI / 2; barrel.position.set(0, 0.015, -0.33);
    const muzzle = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.045, 14), silver);
    muzzle.rotation.x = Math.PI / 2; muzzle.position.set(0, 0.015, -0.52);
    const frontPost = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.035, 0.015), metal);
    frontPost.position.set(0, 0.035, -0.48);

    const gasTube = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.22, 14), metal);
    gasTube.rotation.x = Math.PI / 2; gasTube.position.set(0, 0.036, -0.26);
    const handguard = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.06, 0.2), wood);
    handguard.position.set(0, 0.01, -0.25);
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.09, 0.25), wood);
    stock.position.set(0, -0.02, 0.29);
    const pistolGrip = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.11, 0.05), rubber);
    pistolGrip.position.set(0, -0.07, 0.09); pistolGrip.rotation.x = 0.25;
    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.19, 0.072), metal);
    mag.position.set(0, -0.11, -0.04); mag.rotation.x = -0.26;

    weaponGroup.add(receiver, topCover, bolt, barrel, muzzle, frontPost, gasTube, handguard, stock, pistolGrip, mag);
    attachFirstPersonGloves(weaponGroup, 'rifle');
  } else {
    const awpMat = new THREE.MeshStandardMaterial({ color: 0x2d4a22, roughness: 0.58 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.082, 0.58), awpMat);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.017, 0.5, 16), metal);
    barrel.rotation.x = Math.PI / 2; barrel.position.set(0, 0.022, -0.48);
    const muzzleBrake = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.034, 0.065), silver);
    muzzleBrake.position.set(0, 0.022, -0.73);

    const bolt = new THREE.Mesh(new THREE.SphereGeometry(0.016, 12, 12), silver);
    bolt.position.set(0.042, 0.02, 0.04);
    weaponGroup.userData.slide = bolt;

    const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.029, 0.022, 0.32, 18), metal);
    scope.rotation.x = Math.PI / 2; scope.position.set(0, 0.08, -0.05);
    const mount1 = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.04, 0.025), metal);
    mount1.position.set(0, 0.055, -0.11);
    const mount2 = mount1.clone(); mount2.position.z = 0.02;

    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.025, 18), new THREE.MeshBasicMaterial({ color: 0x388bfd }));
    lens.position.set(0, 0.08, 0.111);

    const bipodL = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.18, 8), metal);
    bipodL.rotation.x = Math.PI / 2; bipodL.position.set(-0.032, -0.025, -0.35);
    const bipodR = bipodL.clone(); bipodR.position.x = 0.032;

    weaponGroup.add(body, barrel, muzzleBrake, bolt, scope, mount1, mount2, lens, bipodL, bipodR);
    attachFirstPersonGloves(weaponGroup, 'rifle');
  }
  weaponGroup.position.set(0.25, -0.22, -0.45);
}
