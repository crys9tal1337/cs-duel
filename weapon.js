window.drawFirstPersonWeapon = function(wg, slot, key) {
  if (!wg) return;
  while (wg.children.length) wg.remove(wg.children[0]);
  wg.visible = true;

  const met = new THREE.MeshStandardMaterial({ color: 0x1f242c, metalness: 0.85, roughness: 0.25 });
  const slv = new THREE.MeshStandardMaterial({ color: 0xd8dee9, metalness: 0.9, roughness: 0.18 });
  const wod = new THREE.MeshStandardMaterial({ color: 0x854d27, roughness: 0.6 });
  const rub = new THREE.MeshStandardMaterial({ color: 0x12161c, roughness: 0.9 });
  const glv = new THREE.MeshStandardMaterial({ color: 0x1c2128, roughness: 0.75 });
  const arm = new THREE.MeshStandardMaterial({ color: 0x2b313a, roughness: 0.85 });

  const rHand = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.085, 0.1), glv);
  const rArm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.085, 0.28), arm);
  rArm.position.set(0.03, -0.04, 0.16);
  rArm.rotation.set(-0.25, -0.15, 0);

  if (slot === 3) {
    const hnd = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.024, 0.16, 14), rub);
    hnd.rotation.x = Math.PI / 2;
    const grd = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.092, 0.022), slv);
    grd.position.z = -0.085;
    const bld = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.038, 0.26), slv);
    bld.position.set(0, 0.008, -0.22);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.019, 0.055, 4), slv);
    tip.rotation.x = -Math.PI / 2;
    tip.scale.x = 0.25;
    tip.position.set(0, 0.008, -0.375);
    rHand.position.set(0.005, -0.01, 0.01);
    wg.add(hnd, grd, bld, tip, rHand, rArm);
    wg.position.set(0.26, -0.22, -0.42);
    return;
  }

  if (key === 'deagle') {
    const frm = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.028, 0.29), slv);
    frm.position.set(0, -0.012, 0);
    const sld = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.046, 0.29), slv);
    sld.position.set(0, 0.018, 0);
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.014, 0.28), met);
    rib.position.set(0, 0.044, -0.005);
    const grp = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.145, 0.064), rub);
    grp.position.set(0, -0.08, 0.082);
    grp.rotation.x = 0.27;
    rHand.position.set(0.005, -0.085, 0.085);
    const lHand = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.08, 0.09), glv);
    lHand.position.set(-0.025, -0.095, 0.065);
    wg.add(frm, sld, rib, grp, rHand, rArm, lHand);
  } else if (key === 'ak47') {
    const rec = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.072, 0.36), met);
    const brl = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.36, 12), met);
    brl.rotation.x = Math.PI / 2;
    brl.position.set(0, 0.015, -0.33);
    const hnd = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.06, 0.2), wod);
    hnd.position.set(0, 0.01, -0.25);
    const stk = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.09, 0.25), wod);
    stk.position.set(0, -0.02, 0.29);
    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.19, 0.072), met);
    mag.position.set(0, -0.11, -0.04);
    mag.rotation.x = -0.26;
    rHand.position.set(0.005, -0.075, 0.095);
    const lHand = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.075, 0.1), glv);
    lHand.position.set(-0.015, -0.035, -0.22);
    wg.add(rec, brl, hnd, stk, mag, rHand, rArm, lHand);
  } else {
    const awpM = new THREE.MeshStandardMaterial({ color: 0x2d4a22, roughness: 0.58 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.082, 0.58), awpM);
    const brl = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.017, 0.5, 14), met);
    brl.rotation.x = Math.PI / 2;
    brl.position.set(0, 0.022, -0.48);
    const scp = new THREE.Mesh(new THREE.CylinderGeometry(0.029, 0.022, 0.32, 16), met);
    scp.rotation.x = Math.PI / 2;
    scp.position.set(0, 0.08, -0.05);
    rHand.position.set(0.005, -0.075, 0.095);
    const lHand = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.075, 0.1), glv);
    lHand.position.set(-0.015, -0.035, -0.22);
    wg.add(body, brl, scp, rHand, rArm, lHand);
  }
  wg.position.set(0.25, -0.22, -0.45);
};

setInterval(() => {
  if (typeof weaponGroup !== 'undefined' && weaponGroup && weaponGroup.children.length === 0) {
    window.drawFirstPersonWeapon(weaponGroup, typeof activeSlot !== 'undefined' ? activeSlot : 1, typeof currentWeaponKey !== 'undefined' ? currentWeaponKey : 'deagle');
  }
}, 200);
