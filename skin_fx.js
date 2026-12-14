(function() {
  const FX_CFG = {
    default: { light: 0x93c5fd, particle: 0xe2e8f0, flash: 'rgba(147, 197, 253, 0.75)', text: '#93c5fd' },
    fade:    { light: 0xff4d94, particle: 0xfbbf24, flash: 'rgba(255, 77, 148, 0.85)',  text: '#ff4d94' },
    asiimov: { light: 0xf97316, particle: 0xffedd5, flash: 'rgba(249, 115, 22, 0.85)',  text: '#fb923c' },
    case:    { light: 0x3b82f6, particle: 0x38bdf8, flash: 'rgba(56, 189, 248, 0.85)',  text: '#38bdf8' }
  };

  let weaponLight = null;
  const particles = [];

  // Экранный оверлей при убийстве
  const killOverlay = document.createElement('div');
  killOverlay.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:14;opacity:0;transition:opacity 0.25s ease-out;';
  document.body.appendChild(killOverlay);

  const killText = document.createElement('div');
  killText.style.cssText = 'position:fixed;top:38%;left:50%;transform:translate(-50%,-50%) scale(0.8);font-size:32px;font-weight:900;letter-spacing:4px;pointer-events:none;z-index:15;opacity:0;transition:all 0.25s cubic-bezier(0.18,0.89,0.32,1.28);';
  document.body.appendChild(killText);

  function triggerKillScreenEffect() {
    const s = window.selectedSkin || 'default';
    const cfg = FX_CFG[s] || FX_CFG.default;

    killOverlay.style.boxShadow = `inset 0 0 130px ${cfg.flash}, inset 0 0 40px #ffffff`;
    killOverlay.style.opacity = '1';

    killText.innerText = 'ELIMINATED';
    killText.style.color = cfg.text;
    killText.style.textShadow = `0 0 20px ${cfg.flash}, 0 2px 10px #000`;
    killText.style.opacity = '1';
    killText.style.transform = 'translate(-50%,-50%) scale(1.1)';

    // Лёгкий кинематографичный импульс камеры при фраге
    if (typeof camera !== 'undefined' && camera && (typeof isZoomed === 'undefined' || !isZoomed)) {
      const baseFov = Number(localStorage.getItem('cs_fov')) || 75;
      camera.fov = baseFov - 7;
      camera.updateProjectionMatrix();
      setTimeout(() => {
        if (camera && (typeof isZoomed === 'undefined' || !isZoomed)) {
          camera.fov = baseFov;
          camera.updateProjectionMatrix();
        }
      }, 280);
    }

    setTimeout(() => {
      killOverlay.style.opacity = '0';
      killText.style.opacity = '0';
      killText.style.transform = 'translate(-50%,-50%) scale(0.85)';
    }, 650);
  }

  function spawnSkinParticle() {
    if (typeof weaponGroup === 'undefined' || !weaponGroup || !weaponGroup.visible) return;
    if (typeof isZoomed !== 'undefined' && isZoomed) return;
    const s = window.selectedSkin || 'default';
    if (s === 'default') return;

    const cfg = FX_CFG[s] || FX_CFG.default;
    const p = new THREE.Mesh(
      new THREE.BoxGeometry(0.007, 0.007, 0.007),
      new THREE.MeshBasicMaterial({ color: cfg.particle, transparent: true, opacity: 0.9 })
    );
    p.position.set(
      (Math.random() - 0.5) * 0.08,
      (Math.random() - 0.5) * 0.06,
      -0.15 - Math.random() * 0.25
    );
    weaponGroup.add(p);
    particles.push({ mesh: p, vy: 0.08 + Math.random() * 0.1, life: 0.65 });
  }

  let prevScore = 0, prevBotHp = 100, tick = 0;
  function fxLoop() {
    requestAnimationFrame(fxLoop);
    tick += 0.05;

    if (typeof weaponGroup !== 'undefined' && weaponGroup) {
      if (!weaponLight) {
        weaponLight = new THREE.PointLight(0xffffff, 1.4, 1.8);
        weaponLight.position.set(-0.08, 0.12, -0.2);
        weaponGroup.add(weaponLight);
      }

      const s = window.selectedSkin || 'default';
      const cfg = FX_CFG[s] || FX_CFG.default;

      if (s === 'fade') {
        const hue = (Math.sin(tick * 0.8) * 0.5 + 0.5) * 0.15 + 0.88;
        weaponLight.color.setHSL(hue % 1, 0.95, 0.6);
        weaponLight.intensity = 2.2;
      } else if (s === 'case') {
        weaponLight.color.setHex(Math.sin(tick * 1.5) > 0 ? 0x3b82f6 : 0xf59e0b);
        weaponLight.intensity = 2.0;
      } else if (s === 'asiimov') {
        weaponLight.color.setHex(cfg.light);
        weaponLight.intensity = 1.8 + Math.sin(tick * 2) * 0.4;
      } else {
        weaponLight.color.setHex(cfg.light);
        weaponLight.intensity = 0.7;
      }

      // Добавляем перелив на металлические части скина
      weaponGroup.traverse(obj => {
        if (obj.isMesh && obj.material && obj.material.emissive) {
          if (s !== 'default') {
            obj.material.emissive.copy(weaponLight.color);
            obj.material.emissiveIntensity = 0.22 + Math.sin(tick * 1.8) * 0.08;
          } else {
            obj.material.emissiveIntensity = 0;
          }
        }
      });

      if (Math.random() < 0.35) spawnSkinParticle();

      for (let i = particles.length - 1; i >= 0; i--) {
        const pt = particles[i];
        pt.life -= 0.025;
        pt.mesh.position.y += pt.vy * 0.025;
        pt.mesh.rotation.x += 0.1;
        pt.mesh.rotation.y += 0.1;
        pt.mesh.material.opacity = Math.max(0, pt.life);
        if (pt.life <= 0) {
          weaponGroup.remove(pt.mesh);
          particles.splice(i, 1);
        }
      }
    }

    // Проверка убийства для запуска экранного эффекта
    if (typeof myScore !== 'undefined') {
      if (myScore > prevScore) triggerKillScreenEffect();
      prevScore = myScore;
    }
    if (typeof botHp !== 'undefined') {
      if (prevBotHp > 0 && botHp <= 0) triggerKillScreenEffect();
      prevBotHp = botHp;
    }
  }
  fxLoop();
})();
