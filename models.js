window.createHumanModel = function(shirtColor) {
  const g = new THREE.Group();
  const uni = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.65 });
  const kev = new THREE.MeshStandardMaterial({ color: 0x1c2128, roughness: 0.45, metalness: 0.35 });
  const met = new THREE.MeshStandardMaterial({ color: 0x30363d, roughness: 0.3, metalness: 0.8 });
  const skn = new THREE.MeshStandardMaterial({ color: 0xe0ac69, roughness: 0.55 });
  const pnt = new THREE.MeshStandardMaterial({ color: 0x22272e, roughness: 0.8 });
  const vis = new THREE.MeshStandardMaterial({ color: 0x388bfd, roughness: 0.1, metalness: 0.95 });

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.72, 0.28), uni);
  torso.position.y = 1.16; torso.castShadow = true; torso.name = 'body';
  const rig = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.54, 0.34), kev);
  rig.position.y = 1.19; rig.castShadow = true; rig.name = 'body';
  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.08, 0.32), kev);
  belt.position.y = 0.82; belt.name = 'body';

  for (let i = -1; i <= 1; i++) {
    const pch = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.16, 0.06), met);
    pch.position.set(i * 0.14, 1.04, 0.18); pch.name = 'body'; g.add(pch);
  }
  const padL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.26), kev);
  padL.position.set(-0.34, 1.42, 0); padL.rotation.z = 0.25; padL.name = 'body';
  const padR = padL.clone(); padR.position.x = 0.34; padR.rotation.z = -0.25;
  g.add(torso, rig, belt, padL, padR);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.28), skn);
  head.position.y = 1.7; head.castShadow = true; head.name = 'head';
  const mask = new THREE.Mesh(new THREE.BoxGeometry(0.29, 0.13, 0.29), kev);
  mask.position.set(0, 1.63, 0.01); mask.name = 'head';
  const helm = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.18, 0.35), kev);
  helm.position.set(0, 1.82, -0.01); helm.castShadow = true; helm.name = 'head';
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 0.05), vis);
  visor.position.set(0, 1.73, 0.14); visor.name = 'head';
  const earL = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.04, 12), met);
  earL.rotation.z = Math.PI / 2; earL.position.set(-0.18, 1.73, 0); earL.name = 'head';
  const earR = earL.clone(); earR.position.x = 0.18;
  g.add(head, mask, helm, visor, earL, earR);

  const legL = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.72, 0.21), pnt);
  legL.position.set(-0.15, 0.42, 0); legL.castShadow = true;
  const kneeL = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.12, 0.24), kev);
  kneeL.position.set(-0.15, 0.42, 0.02);
  const bootL = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.14, 0.27), kev);
  bootL.position.set(-0.15, 0.07, 0.03);
  const legR = legL.clone(); legR.position.x = 0.15;
  const kneeR = kneeL.clone(); kneeR.position.x = 0.15;
  const bootR = bootL.clone(); bootR.position.x = 0.15;
  g.add(legL, kneeL, bootL, legR, kneeR, bootR);

  const armL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.56, 0.15), uni);
  armL.position.set(-0.34, 1.22, 0.16); armL.rotation.set(-0.85, 0.35, 0);
  const armR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.56, 0.15), uni);
  armR.position.set(0.32, 1.2, 0.18); armR.rotation.set(-1.1, -0.2, 0);
  const gun = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.1, 0.65), met);
  gun.position.set(0.08, 1.18, 0.36); gun.rotation.y = -0.22;
  g.add(armL, armR, gun);
  return g;
};

window.addGloves = function(wg, type) {
  const glv = new THREE.MeshStandardMaterial({ color: 0x1c2128, roughness: 0.75 });
  const knk = new THREE.MeshStandardMaterial({ color: 0x3b4252, roughness: 0.35, metalness: 0.6 });
  const slv = new THREE.MeshStandardMaterial({ color: 0x2b313a, roughness: 0.85 });

  const rH = new THREE.Group();
  const rP = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.085, 0.095), glv);
  const rK = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.022, 0.03), knk);
  rK.position.set(0, 0.038, -0.02);
  const rA = new THREE.Mesh(new THREE.BoxGeometry(0.078, 0.082, 0.26), slv);
  rA.position.set(0.03, -0.04, 0.16); rA.rotation.set(-0.25, -0.15, 0);
  rH.add(rP, rK, rA);

  if (type === 'deagle') {
    rH.position.set(0.005, -0.085, 0.085);
    const lH = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.08, 0.09), glv);
    lH.position.set(-0.025, -0.095, 0.065);
    wg.add(rH, lH);
  } else if (type === 'knife') {
    rH.position.set(0.005, -0.01, 0.01);
    wg.add(rH);
  } else {
    rH.position.set(0.005, -0.075, 0.095);
    const lH = new THREE.Group();
    const lP = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.072, 0.095), glv);
    const lA = new THREE.Mesh(new THREE.BoxGeometry(0.078, 0.082, 0.28), slv);
    lA.position.set(-0.14, -0.08, 0.14); lA.rotation.set(-0.2, 0.55, 0.2);
    lH.add(lP, lA); lH.position.set(-0.015, -0.035, -0.22);
    wg.add(rH, lH);
  }
};

