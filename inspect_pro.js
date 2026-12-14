(function() {
  let active = false;
  let progress = 0;
  const DURATION = 2.2;

  const SKIN_NAMES = {
    default: 'Стандарт (Factory New)',
    fade: 'Градиент (Fade)',
    asiimov: 'Азимов (Asiimov)',
    case: 'Поверхностная закалка'
  };

  const tag = document.createElement('div');
  tag.id = 'cs-inspect-tag';
  tag.style.cssText = 'position:fixed;bottom:92px;right:24px;background:rgba(13,17,23,0.85);backdrop-filter:blur(6px);border-left:4px solid #f0883e;padding:8px 16px;border-radius:8px;color:#fff;font-size:13px;font-weight:bold;z-index:14;pointer-events:none;opacity:0;transform:translateY(10px);transition:opacity 0.25s, transform 0.25s;box-shadow:0 8px 20px rgba(0,0,0,0.5);';
  document.body.appendChild(tag);

  function showTag() {
    const kNames = { m9: 'M9 Bayonet', karambit: 'Karambit', butterfly: 'Butterfly Knife' };
    const wName = typeof WEAPONS !== 'undefined' && typeof currentWeaponKey !== 'undefined'
      ? (typeof activeSlot !== 'undefined' && activeSlot === 3 ? (kNames[window.selectedKnife] || 'M9 Bayonet') : WEAPONS[currentWeaponKey].name)
      : 'Оружие';
    const sName = SKIN_NAMES[window.selectedSkin || 'default'] || 'Стандарт';
    tag.innerHTML = `<span style="color:#f0883e;">ОСМОТР:</span> ${wName} <span style="color:#8b949e;">|</span> <span style="color:#58a6ff;">${sName}</span>`;
    tag.style.opacity = '1';
    tag.style.transform = 'translateY(0)';
  }

  function hideTag() {
    tag.style.opacity = '0';
    tag.style.transform = 'translateY(10px)';
  }

  function resetKnifeParts() {
    if (typeof weaponGroup === 'undefined' || !weaponGroup) return;
    weaponGroup.children.forEach(c => {
      if (c.userData && c.userData.origPos) {
        c.position.copy(c.userData.origPos);
        c.rotation.copy(c.userData.origRot);
      }
    });
  }

  function startInspect() {
    if (typeof scene === 'undefined' || !scene) return;
    if (typeof isZoomed !== 'undefined' && isZoomed) return;
    if (typeof isReloading !== 'undefined' && isReloading) return;
    active = true;
    progress = 0;
    if (typeof isInspecting !== 'undefined') isInspecting = false;

    if (typeof weaponGroup !== 'undefined' && weaponGroup) {
      weaponGroup.children.forEach(c => {
        if (!c.userData.origPos) {
          c.userData.origPos = c.position.clone();
          c.userData.origRot = c.rotation.clone();
        }
      });
    }
    showTag();
  }

  function stopInspect() {
    if (!active) return;
    active = false;
    progress = 0;
    hideTag();
    resetKnifeParts();
    if (typeof weaponGroup !== 'undefined' && weaponGroup) {
      weaponGroup.rotation.set(0, 0, 0);
    }
    if (typeof camera !== 'undefined' && camera && (typeof isZoomed === 'undefined' || !isZoomed)) {
      camera.fov = Number(localStorage.getItem('cs_fov')) || 75;
      camera.updateProjectionMatrix();
    }
  }

  window.addEventListener('keydown', e => {
    if (e.code === 'KeyF') {
      if (document.getElementById('ui-overlay').style.display !== 'none') return;
      startInspect();
    }
    if (e.code === 'Digit1' || e.code === 'Digit3' || e.code === 'KeyR') stopInspect();
  }, true);

  window.addEventListener('mousedown', () => stopInspect(), true);

  let last = performance.now();
  function loop() {
    requestAnimationFrame(loop);
    const now = performance.now();
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;

    if (!active || typeof weaponGroup === 'undefined' || !weaponGroup) return;
    if (typeof isInspecting !== 'undefined') isInspecting = false;

    progress += dt / DURATION;
    if (progress >= 1) {
      stopInspect();
      return;
    }

    const env = Math.sin(progress * Math.PI);
    const isKnife = typeof activeSlot !== 'undefined' && activeSlot === 3;

    if (isKnife) {
      // Рука лишь плавно подносит нож ближе к обзору без вращения "пропеллером"
      weaponGroup.position.x = 0.26 - env * 0.11;
      weaponGroup.position.y = -0.22 + env * 0.06;
      weaponGroup.position.z = -0.42 + env * 0.08;
      weaponGroup.rotation.set(env * 0.18, env * 0.35, -env * 0.22);

      // Отделяем детали клинка от перчатки и рукава (последние 3 объекта в группе)
      const bladeParts = weaponGroup.children.slice(0, -3);
      const kType = window.selectedKnife || 'm9';

      bladeParts.forEach((p, idx) => {
        if (!p.userData.origPos) return;
        p.position.copy(p.userData.origPos);
        p.rotation.copy(p.userData.origRot);

        if (kType === 'karambit') {
          // Керамбит крутится на кольце вокруг указательного пальца
          const angle = progress * Math.PI * 2;
          p.rotation.x += angle;
          p.position.y += Math.sin(angle) * 0.03;
        } else if (kType === 'butterfly') {
          // Нож-бабочка раскрывает рукояти в стороны
          const swing = Math.sin(progress * Math.PI * 3) * 0.7;
          if (idx === 0) p.rotation.y += swing;
          if (idx === 1) p.rotation.y -= swing;
          if (idx >= 3) p.rotation.z += Math.sin(progress * Math.PI * 2) * 0.4;
        } else {
          // M9 Bayonet плавно поворачивается лезвием к свету
          p.rotation.z += Math.sin(progress * Math.PI * 2) * 0.65;
        }
      });
    } else {
      const sideWave = Math.sin(progress * Math.PI * 2);
      weaponGroup.position.x = 0.25 - env * 0.13;
      weaponGroup.position.y = -0.22 + env * 0.06;
      weaponGroup.position.z = -0.45 + env * 0.11;

      weaponGroup.rotation.y = env * 0.75 + sideWave * 0.35;
      weaponGroup.rotation.z = -env * 0.45 - sideWave * 0.25;
      weaponGroup.rotation.x = env * 0.22;
    }

    if (typeof camera !== 'undefined' && camera && (typeof isZoomed === 'undefined' || !isZoomed)) {
      const baseFov = Number(localStorage.getItem('cs_fov')) || 75;
      camera.fov = baseFov - env * 5;
      camera.updateProjectionMatrix();
    }
  }
  loop();
})();
