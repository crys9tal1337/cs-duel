    if (vsBot && botHp > 0) {
      const dx = playerPos.x - enemyTargetPos.x;
      const dz = playerPos.z - enemyTargetPos.z;
      enemyTargetYaw = Math.atan2(-dx, -dz);
      enemyTargetPos.x = Math.sin(performance.now() * 0.0018) * 4.5;
      botShootTimer -= dt;
      if (botShootTimer <= 0) {
        botShootTimer = 1.4;
        const bHead = enemyTargetPos.clone().add(new THREE.Vector3(0, 1.5, 0));
        spawnTracer(bHead, playerPos.clone());
        if (Math.random() < 0.3) {
          hp = Math.max(0, hp - 20);
          updateHUD();
          if (hp === 0) {
            enemyScore++;
            updateScoreUI();
            startNewRound();
          }
        }
      }
    } else {
      sendNet({ type: 'state', x: playerPos.x, y: playerPos.y - targetEyeY, z: playerPos.z, yaw: yaw, crouch: crouching });
    }
  }

  enemyMesh.position.lerp(enemyTargetPos, 0.25);
  enemyMesh.rotation.y = enemyTargetYaw + Math.PI;
  enemyMesh.scale.y = enemyCrouch ? 0.65 : 1.0;

  for (let i = tracers.length - 1; i >= 0; i--) {
    tracers[i].life -= dt;
    if (tracers[i].life <= 0) {
      scene.remove(tracers[i].mesh);
      tracers.splice(i, 1);
    }
  }

  renderer.render(scene, camera);
}

addEventListener('resize', () => {
  if (!camera || !renderer) return;
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});
