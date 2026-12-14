(function() {
  window.selectedKnife = localStorage.getItem('cs_knife') || 'm9';

  const KNIFE_NAMES = {
    m9: 'M9 Bayonet',
    karambit: 'Karambit',
    butterfly: 'Butterfly Knife'
  };

  function buildCustomKnife(wg) {
    while (wg.children.length) wg.remove(wg.children[0]);
    wg.visible = true;

    const met = new THREE.MeshStandardMaterial({ color: 0x1e232a, metalness: 0.88, roughness: 0.22 });
    const slv = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.94, roughness: 0.14 });
    const rub = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.85 });
    const glv = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.7 });
    const knk = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.75, roughness: 0.25 });
    const arm = new THREE.MeshStandardMaterial({ color: 0x27272a, roughness: 0.85 });

    const rHand = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.088, 0.105), glv);
    rHand.position.set(0.005, -0.01, 0.01);
    const rKnuckle = new THREE.Mesh(new THREE.BoxGeometry(0.076, 0.022, 0.032), knk);
    rKnuckle.position.set(0.005, 0.032, -0.01);
    const rArm = new THREE.Mesh(new THREE.BoxGeometry(0.084, 0.088, 0.3), arm);
    rArm.position.set(0.035, -0.045, 0.17);
    rArm.rotation.set(-0.25, -0.15, 0);

    if (window.selectedKnife === 'karambit') {
      // Керамбит: кольцо, изогнутая рукоять и серповидный клинок
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.006, 10, 20), met);
      ring.rotation.y = Math.PI / 2;
      ring.position.set(0, 0.01, 0.085);

      const hnd = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.034, 0.13), rub);
      hnd.rotation.x = 0.22;
      hnd.position.set(0, 0.005, 0.01);

      const bld1 = new THREE.Mesh(new THREE.BoxGeometry(0.007, 0.032, 0.12), slv);
      bld1.rotation.x = -0.35;
      bld1.position.set(0, -0.018, -0.1);

      const bld2 = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.12, 4), slv);
      bld2.rotation.x = -Math.PI / 2 - 0.75;
      bld2.scale.x = 0.25;
      bld2.position.set(0, -0.065, -0.185);

      wg.add(ring, hnd, bld1, bld2, rHand, rKnuckle, rArm);
    } else if (window.selectedKnife === 'butterfly') {
      // Нож-бабочка: две параллельные рукояти, шарниры и узкий клинок
      const h1 = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.018, 0.16), met);
      h1.position.set(-0.012, 0.012, 0.01);
      const h2 = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.018, 0.16), met);
      h2.position.set(0.012, -0.012, 0.01);

      const pin1 = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.04, 10), slv);
      pin1.rotation.z = Math.PI / 2;
      pin1.position.set(0, 0, -0.072);

      const bld = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.026, 0.23), slv);
      bld.position.set(0, 0.004, -0.195);

      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.055, 4), slv);
      tip.rotation.x = -Math.PI / 2;
      tip.scale.x = 0.25;
      tip.position.set(0, 0.004, -0.335);

      wg.add(h1, h2, pin1, bld, tip, rHand, rKnuckle, rArm);
    } else {
      // Классический M9 Bayonet
      const hnd = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.025, 0.16, 16), rub);
      hnd.rotation.x = Math.PI / 2;
      const pom = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.022, 16), slv);
      pom.rotation.x = Math.PI / 2; pom.position.z = 0.088;
      const grd = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.096, 0.022), slv);
      grd.position.z = -0.085;
      const bld = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.04, 0.27), slv);
      bld.position.set(0, 0.008, -0.225);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.058, 4), slv);
      tip.rotation.x = -Math.PI / 2; tip.scale.x = 0.25; tip.position.set(0, 0.008, -0.385);

      wg.add(hnd, pom, grd, bld, tip, rHand, rKnuckle, rArm);
    }

    wg.position.set(0.26, -0.22, -0.42);
    if (typeof window.applySkinToWeapon === 'function') window.applySkinToWeapon();
  }

  // Перехватываем отрисовку оружия для слота 3 (нож)
  const prevDraw = window.drawFirstPersonWeapon;
  window.drawFirstPersonWeapon = function(wg, slot, key) {
    if (slot === 3) {
      buildCustomKnife(wg);
      return;
    }
    if (typeof prevDraw === 'function') prevDraw(wg, slot, key);
  };

  function injectSelectors() {
    // 1. В главное меню (сразу под выбором скина)
    const skinSel = document.getElementById('skin-select');
    if (skinSel && !document.getElementById('knife-select')) {
      const kSel = document.createElement('select');
      kSel.id = 'knife-select';
      kSel.style.cssText = 'color:#38bdf8;border-color:#38bdf8;';
      kSel.innerHTML = `
        <option value="m9">Нож: M9 Bayonet</option>
        <option value="karambit">Нож: Karambit (Керамбит)</option>
        <option value="butterfly">Нож: Butterfly Knife (Бабочка)</option>
      `;
      kSel.value = window.selectedKnife;
      kSel.onchange = () => setKnife(kSel.value);
      skinSel.insertAdjacentElement('afterend', kSel);
    }

    // 2. В меню настроек в бою (Tab / M)
    const liveSkin = document.getElementById('sel-live-skin');
    if (liveSkin && !document.getElementById('sel-live-knife')) {
      const lbl = document.createElement('div');
      lbl.style.cssText = 'font-size:13px;margin-bottom:4px;';
      lbl.innerText = 'Выбрать нож:';
      const lKnife = document.createElement('select');
      lKnife.id = 'sel-live-knife';
      lKnife.style.cssText = 'width:100%;padding:8px;border-radius:6px;background:#0d1117;color:#38bdf8;border:1px solid #38bdf8;margin-bottom:14px;';
      lKnife.innerHTML = `
        <option value="m9">M9 Bayonet</option>
        <option value="karambit">Karambit (Керамбит)</option>
        <option value="butterfly">Butterfly Knife (Бабочка)</option>
      `;
      lKnife.value = window.selectedKnife;
      lKnife.onchange = () => setKnife(lKnife.value);
      liveSkin.insertAdjacentElement('afterend', lbl);
      lbl.insertAdjacentElement('afterend', lKnife);
    }
  }

  function setKnife(val) {
    window.selectedKnife = val;
    localStorage.setItem('cs_knife', val);
    const s1 = document.getElementById('knife-select');
    const s2 = document.getElementById('sel-live-knife');
    if (s1) s1.value = val;
    if (s2) s2.value = val;
    if (typeof activeSlot !== 'undefined' && activeSlot === 3 && typeof weaponGroup !== 'undefined') {
      buildCustomKnife(weaponGroup);
    }
  }

  // Обновляем название ножа в правом нижнем углу HUD
  setInterval(() => {
    injectSelectors();
    if (typeof activeSlot !== 'undefined' && activeSlot === 3) {
      const wNameEl = document.getElementById('weapon-name');
      if (wNameEl && wNameEl.innerText !== KNIFE_NAMES[window.selectedKnife]) {
        wNameEl.innerText = KNIFE_NAMES[window.selectedKnife] || 'M9 Bayonet';
      }
    }
  }, 150);
})();
