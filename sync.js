(function() {
  window.sendNet = function(data) {
    if (typeof dc !== 'undefined' && dc && dc.readyState === 'open') {
      try { dc.send(JSON.stringify(data)); } catch (e) {}
    }
  };

  setInterval(() => {
    if (typeof dc === 'undefined' || !dc || dc.readyState !== 'open') return;
    if (typeof playerPos === 'undefined' || !playerPos) return;

    const crouching = typeof keys !== 'undefined' && (keys['ControlLeft'] || keys['KeyC'] || keys['ShiftLeft']);
    const eyeY = crouching ? 1.05 : 1.7;

    window.sendNet({
      type: 'state',
      x: Number(playerPos.x.toFixed(3)),
      y: Number((playerPos.y - eyeY).toFixed(3)),
      z: Number(playerPos.z.toFixed(3)),
      yaw: Number((typeof yaw !== 'undefined' ? yaw : 0).toFixed(3)),
      crouch: Boolean(crouching)
    });
  }, 33);
})();
