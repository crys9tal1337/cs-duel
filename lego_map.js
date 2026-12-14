(function() {
  let legoBuilt = false;
  const ramps = [];

  function addLegoBlock(x, y, z, w, h, d, color) {
    const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.28, metalness: 0.05 });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);

    if (typeof colliders !== 'undefined') {
      colliders.push(new THREE.Box3().setFromObject(mesh));
    }
    ramps.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, topY: y + h / 2 });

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

  function buildAwsLegoArena() {
    if (legoBuilt || typeof scene === 'undefined' || !scene) return;
    legoBuilt = true;

    scene.background = new THREE.Color(0x60a5fa);
    scene.fog = new THREE.Fog(0x93c5fd, 28, 85);

    // Очищаем старые центральные ящики, оставляя только внешние стены и пол
    const toRemove = [];
    scene.traverse(obj => {
      if (obj.isMesh && obj.geometry && obj.geometry.type === 'BoxGeometry') {
        const p = obj.geometry.parameters;
        if (p && p.width < 20) toRemove.push(obj);
      }
    });
    toRemove.forEach(o => scene.remove(o));
    if (typeof colliders !== 'undefined') colliders.length = 0;

    // Внешние стены LEGO
    addLegoBlock(0, 3, -22, 44, 6, 1.2, 0x2563eb);
    addLegoBlock(0, 3, 22, 44, 6, 1.2, 0xdc2626);
    addLegoBlock(-22, 3, 0, 1.2, 6, 44, 0xfacc15);
    addLegoBlock(22, 3, 0, 1.2, 6, 44, 0x16a34a);

    // Центральная башня AWP LEGO (2 уровня)
    addLegoBlock(0, 1.1, 0, 4.4, 2.2, 3.6, 0xfacc15);
    addLegoBlock(0, 2.8, 0, 2.2, 1.2, 2.2, 0xdc2626);

    // Ступеньки на центральную башню с обеих сторон
    addLegoBlock(-3.0, 0.55, 0, 1.6, 1.1, 2.4, 0x2563eb);
    addLegoBlock(3.0, 0.55, 0, 1.6, 1.1, 2.4, 0x2563eb);

    // Левый и правый фланги (боковые башни и укрытия)
    addLegoBlock(-11, 1.2, -5, 3.6, 2.4, 3.6, 0xdc2626);
    addLegoBlock(-11, 0.6, -2.4, 2.4, 1.2, 1.6, 0x16a34a);
    addLegoBlock(11, 1.2, 5, 3.6, 2.4, 3.6, 0x2563eb);
    addLegoBlock(11, 0.6, 2.4, 2.4, 1.2, 1.6, 0xfacc15);

    // Передние снайперские стенки у респаунов
    addLegoBlock(-4.5, 0.75, 10, 3.2, 1.5, 1.2, 0x16a34a);
    addLegoBlock(4.5, 0.75, 10, 3.2, 1.5, 1.2, 0xfacc15);
    addLegoBlock(-4.5, 0.75, -10, 3.2, 1.5, 1.2, 0xfacc15);
    addLegoBlock(4.5, 0.75, -10, 3.2, 1.5, 1.2, 0x16a34a);
  }

  // Поддержка ходьбы и запрыгивания на LEGO-блоки
  setInterval(() => {
    if (typeof scene !== 'undefined' && scene && !legoBuilt) {
      buildAwsLegoArena();
    }

    // Автоперезарядка при 0 патронов
    if (typeof ammo !== 'undefined' && typeof activeSlot !== 'undefined' && activeSlot === 1) {
      if (ammo <= 0 && typeof isReloading !== 'undefined' && !isReloading) {
        window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyR', key: 'r', bubbles: true }));
      }
    }

    // Проверка высоты пола на блоках LEGO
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
