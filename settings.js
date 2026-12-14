(function() {
  let sensMult = Number(localStorage.getItem('cs_sens')) || 1.0;
  let crossColor = localStorage.getItem('cs_cross') || '#00ff66';
  let fovVal = Number(localStorage.getItem('cs_fov')) || 75;

  const panel = document.createElement('div');
  panel.id = 'ingame-settings';
  panel.style.cssText = 'position:fixed;inset:0;background:rgba(10,14,20,0.85);backdrop-filter:blur(8px);display:none;align-items:center;justify-content:center;z-index:30;';
  panel.innerHTML = `
    <div style="background:#161b22;border:1px solid #30363d;border-radius:14px;padding:24px;width:360px;max-width:92vw;color:#fff;box-shadow:0 16px 48px rgba(0,0,0,0.8);">
      <h2 style="margin-bottom:14px;text-align:center;color:#58a6ff;">НАСТРОЙКИ В БОЮ</h2>
      <div style="font-size:13px;margin-bottom:4px;">Чувствительность мыши: <b id="lbl-sens">${sensMult.toFixed(1)}</b></div>
      <input type="range" id="rng-sens" min="0.2" max="3.0" step="0.1" value="${sensMult}" style="width:100%;margin-bottom:12px;">

      <div style="font-size:13px;margin-bottom:4px;">Угол обзора (FOV): <b id="lbl-fov">${fovVal}</b></div>
      <input type="range" id="rng-fov" min="60" max="105" step="1" value="${fovVal}" style="width:100%;margin-bottom:12px;">

      <div style="font-size:13px;margin-bottom:4px;">Цвет прицела:</div>
      <select id="sel-cross" style="width:100%;padding:8px;border-radius:6px;background:#0d1117;color:#fff;border:1px solid #30363d;margin-bottom:12px;">
        <option value="#00ff66">Зелёный (Классический)</option>
        <option value="#00e5ff">Голубой (Cyan)</option>
        <option value="#ff3b30">Красный (Red)</option>
        <option value="#ffd60a">Жёлтый (Yellow)</option>
      </select>

      <div style="font-size:13px;margin-bottom:4px;">Сменить скин прямо сейчас:</div>
      <select id="sel-live-skin" style="width:100%;padding:8px;border-radius:6px;background:#0d1117;color:#f0883e;border:1px solid #f0883e;margin-bottom:16px;">
        <option value="default">Стандарт (Factory New)</option>
        <option value="fade">Градиент (Fade)</option>
        <option value="asiimov">Азимов (Asiimov)</option>
        <option value="case">Поверхностная закалка</option>
      </select>

      <button id="btn-close-settings" style="width:100%;padding:10px;border:none;border-radius:8px;background:#238636;color:#fff;font-weight:bold;cursor:pointer;">Продолжить игру (Tab / M)</button>
    </div>
  `;
  document.body.appendChild(panel);

  function applyCrossColor(col) {
    let st = document.getElementById('dynamic-cross-style');
    if (!st) {
      st = document.createElement('style');
      st.id = 'dynamic-cross-style';
      document.head.appendChild(st);
    }
    st.innerHTML = `#crosshair::before, #crosshair::after { background: ${col} !important; }`;
  }
  applyCrossColor(crossColor);

  const rngSens = document.getElementById('rng-sens');
  const rngFov = document.getElementById('rng-fov');
  const selCross = document.getElementById('sel-cross');
  const selSkin = document.getElementById('sel-live-skin');
  selCross.value = crossColor;

  rngSens.oninput = () => {
    sensMult = Number(rngSens.value);
    document.getElementById('lbl-sens').innerText = sensMult.toFixed(1);
    localStorage.setItem('cs_sens', sensMult);
  };

  rngFov.oninput = () => {
    fovVal = Number(rngFov.value);
    document.getElementById('lbl-fov').innerText = fovVal;
    localStorage.setItem('cs_fov', fovVal);
    if (typeof camera !== 'undefined' && camera && (typeof isZoomed === 'undefined' || !isZoomed)) {
      camera.fov = fovVal;
      camera.updateProjectionMatrix();
    }
  };

  selCross.onchange = () => {
    crossColor = selCross.value;
    localStorage.setItem('cs_cross', crossColor);
    applyCrossColor(crossColor);
  };

  selSkin.onchange = () => {
    window.selectedSkin = selSkin.value;
    localStorage.setItem('cs_skin', selSkin.value);
    const mainSel = document.getElementById('skin-select');
    if (mainSel) mainSel.value = selSkin.value;
    if (typeof window.drawFirstPersonWeapon === 'function' && typeof weaponGroup !== 'undefined') {
      window.drawFirstPersonWeapon(weaponGroup, typeof activeSlot !== 'undefined' ? activeSlot : 1, typeof currentWeaponKey !== 'undefined' ? currentWeaponKey : 'deagle');
    }
    if (typeof window.applySkinToWeapon === 'function') window.applySkinToWeapon();
  };

  function toggleSettings() {
    if (document.getElementById('ui-overlay').style.display !== 'none') return;
    const isOpen = panel.style.display === 'flex';
    if (isOpen) {
      panel.style.display = 'none';
      try { document.body.requestPointerLock(); } catch (e) {}
    } else {
      selSkin.value = window.selectedSkin || 'default';
      panel.style.display = 'flex';
      try { document.exitPointerLock(); } catch (e) {}
    }
  }

  document.getElementById('btn-close-settings').onclick = toggleSettings;

  window.addEventListener('keydown', e => {
    if (e.code === 'Tab' || e.code === 'KeyM') {
      e.preventDefault();
      toggleSettings();
    }
  }, true);

  // Корректировка чувствительности мыши поверх базового поворота
  let lastYaw = null, lastPitch = null;
  document.addEventListener('mousemove', () => {
    if (panel.style.display === 'flex') return;
    if (typeof yaw !== 'undefined' && typeof pitch !== 'undefined') {
      if (lastYaw !== null && sensMult !== 1.0) {
        const dy = yaw - lastYaw;
        const dp = pitch - lastPitch;
        if (Math.abs(dy) < 0.5 && Math.abs(dp) < 0.5) {
          yaw = lastYaw + dy * sensMult;
          pitch = lastPitch + dp * sensMult;
        }
      }
      lastYaw = yaw;
      lastPitch = pitch;
    }
  }, true);
})();
