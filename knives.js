(function() {
  window.selectedKnife = localStorage.getItem('cs_knife') || 'm9';

  const KNIFE_NAMES = {
    m9: 'M9 Bayonet',
    karambit: 'Karambit',
    butterfly: 'Butterfly Knife'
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
    if (typeof activeSlot !== 'undefined' && activeSlot === 3 && typeof weaponGroup !== 'undefined' && typeof window.drawFirstPersonWeapon === 'function') {
      window.drawFirstPersonWeapon(weaponGroup, 3, 'knife');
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
