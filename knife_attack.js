(function() {
  let slashActive = false;
  let slashType = 'left'; // 'left' (ЛКМ — взмах) или 'right' (ПКМ — выпад)
  let slashTimer = 0;

  window.addEventListener('mousedown', e => {
    if (e.button !== 0 && e.button !== 2) return;
    if (typeof activeSlot === 'undefined' || activeSlot !== 3) return;
    const ui = document.getElementById('ui-overlay');
    if (ui && ui.style.display !== 'none') return;
    if (slashActive) return;

    slashActive = true;
    slashType = e.button === 2 ? 'right' : 'left';
    slashTimer = 0;
  }, true);

  let last = performance.now();
  function forceKnifeAnim() {
    requestAnimationFrame(forceKnifeAnim);
    const now = performance.now();
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;

    if (!slashActive || typeof weaponGroup === 'undefined' || !weaponGroup) return;
    if (typeof activeSlot === 'undefined' || activeSlot !== 3) {
      slashActive = false;
      return;
    }

    const dur = slashType === 'right' ? 0.44 : 0.28;
    slashTimer += dt / dur;

    const pivot = weaponGroup.getObjectByName('knifePivot');
    const hL = pivot ? pivot.getObjectByName('bfHandleL') : null;
    const hR = pivot ? pivot.getObjectByName('bfHandleR') : null;

    if (slashTimer >= 1) {
      slashActive = false;
      weaponGroup.position.set(0.26, -0.22, -0.42);
      weaponGroup.rotation.set(0, 0, 0);
      if (pivot) pivot.rotation.set(0, 0, 0);
      if (hL) hL.rotation.set(0, 0, 0);
      if (hR) hR.rotation.set(0, 0, 0);
      return;
    }

    const swing = Math.sin(slashTimer * Math.PI);

    if (slashType === 'left') {
      // ЛКМ: широкий диагональный взмах ножом-бабочкой
      weaponGroup.position.set(
        0.26 - swing * 0.34,
        -0.22 - swing * 0.06,
        -0.42 - swing * 0.16
      );
      weaponGroup.rotation.set(-swing * 0.25, swing * 1.15, swing * 0.85);
      if (pivot) pivot.rotation.set(0, 0, swing * 0.6);
    } else {
      // ПКМ: глубокий колющий выпад вперёд с раскрытием рукоятей
      weaponGroup.position.set(
        0.26 - swing * 0.18,
        -0.22 + swing * 0.05,
        -0.42 - swing * 0.34
      );
      weaponGroup.rotation.set(-swing * 0.42, swing * 0.3, -swing * 0.55);
      if (pivot) pivot.rotation.set(0, 0, -swing * 1.1);
      if (hL) hL.rotation.y = swing * 0.5;
      if (hR) hR.rotation.y = -swing * 0.5;
    }
  }
  forceKnifeAnim();
})();
