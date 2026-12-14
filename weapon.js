window.drawFirstPersonWeapon = function(wg, slot, key) {
  if (!wg) return;
  while (wg.children.length) wg.remove(wg.children[0]);
  wg.visible = true;

  const met = new THREE.MeshStandardMaterial({ color: 0x1e232a, metalness: 0.88, roughness: 0.22 });
  const slv = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.94, roughness: 0.14 });
  const wod = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.55 });
  const rub = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.85 });
  const glv = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.7 });
  const knk = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.75, roughness: 0.25 });
  const arm = new THREE.MeshStandardMaterial({ color: 0x27272a, roughness: 0.85 });
  const grn = new THREE.MeshBasicMaterial({ color: 0x22c55e });

  const rHand = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.088, 0.105), glv);
  const rKnuckle = new THREE.Mesh(new THREE.BoxGeometry(0.076, 0.022, 0.032), knk);
  const rArm = new THREE.Mesh(new THREE.BoxGeometry(0.084, 0.088, 0.3), arm);
  rArm.position.set(0.035, -0.045, 0.17);
  rArm.rotation.set(-0.25, -0.15, 0);

  if (slot === 3) {
    const knifePivot = new THREE.Group();
    knifePivot.name = 'knifePivot';
    const kType = window.selectedKnife || localStorage.getItem('cs_knife') || 'm9';

    if (kType === 'karambit') {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.005, 12, 24), met);
      ring.rotation.y = Math.PI / 2;
      ring.position.set(0, 0.042, -0.02);

      const hnd = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.11, 0.032), rub);
      hnd.rotation.x = 0.25;
      hnd.position.set(0, -0.015, -0.005);

      const bld1 = new THREE.Mesh(new THREE.BoxGeometry(0.007, 0.075, 0.03), slv);
      bld1.rotation.x = -0.55;
      bld1.position.set(0, -0.085, -0.025);

      const bld2 = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.11, 4), slv);
      bld2.rotation.x = -Math.PI / 2 - 0.35;
      bld2.scale.x = 0.28;
      bld2.position.set(0, -0.125, -0.085);

      knifePivot.add(ring, hnd, bld1, bld2);
      knifePivot.position.set(-0.01, -0.01, -0.03);
    } else if (kType === 'butterfly') {
      const h1 = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.018, 0.15), met);
      h1.name = 'bfHandleL';
      h1.position.set(-0.011, 0.01, 0.04);

      const h2 = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.018, 0.15), met);
      h2.name = 'bfHandleR';
      h2.position.set(0.011, -0.01, 0.04);

      const bld = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.024, 0.22), slv);
      bld.position.set(0, 0.002, -0.14);

      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.013, 0.055, 4), slv);
      tip.rotation.x = -Math.PI / 2;
      tip.scale.x = 0.25;
      tip.position.set(0, 0.002, -0.275);

      knifePivot.add(h1, h2, bld, tip);
      knifePivot.position.set(0, 0, -0.02);
    } else {
      const hnd = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.024, 0.15, 16), rub);
      hnd.rotation.x = Math.PI / 2;
      hnd.position.z = 0.02;

      const pom = new THREE.Mesh(new THREE.CylinderGeometry(0.027, 0.027, 0.02, 16), slv);
      pom.rotation.x = Math.PI / 2;
      pom.position.z = 0.1;

      const grd = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.09, 0.02), slv);
      grd.position.z = -0.06;

      const bld = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.038, 0.25), slv);
      bld.position.set(0, 0.006, -0.19);

      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.019, 0.055, 4), slv);
      tip.rotation.x = -Math.PI / 2;
      tip.scale.x = 0.25;
      tip.position.set(0, 0.006, -0.34);

      knifePivot.add(hnd, pom, grd, bld, tip);
      knifePivot.position.set(0, 0, -0.02);
    }

    rHand.position.set(0.005, -0.01, 0.01);
    rKnuckle.position.set(0.005, 0.032, -0.01);
    wg.add(knifePivot, rHand, rKnuckle, rArm);
    wg.position.set(0.26, -0.22, -0.42);
    if (typeof window.applySkinToWeapon === 'function') window.applySkinToWeapon();
    return;
  }

  if (key === 'deagle') {
    const frm = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.03, 0.3), slv); frm.position.set(0, -0.012, 0);
    const sld = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.048, 0.3), slv); sld.position.set(0, 0.019, 0);
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.015, 0.29), met); rib.position.set(0, 0.046, -0.005);
    const sgt = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.018, 0.02), met); sgt.position.set(0, 0.056, -0.135);
    const dot = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.005, 0.005), grn); dot.position.set(0, 0.058, -0.125);
    const grp = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.15, 0.066), rub); grp.position.set(0, -0.082, 0.084); grp.rotation.x = 0.27;
    const bpl = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.018, 0.076), slv); bpl.position.set(0, -0.155, 0.104); bpl.rotation.x = 0.27;
    const trg = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.038, 0.056), slv); trg.position.set(0, -0.044, 0.015);

    rHand.position.set(0.005, -0.085, 0.085);
    rKnuckle.position.set(0.005, -0.042, 0.065);
    const lHand = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.082, 0.095), glv); lHand.position.set(-0.026, -0.095, 0.065);
    wg.add(frm, sld, rib, sgt, dot, grp, bpl, trg, rHand, rKnuckle, rArm, lHand);
  } else if (key === 'ak47') {
    const rec = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.074, 0.37), met);
    const cov = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.35, 12, 1, false, 0, Math.PI), met);
    cov.rotation.z = Math.PI / 2; cov.rotation.y = Math.PI / 2; cov.position.set(0, 0.037, 0);
    const brl = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.38, 14), met); brl.rotation.x = Math.PI / 2; brl.position.set(0, 0.016, -0.34);
    const muz = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.048, 14), slv); muz.rotation.x = Math.PI / 2; muz.position.set(0, 0.016, -0.53);
    const gas = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.23, 14), met); gas.rotation.x = Math.PI / 2; gas.position.set(0, 0.037, -0.27);
    const hnd = new THREE.Mesh(new THREE.BoxGeometry(0.054, 0.062, 0.21), wod); hnd.position.set(0, 0.01, -0.25);
    const stk = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.092, 0.26), wod); stk.position.set(0, -0.02, 0.29);
    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.2, 0.075), met); mag.position.set(0, -0.115, -0.04); mag.rotation.x = -0.26;
    const pst = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.036, 0.016), met); pst.position.set(0, 0.038, -0.49);

    rHand.position.set(0.005, -0.075, 0.095);
    rKnuckle.position.set(0.005, -0.032, 0.075);
    const lHand = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.076, 0.105), glv); lHand.position.set(-0.015, -0.035, -0.22);
    wg.add(rec, cov, brl, muz, gas, hnd, stk, mag, pst, rHand, rKnuckle, rArm, lHand);
  } else {
    const awpM = new THREE.MeshStandardMaterial({ color: 0x2d4a22, roughness: 0.55 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.084, 0.6), awpM);
    const brl = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.018, 0.52, 16), met); brl.rotation.x = Math.PI / 2; brl.position.set(0, 0.022, -0.49);
    const muz = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.036, 0.068), slv); muz.position.set(0, 0.022, -0.75);
    const scp = new THREE.Mesh(new THREE.CylinderGeometry(0.031, 0.024, 0.34, 18), met); scp.rotation.x = Math.PI / 2; scp.position.set(0, 0.082, -0.05);
    const lns = new THREE.Mesh(new THREE.CircleGeometry(0.027, 18), new THREE.MeshBasicMaterial({ color: 0x38bdf8 })); lns.position.set(0, 0.082, 0.121);
    const bpL = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.19, 8), met); bpL.rotation.x = Math.PI / 2; bpL.position.set(-0.034, -0.026, -0.36);
    const bpR = bpL.clone(); bpR.position.x = 0.034;

    rHand.position.set(0.005, -0.075, 0.095);
    rKnuckle.position.set(0.005, -0.032, 0.075);
    const lHand = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.076, 0.105), glv); lHand.position.set(-0.015, -0.035, -0.22);
    wg.add(body, brl, muz, scp, lns, bpL, bpR, rHand, rKnuckle, rArm, lHand);
  }
  wg.position.set(0.25, -0.22, -0.45);
  if (typeof window.applySkinToWeapon === 'function') window.applySkinToWeapon();
};

setInterval(() => {
  if (typeof weaponGroup !== 'undefined' && weaponGroup && weaponGroup.children.length === 0) {
    window.drawFirstPersonWeapon(weaponGroup, typeof activeSlot !== 'undefined' ? activeSlot : 1, typeof currentWeaponKey !== 'undefined' ? currentWeaponKey : 'deagle');
  }
}, 200);
