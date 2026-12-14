(function() {
  window.selectedMap = localStorage.getItem('cs_map') || 'lego';
  let mapBuilt = false;
  const ramps = [];

  function addBoxBlock(x, y, z, w, h, d, color, isLego) {
    const mat = new THREE.MeshStandardMaterial({
      color,
      roughness: isLego ? 0.28 : 0.78,
      metalness: isLego ? 0.05 : 0.02
    });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);

    if (typeof colliders !== 'undefined') {
      colliders.push(new THREE.Box3().setFromObject(mesh));
    }
    ramps.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, topY: y + h / 2 });

    if (isLego) {
      const studGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.14, 10);
      const cols = Math.max(1, Math.floor(w / 1.2));
      const rows = Math.max(1, Math.floor(d / 1.2));
      for (let ix = 0; ix < cols; ix++) {
        for (let iz = 0; iz < rows; iz++) {
          const sx = x - w / 2 + (w / cols) * (ix + 0.5);
          const sz = z - d / 2 + (d / rows) * (iz + 0.5);
          const stud = new THREE.Mesh(studGeo, mat);
          stud.position.set(sx, y + h / 2 + 0.07, sz);
          scene.add(stud);
        }
      }
    }
  }

  function clearOldProps() {
    const toRemove = [];
    scene.traverse(obj => {
      if (obj.isMesh && obj.geometry && obj.geometry.type === 'BoxGeometry') {
        const p = obj.geometry.parameters;
        if (p && p.width < 20) toRemove.push(obj);
      }
    });
    toRemove.forEach(o => scene.remove(o));
    if (typeof colliders !== 'undefined') colliders.length = 0;
    ramps.length = 0;
  }

  function buildLegoMap() {
    scene.background = new THREE.Color(0x60a5fa);
    scene.fog = new THREE.Fog(0x93c5fd, 28, 85);
    clearOldProps();

    addBoxBlock(0, 3, -22, 44, 6, 1.2, 0x2563eb, true);
    addBoxBlock(0, 3, 22, 44, 6, 1.2, 0xdc2626, true);
    addBoxBlock(-22, 3, 0, 1.2, 6, 44, 0xfacc15, true);
    addBoxBlock(22, 3, 0, 1.2, 6, 44, 0x16a34a, true);

    addBoxBlock(0, 1.1, 0, 4.4, 2.2, 3.6, 0xfacc15, true);
    addBoxBlock(0, 2.8, 0, 2.2, 1.2, 2.2, 0xdc2626, true);

    addBoxBlock(-3.0, 0.55, 0, 1.6, 1.1, 2.4, 0x2563eb, true);
    addBoxBlock(3.0, 0.55, 0, 1.6, 1.1, 2.4, 0x2563eb, true);

    addBoxBlock(-11, 1.2, -5, 3.6, 2.4, 3.6, 0xdc2626, true);
    addBoxBlock(-11, 0.6, -2.4, 2.4, 1.2, 1.6, 0x16a34a, true);
    addBoxBlock(11, 1.2, 5, 3.6, 2.4, 3.6, 0x2563eb, true);
    addBoxBlock(11, 0.6, 2.4, 2.4, 1.2, 1.6, 0xfacc15, true);

    addBoxBlock(-4.5, 0.75, 10, 3.2, 1.5, 1.2, 0x16a34a, true);
    addBoxBlock(4.5, 0.75, 10, 3.2, 1.5, 1.2, 0xfacc15, true);
    addBoxBlock(-4.5, 0.75, -10, 3.2, 1.5, 1.2, 0xfacc15, true);
    addBoxBlock(4.5, 0.75, -10, 3.2, 1.5, 1.2, 0x16a34a, true);
  }

  function buildMirageMap() {
    scene.background = new THREE.Color(0xfde68a);
    scene.fog = new THREE.Fog(0xfcd34d, 30, 88);
    clearOldProps();

    const sandWall = 0xd6b88d;
    const crateWood = 0x854d0e;
    const redTrim = 0x991b1b;

    // Внешние стены из песчаника
    addBoxBlock(0, 3, -22, 44, 6, 1.2, sandWall, false);
    addBoxBlock(0, 3, 22, 44, 6, 1.2, sandWall, false);
    addBoxBlock(-22, 3, 0, 1.2, 6, 44, sandWall, false);
    addBoxBlock(22, 3, 0, 1.2, 6, 44, sandWall, false);

    // Центральный подиум Mirage / Redline с красной окантовкой
    addBoxBlock(0, 1.0, 0, 5.2, 2.0, 3.4, sandWall, false);
    addBoxBlock(0, 2.08, 0, 5.4, 0.16, 3.6, redTrim, false);
    addBoxBlock(0, 2.8, 0, 1.8, 1.3, 1.8, crateWood, false);

    // Ступеньки на центр
    addBoxBlock(-3.4, 0.5, 0, 1.6, 1.0, 2.4, crateWood, false);
    addBoxBlock(3.4, 0.5, 0, 1.6, 1.0, 2.4, crateWood, false);

    // Боковые ящики-укрытия (A-плент / B-плент стиль)
    addBoxBlock(-11, 1.1, -5, 3.4, 2.2, 3.4, crateWood, false);
    addBoxBlock(-11, 0.55, -2.5, 2.2, 1.1, 1.6, sandWall, false);
    addBoxBlock(11, 1.1, 5, 3.4, 2.2, 3.4, crateWood, false);
    addBoxBlock(11, 0.55, 2.5, 2.2, 1.1, 1.6, sandWall, false);

    // Передние бетонно-песчаные укрытия у респаунов
    addBoxBlock(-4.8, 0.75, 10, 3.4, 1.5, 1.1, sandWall, false);
    addBoxBlock(4.8, 0.75, 10, 3.4, 1.5, 1.1, sandWall, false);
    addBoxBlock(-4.8, 0.75, -10, 3.4, 1.5, 1.1, sandWall, false);
    addBoxBlock(4.8, 0.75, -10, 3.4, 1.5, 1.1, sandWall, false);
  }

  function injectMapSelector() {
    const skinSel = document.getElementById('skin-select');
    if (skinSel && !document.getElementById('map-select')) {
      const mSel = document.createElement('select');
      mSel.id = 'map-select';
      mSel.style.cssText = 'color:#38bdf8;border-color:#38bdf8;';
      mSel.innerHTML = `
        <option value="lego">Карта: AWP LEGO (CS2)</option>
        <option value="mirage">Карта: Aim Redline / Mirage</option>
      `;
      mSel.value = window.selectedMap;
      mSel.onchange = () => {
        window.selectedMap = mSel.value;
        localStorage.setItem('cs_map', mSel.value);
      };
      skinSel.insertAdjacentElement('beforebegin', mSel);
    }
  }

  setInterval(() => {
    injectMapSelector();

    if (typeof scene !== 'undefined' && scene && !mapBuilt) {
      mapBuilt = true;
      if (window.selectedMap === 'mirage') buildMirageMap();
      else buildLegoMap();
    }

    // Автоперезарядка при 0 патронов
    if (typeof ammo !== 'undefined' && typeof activeSlot !== 'undefined' && activeSlot === 1) {
      if (ammo <= 0 && typeof isReloading !== 'undefined' && !isReloading) {
        window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyR', key: 'r', bubbles: true }));
      }
    }

    // Поддержка высоты платформ
    if (typeof playerPos !== 'undefined' && playerPos && typeof keys !== 'undefined') {
      const crouching = keys['ControlLeft'] || keys['KeyC'] || keys['ShiftLeft'];
      const eyeH = crouching ? 1.05 : 1.7;
      let floorY = 0;

      for (const b of ramps) {
        if (playerPos.x >= b.minX - 0.3 && playerPos.x <= b.maxX + 0.3 &&
            playerPos.z >= b.minZ - 0.3 && playerPos.z <= b.maxZ + 0.3) {
          if (playerPos.y - eyeH >= b.topY - 0.45 && b.topY > floorY) {
            floorY = b.topY;
          }
        }
      }

      if (floorY > 0 && playerPos.y <= floorY + eyeH + 0.08 && typeof playerVel !== 'undefined' && playerVel.y <= 0) {
        playerPos.y = floorY + eyeH;
        playerVel.y = 0;
        if (typeof isGrounded !== 'undefined') isGrounded = true;
      }
    }
  }, 20);
})();
