(function() {
  window.selectedSkin = localStorage.getItem('cs_skin') || 'default';

  const SKIN_STYLES = {
    default: null,
    fade:    { main: 0xff4d94, accent: 0xfbbf24, metal: 0.92, rough: 0.15 },
    asiimov: { main: 0xf8fafc, accent: 0xf97316, metal: 0.25, rough: 0.35 },
    case:    { main: 0x2563eb, accent: 0xd97706, metal: 0.95, rough: 0.20 }
  };

  function bindSelect() {
    const sel = document.getElementById('skin-select');
    if (!sel) return;
    sel.value = window.selectedSkin;
    sel.addEventListener('change', () => {
      window.selectedSkin = sel.value;
      localStorage.setItem('cs_skin', sel.value);
      if (typeof window.drawFirstPersonWeapon === 'function' && typeof weaponGroup !== 'undefined') {
        window.drawFirstPersonWeapon(weaponGroup, typeof activeSlot !== 'undefined' ? activeSlot : 1, typeof currentWeaponKey !== 'undefined' ? currentWeaponKey : 'deagle');
      }
      window.applySkinToWeapon();
    });
  }

  window.applySkinToWeapon = function() {
    if (typeof weaponGroup === 'undefined' || !weaponGroup) return;
    const cfg = SKIN_STYLES[window.selectedSkin];
    if (!cfg) return;

    let idx = 0;
    weaponGroup.children.forEach(obj => {
      if (!obj.isMesh || !obj.geometry) return;
      if (obj.geometry.type === 'SphereGeometry') return;
      const p = obj.geometry.parameters;
      if (p && p.width >= 0.065 && p.height >= 0.07 && p.depth >= 0.085) return;

      const isMain = idx % 2 === 0;
      obj.material = new THREE.MeshStandardMaterial({
        color: isMain ? cfg.main : cfg.accent,
        metalness: cfg.metal,
        roughness: cfg.rough
      });
      idx++;
    });
  };

  const origDraw = window.drawFirstPersonWeapon;
  if (typeof origDraw === 'function') {
    window.drawFirstPersonWeapon = function(wg, slot, key) {
      origDraw(wg, slot, key);
      window.applySkinToWeapon();
    };
  }

  function showKillBanner(text, color) {
    let box = document.getElementById('killfeed-box');
    if (!box) {
      box = document.createElement('div');
      box.id = 'killfeed-box';
      box.style.cssText = 'position:fixed;top:64px;right:24px;display:flex;flex-direction:column;gap:6px;z-index:12;pointer-events:none;';
      document.body.appendChild(box);
    }
    const item = document.createElement('div');
    item.style.cssText = `background:rgba(13,17,23,0.85);border-left:4px solid ${color};padding:8px 14px;border-radius:6px;font-size:13px;font-weight:bold;color:#fff;box-shadow:0 4px 12px rgba(0,0,0,0.5);transition:opacity 0.4s;`;
    item.innerText = text;
    box.appendChild(item);
    setTimeout(() => { item.style.opacity = '0'; setTimeout(() => item.remove(), 400); }, 2500);
  }

  if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', bindSelect);
  } else {
    bindSelect();
  }

  let prevBotHp = 100;
  setInterval(() => {
    if (typeof weaponGroup !== 'undefined' && weaponGroup && weaponGroup.children.length > 0 && window.selectedSkin !== 'default') {
      window.applySkinToWeapon();
    }
    if (typeof botHp !== 'undefined') {
      if (prevBotHp > 0 && botHp <= 0) {
        const wName = typeof WEAPONS !== 'undefined' && typeof currentWeaponKey !== 'undefined'
          ? (typeof activeSlot !== 'undefined' && activeSlot === 3 ? 'M9 Bayonet' : WEAPONS[currentWeaponKey].name)
          : 'Оружие';
        showKillBanner(`ВЫ ликвидировали соперника [${wName}]`, '#3fb950');
      }
      prevBotHp = botHp;
    }
  }, 150);
})();
