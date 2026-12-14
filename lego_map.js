(function() {
  window.selectedMap = localStorage.getItem('cs_map') || 'lego';
  window.currentMapBlocks = [];
  window.currentMapWaypoints = [];
  let mapBuilt = false;

  function addBlock(x, y, z, w, h, d, color, style) {
    const mat = new THREE.MeshStandardMaterial({
      color,
      roughness: style === 'lego' ? 0.28 : (style === 'neon' ? 0.2 : 0.78),
      metalness: style === 'neon' ? 0.75 : 0.05,
      emissive: style === 'neon' ? color : 0x000000,
      emissiveIntensity: style === 'neon' ? 0.22 : 0
    });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);

    if (typeof colliders !== 'undefined') colliders.push(new THREE.Box3().setFromObject(mesh));
    window.currentMapBlocks.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, topY: y + h / 2 });

    if (style === 'lego') {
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

  function clearArena() {
    const toRemove = [];
    scene.traverse(obj => {
      if (obj.isMesh && obj.geometry && obj.geometry.type === 'BoxGeometry') {
        const p = obj.geometry.parameters;
        if (p && p.width < 20) toRemove.push(obj);
      }
    });
    toRemove.forEach(o => scene.remove(o));
    if (typeof colliders !== 'undefined') colliders.length = 0;
    window.currentMapBlocks.length = 0;
  }

  function buildLegoMap() {
    scene.background = new THREE.Color(0x60a5fa);
    scene.fog = new THREE.Fog(0x93c5fd, 28, 85);
    clearArena();

    addBlock(0, 3, -22, 44, 6, 1.2, 0x2563eb, 'lego');
    addBlock(0, 3, 22, 44, 6, 1.2, 0xdc2626, 'lego');
    addBlock(-22, 3, 0, 1.2, 6, 44, 0xfacc15, 'lego');
    addBlock(22, 3, 0, 1.2, 6, 44, 0x16a34a, 'lego');

    addBlock(0, 1.1, 0, 4.4, 2.2, 3.6, 0xfacc15, 'lego');
    addBlock(0, 2.8, 0, 2.2, 1.2, 2.2, 0xdc2626, 'lego');
    addBlock(-3.0, 0.55, 0, 1.6, 1.1, 2.4, 0x2563eb, 'lego');
    addBlock(3.0, 0.55, 0, 1.6, 1.1, 2.4, 0x2563eb, 'lego');

    addBlock(-11, 1.2, -5, 3.6, 2.4, 3.6, 0xdc2626, 'lego');
    addBlock(-11, 0.6, -2.4, 2.4, 1.2, 1.6, 0x16a34a, 'lego');
    addBlock(11, 1.2, 5, 3.6, 2.4, 3.6, 0x2563eb, 'lego');
    addBlock(11, 0.6, 2.4, 2.4, 1.2, 1.6, 0xfacc15, 'lego');

    addBlock(-4.5, 0.75, 10, 3.2, 1.5, 1.2, 0x16a34a, 'lego');
    addBlock(4.5, 0.75, 10, 3.2, 1.5, 1.2, 0xfacc15, 'lego');
    addBlock(-4.5, 0.75, -10, 3.2, 1.5, 1.2, 0xfacc15, 'lego');
    addBlock(4.5, 0.75, -10, 3.2, 1.5, 1.2, 0x16a34a, 'lego');

    window.currentMapWaypoints = [
      new THREE.Vector3(0, 0, -13), new THREE.Vector3(-11, 2.4, -5), new THREE.Vector3(11, 2.4, 5),
      new THREE.Vector3(0, 2.2, 0), new THREE.Vector3(-5, 0, 12), new THREE.Vector3(5, 0, -12)
    ];
  }

  function buildMirageMap() {
    scene.background = new THREE.Color(0xfde68a);
    scene.fog = new THREE.Fog(0xfcd34d, 30, 88);
    clearArena();

    const sand = 0xd6b88d, wood = 0x854d0e, red = 0x991b1b;
    addBlock(0, 3, -22, 44, 6, 1.2, sand, 'sand');
    addBlock(0, 3, 22, 44, 6, 1.2, sand, 'sand');
    addBlock(-22, 3, 0, 1.2, 6, 44, sand, 'sand');
    addBlock(22, 3, 0, 1.2, 6, 44, sand, 'sand');

    // Уникальная планировка Redline: открытый центр, двойные красные стенки и длинный балкон слева
    addBlock(-3.2, 0.85, -4, 3.8, 1.7, 1.1, red, 'sand');
    addBlock(3.2, 0.85, 4, 3.8, 1.7, 1.1, red, 'sand');
    addBlock(0, 1.2, 0, 2.2, 2.4, 2.2, wood, 'sand');

    // Высокий снайперский балкон вдоль левой стены со ступеньками
    addBlock(-15.5, 1.1, 0, 4.2, 2.2, 14, sand, 'sand');
    addBlock(-15.5, 0.55, -8.2, 3.2, 1.1, 2.4, wood, 'sand');
    addBlock(-15.5, 0.55, 8.2, 3.2, 1.1, 2.4, wood, 'sand');

    // Правый фланг: каскад грузовых ящиков
    addBlock(12, 0.8, -7, 3.6, 1.6, 3.6, wood, 'sand');
    addBlock(13, 1.5, 0, 3.2, 3.0, 3.2, sand, 'sand');
    addBlock(12, 0.8, 7, 3.6, 1.6, 3.6, wood, 'sand');

    window.currentMapWaypoints = [
      new THREE.Vector3(0, 0, -14), new THREE.Vector3(-15.5, 2.2, 0), new THREE.Vector3(8, 0, -6),
      new THREE.Vector3(8, 0, 6), new THREE.Vector3(-6, 0, 10), new THREE.Vector3(6, 0, -10)
    ];
  }

  function buildValorantNeonMap() {
    scene.background = new THREE.Color(0x070b14);
    scene.fog = new THREE.Fog(0x090f1d, 22, 75);
    clearArena();

    const darkWall = 0x111827, cyan = 0x06b6d4, violet = 0x8b5cf6;
    addBlock(0, 3, -22, 44, 6, 1.2, darkWall, 'sand');
    addBlock(0, 3, 22, 44, 6, 1.2, darkWall, 'sand');
    addBlock(-22, 3, 0, 1.2, 6, 44, darkWall, 'sand');
    addBlock(22, 3, 0, 1.2, 6, 44, darkWall, 'sand');

    // Неоновые световые полосы по периметру
    addBlock(0, 2.8, -21.3, 42, 0.25, 0.2, cyan, 'neon');
    addBlock(0, 2.8, 21.3, 42, 0.25, 0.2, violet, 'neon');

    // Зигзагообразный центральный мост (2 этажа)
    addBlock(0, 1.0, 0, 3.6, 2.0, 9.0, darkWall, 'sand');
    addBlock(0, 2.08, 0, 3.8, 0.14, 9.2, cyan, 'neon');
    addBlock(0, 0.5, -5.6, 2.6, 1.0, 2.2, violet, 'neon');
    addBlock(0, 0.5, 5.6, 2.6, 1.0, 2.2, violet, 'neon');

    // 4 высокие кибер-колонны с неоновой подсветкой
    addBlock(-9.5, 2.2, -8.5, 2.4, 4.4, 2.4, darkWall, 'sand');
    addBlock(-9.5, 2.2, -8.5, 2.55, 0.3, 2.55, cyan, 'neon');
    addBlock(9.5, 2.2, -8.5, 2.4, 4.4, 2.4, darkWall, 'sand');
    addBlock(9.5, 2.2, -8.5, 2.55, 0.3, 2.55, violet, 'neon');

    addBlock(-9.5, 2.2, 8.5, 2.4, 4.4, 2.4, darkWall, 'sand');
    addBlock(-9.5, 2.2, 8.5, 2.55, 0.3, 2.55, violet, 'neon');
    addBlock(9.5, 2.2, 8.5, 2.4, 4.4, 2.4, darkWall, 'sand');
    addBlock(9.5, 2.2, 8.5, 2.55, 0.3, 2.55, cyan, 'neon');

    // Низкие энергетические щиты-укрытия на флангах
    addBlock(-15, 0.7, 0, 3.2, 1.4, 1.0, cyan, 'neon');
    addBlock(15, 0.7, 0, 3.2, 1.4, 1.0, violet, 'neon');

    window.currentMapWaypoints = [
      new THREE.Vector3(0, 2.15, 0), new THREE.Vector3(-13, 0, -6), new THREE.Vector3(13, 0, 6),
      new THREE.Vector3(-6, 0, -13), new THREE.Vector3(6, 0, 13), new THREE.Vector3(0, 0, -14)
    ];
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
        <option value="valorant">Карта: Ночная кибер-арена (Valorant)</option>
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
      else if (window.selectedMap === 'valorant') buildValorantNeonMap();
      else buildLegoMap();
    }

    if (typeof ammo !== 'undefined' && typeof activeSlot !== 'undefined' && activeSlot === 1) {
      if (ammo <= 0 && typeof isReloading !== 'undefined' && !isReloading) {
        window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyR', key: 'r', bubbles: true }));
      }
    }

    if (typeof playerPos !== 'undefined' && playerPos && typeof keys !== 'undefined') {
      const crouching = keys['ControlLeft'] || keys['KeyC'] || keys['ShiftLeft'];
      const eyeH = crouching ? 1.05 : 1.7;
      let floorY = 0;

      for (const b of window.currentMapBlocks) {
        if (playerPos.x >= b.minX - 0.3 && playerPos.x <= b.maxX + 0.3 &&
            playerPos.z >= b.minZ - 0.3 && playerPos.z <= b.maxZ + 0.3) {
          if (playerPos.y - eyeH >= b.topY - 0.45 && b.topY > floorY) floorY = b.topY;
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
