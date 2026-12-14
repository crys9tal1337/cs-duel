(function() {
  let active = false;
  let progress = 0;
  const DURATION = 2.4;

  const SKIN_NAMES = {
    default: 'Стандарт (Factory New)',
    fade: 'Градиент (Fade)',
    asiimov: 'Азимов (Asiimov)',
    case: 'Поверхностная закалка'
  };

  // Красивая плашка осмотра в стиле CS2
  const tag = document.createElement('div');
  tag.id = 'cs-inspect-tag';
  tag.style.cssText = 'position:fixed;bottom:92px;right:24px;background:rgba(13,17,23,0.85);backdrop-filter:blur(6px);border-left:4px solid #f0883e;padding:8px 16px;border-radius:8px;color:#fff;font-size:13px;font-weight:bold;z-index:14;pointer-events:none;opacity:0;transform:translateY(10px);transition:opacity 0.25s, transform 0.25s;box-shadow:0 8px 20px rgba(0,0,0,0.5);';
  document.body.appendChild(tag);

  function showTag() {
    const wName = typeof WEAPONS !== 'undefined' && typeof currentWeaponKey !== 'undefined'
      ? (typeof activeSlot !== 'undefined' && activeSlot === 3 ? 'M9 Bayonet' : WEAPONS[currentWeaponKey].name)
      : 'Оружие';
    const sKey = window.selectedSkin || 'default';
    const sName = SKIN_NAMES[sKey] || 'Стандарт';
    tag.innerHTML = `<span style="color:#f0883e;">ОСМОТР:</span> ${wName} <span style="color:#8b949e;">|</span> <span style="color:#58a6ff;">${sName}</span>`;
    tag.style.opacity = '1';
    tag.style.transform = 'translateY(0)';
  }

  function hideTag() {
    tag.style.opacity = '0';
    tag.style.transform = 'translateY(10px)';
  }

  function startInspect() {
    if (typeof scene === 'undefined' || !scene) return;
    if (typeof isZoomed !== 'undefined' && isZoomed) return;
    if (typeof isReloading !== 'undefined' && isReloading) return;
    active = true;
    progress = 0;
    if (typeof isInspecting !== 'undefined') isInspecting = false;
    showTag();
  }

  function stopInspect() {
    if (!active) return;
    active = false;
    progress = 0;
    hideTag();
    if (typeof weaponGroup !== 'undefined' && weaponGroup) {
      weaponGroup.rotation.set(0, 0, 0);
    }
    if (typeof camera !== 'undefined' && camera && (typeof isZoomed === 'undefined' || !isZoomed)) {
      const baseFov = Number(localStorage.getItem('cs_fov')) || 75;
      camera.fov = baseFov;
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

    // Плавная кривая появления и возврата (0 -> 1 -> 0)
    const env = Math.sin(progress * Math.PI);
    const isKnife = typeof activeSlot !== 'undefined' && activeSlot === 3;

    if (isKnife) {
      // Трюк с ножом M9: подброс к центру экрана и быстрое вращение клинка
      weaponGroup.position.x = 0.26 - env * 0.14;
      weaponGroup.position.y = -0.22 + env * 0.08 + Math.sin(progress * Math.PI * 2) * 0.03;
      weaponGroup.position.z = -0.42 + env * 0.08;
      weaponGroup.rotation.x = env * 0.45;
      weaponGroup.rotation.y = Math.sin(progress * Math.PI * 2) * 0.6;
      weaponGroup.rotation.z = progress * Math.PI * 6;
    } else {
      // Осмотр огнестрельного оружия: разворот левой и правой стороной к свету
      const sideWave = Math.sin(progress * Math.PI * 2);
      weaponGroup.position.x = 0.25 - env * 0.13;
      weaponGroup.position.y = -0.22 + env * 0.06;
      weaponGroup.position.z = -0.45 + env * 0.11;

      weaponGroup.rotation.y = env * 0.75 + sideWave * 0.35;
      weaponGroup.rotation.z = -env * 0.45 - sideWave * 0.25;
      weaponGroup.rotation.x = env * 0.22;
    }

    // Лёгкий кинематографичный зум камеры при осмотре
    if (typeof camera !== 'undefined' && camera && (typeof isZoomed === 'undefined' || !isZoomed)) {
      const baseFov = Number(localStorage.getItem('cs_fov')) || 75;
      camera.fov = baseFov - env * 6;
      camera.updateProjectionMatrix();
    }
  }
  loop();
})();
