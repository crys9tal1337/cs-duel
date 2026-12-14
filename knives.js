(function() {
  window.selectedKnife = 'butterfly';
  localStorage.setItem('cs_knife', 'butterfly');

  setInterval(() => {
    window.selectedKnife = 'butterfly';
    const s1 = document.getElementById('knife-select');
    if (s1) s1.remove();
    const s2 = document.getElementById('sel-live-knife');
    if (s2) {
      if (s2.previousElementSibling) s2.previousElementSibling.remove();
      s2.remove();
    }

    if (typeof activeSlot !== 'undefined' && activeSlot === 3) {
      const wNameEl = document.getElementById('weapon-name');
      if (wNameEl && wNameEl.innerText !== 'Butterfly Knife') {
        wNameEl.innerText = 'Butterfly Knife';
      }
    }
  }, 150);
})();