window.buildWeaponModel = function(wg, slot, key) {
  while (wg.children.length) wg.remove(wg.children[0]);
  const met = new THREE.MeshStandardMaterial({ color: 0x1f242c, metalness: 0.88, roughness: 0.24 });
  const slv = new THREE.MeshStandardMaterial({ color: 0xd8dee9, metalness: 0.94, roughness: 0.15 });
  const wod = new THREE.MeshStandardMaterial({ color: 0x854d27, roughness: 0.6 });
  const rub = new THREE.MeshStandardMaterial({ color: 0x12161c, roughness: 0.9 });
  const grn = new THREE.MeshBasicMaterial({ color: 0x00ff66 });

  if (slot === 3) {
    const hnd = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.024, 0.16, 16), rub);
    hnd.rotation.x = Math.PI / 2;
    for (let i = -2; i <= 2; i++) {
      const rng = new THREE.Mesh(new THREE.CylinderGeometry(0.023, 0.023, 0.008, 16), met);
      rng.rotation.x = Math.PI / 2; rng.position.z = i * 0.026; wg.add(rng);
    }
    const pom = new THREE.Mesh(new THREE.CylinderGeometry(0.027, 0.027, 0.022, 16), slv);
    pom.rotation.x = Math.PI / 2; pom.position.z = 0.088;
    const grd = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.092, 0.022), slv);
    grd.position.z = -0.085;
    const bld = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.038, 0.26), slv);
    bld.position.set(0, 0.008, -0.22);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.019, 0.055, 4), slv);
    tip.rotation.x = -Math.PI / 2; tip.scale.x = 0.25; tip.position.set(0, 0.008, -0.375);
    const ful = new THREE.Mesh(new THREE.BoxGeometry(0.007, 0.01, 0.17), met);
    ful.position.set(0, 0.008, -0.2);
    wg.add(hnd, pom, grd, bld, tip, ful);
    window.addGloves(wg, 'knife');
    wg.position.set(0.26, -0.22, -0.42);
    return;
  }

  if (key === 'deagle') {
    const frm = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.028, 0.29), slv); frm.position.set(0, -0.012, 0);
    const sld = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.046, 0.29), slv); sld.position.set(0, 0.018, 0);
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.014, 0.28), met); rib.position.set(0, 0.044, -0.005);
    const sgt = new THREE.Mesh(new THREE.BoxGeometry(0.007, 0.016, 0.018), met); sgt.position.set(0, 0.054, -0.13);
    const dot = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.004, 0.004), grn); dot.position.set(0, 0.056, -0.12);
    const grp = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.145, 0.064), met); grp.position.set(0, -0.08, 0.082); grp.rotation.x = 0.27;
    const pnl = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.115, 0.052), rub); pnl.position.set(0, -0.08, 0.082); pnl.rotation.x = 0.27;
    const bpl = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.018, 0.075), slv); bpl.position.set(0, -0.152, 0.102); bpl.rotation.x = 0.27;
    const trg = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.036, 0.055), slv); trg.position.set(0, -0.042, 0.015);
    wg.add(frm, sld, rib, sgt, dot, grp, pnl, bpl, trg);
    window.addGloves(wg, 'deagle');
  } else if (key === 'ak47') {
    const rec = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.072, 0.36), met);
    const cov = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.34, 12, 1, false, 0, Math.PI), met);
    cov.rotation.z = Math.PI / 2; cov.rotation.y = Math.PI / 2; cov.position.set(0, 0.036, 0);
    const blt = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.022, 0.11), slv); blt.position.set(0.026, 0.018, -0.02);
    const brl = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.36, 14), met); brl.rotation.x = Math.PI / 2; brl.position.set(0, 0.015, -0.33);
    const muz = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.045, 14), slv); muz.rotation.x = Math.PI / 2; muz.position.set(0, 0.015, -0.52);
    const pst = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.035, 0.015), met); pst.position.set(0, 0.035, -0.48);
    const gas = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.22, 14), met); gas.rotation.x = Math.PI / 2; gas.position.set(0, 0.036, -0.26);
    const hnd = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.06, 0.2), wod); hnd.position.set(0, 0.01, -0.25);
    const stk = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.09, 0.25), wod); stk.position.set(0, -0.02, 0.29);
    const grp = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.11, 0.05), rub); grp.position.set(0, -0.07, 0.09); grp.rotation.x = 0.25;
    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.19, 0.072), met); mag.position.set(0, -0.11, -0.04); mag.rotation.x = -0.26;
    wg.add(rec, cov, blt, brl, muz, pst, gas, hnd, stk, grp, mag);
    window.addGloves(wg, 'rifle');
  } else {
    const awpM = new THREE.MeshStandardMaterial({ color: 0x2d4a22, roughness: 0.58 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.082, 0.58), awpM);
    const brl = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.017, 0.5, 16), met); brl.rotation.x = Math.PI / 2; brl.position.set(0, 0.022, -0.48);
    const muz = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.034, 0.065), slv); muz.position.set(0, 0.022, -0.73);
    const blt = new THREE.Mesh(new THREE.SphereGeometry(0.016, 12, 12), slv); blt.position.set(0.042, 0.02, 0.04);
    const scp = new THREE.Mesh(new THREE.CylinderGeometry(0.029, 0.022, 0.32, 18), met); scp.rotation.x = Math.PI / 2; scp.position.set(0, 0.08, -0.05);
    const m1 = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.04, 0.025), met); m1.position.set(0, 0.055, -0.11);
    const m2 = m1.clone(); m2.position.z = 0.02;
    const lns = new THREE.Mesh(new THREE.CircleGeometry(0.025, 18), new THREE.MeshBasicMaterial({ color: 0x388bfd })); lns.position.set(0, 0.08, 0.111);
    const bpL = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.18, 8), met); bpL.rotation.x = Math.PI / 2; bpL.position.set(-0.032, -0.025, -0.35);
    const bpR = bpL.clone(); bpR.position.x = 0.032;
    wg.add(body, brl, muz, blt, scp, m1, m2, lns, bpL, bpR);
    window.addGloves(wg, 'rifle');
  }
  wg.position.set(0.25, -0.22, -0.45);
};
