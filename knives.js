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

    // Единая группа ножа (центр вращения находится в точке (0, 0, 0) — прямо в кулаке/кольце)
    const knifePivot = new THREE.Group();
    knifePivot.name = 'knifePivot';

    if (window.selectedKnife === 'karambit') {
      // Керамбит: обратный хват (кольцо сверху у пальца, серповидный коготь выходит снизу и загибается вперёд)
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.005, 12, 24), met);
      ring.rotation.y = Math.PI / 2;
      ring.position.set(0, 0.042, -0.02);

      // Рукоять проходит сквозь кулак вертикально-наклонно
      const hnd = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.11, 0.032), rub);
      hnd.rotation.x = 0.25;
      hnd.position.set(0, -0.015, -0.005);

      // Основание клинка (выходит снизу кулака и загибается вперёд)
      const bld1 = new THREE.Mesh(new THREE.BoxGeometry(0.007, 0.075, 0.03), slv);
      bld1.rotation.x = -0.55;
      bld1.position.set(0, -0.085, -0.025);

      // Остриё когтя (направлено вперёд на врага)
      const bld2 = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.11, 4), slv);
      bld2.rotation.x = -Math.PI / 2 - 0.35;
      bld2.scale.x = 0.28;
      bld2.position.set(0, -0.125, -0.085);

      knifePivot.add(ring, hnd, bld1, bld2);
      knifePivot.position.set(-0.01, -0.01, -0.03);
    } else if (window.selectedKnife === 'butterfly') {
      // Нож-бабочка: две рукояти и узкий клинок вперёд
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
      // M9 Bayonet: прямой хват вперёд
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

    // Перчатка и рукав
    const rHand = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.088, 0.105), glv);
    rHand.position.set(0.005, -0.01, 0.01);
    const rKnuckle = new THREE.Mesh(new THREE.BoxGeometry(0.076, 0.022, 0.032), knk);
    rKnuckle.position.set(0.005, 0.032, -0.01);
    const rArm = new THREE.Mesh(new THREE.BoxGeometry(0.084, 0.088, 0.3), arm);
    rArm.position.set(0.035, -0.045, 0.17);
    rArm.rotation.set(-0.25, -0.15, 0);

    wg.add(knifePivot, rHand, rKnuckle, rArm);
    wg.position.set(0.26, -0.22, -0.42);
    if (typeof window.applySkinToWeapon === 'function') window.applySkinToWeapon();
  }

  const prevDraw = window.drawFirstPersonWeapon;
  window.drawFirstPersonWeapon = function(wg, slot, key) {
    if (slot === 3) {
      buildCustomKnife(wg);
      return;
    }
    if (typeof prevDraw === 'function') prevDraw(wg, slot, key);
  };

  function injectSelectors() {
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
