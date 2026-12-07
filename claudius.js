(() => {
  const mascot = document.querySelector('.claudius-follower');
  const canFollow = matchMedia('(any-hover: hover) and (any-pointer: fine) and (prefers-reduced-motion: no-preference)');
  const margin = 8;
  const gap = 12;
  let x, y, width, height, targetX, targetY;
  let facingLeft = false;
  let frame = 0;
  let lastTime = 0;

  function park() {
    cancelAnimationFrame(frame);
    frame = 0;
    facingLeft = false;
    mascot.classList.remove('tracking', 'facing-left');
    mascot.style.removeProperty('transform');
  }

  function glide(now) {
    // Exponential easing keeps the same pace at different screen refresh rates.
    const step = 1 - Math.exp(-Math.max(0, now - lastTime) / 115);
    lastTime = now;
    x += (targetX - x) * step;
    y += (targetY - y) * step;
    const arrived = Math.hypot(targetX - x, targetY - y) < 0.5;
    if (arrived) {
      x = targetX;
      y = targetY;
    }
    mascot.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    frame = arrived ? 0 : requestAnimationFrame(glide);
  }

  function follow(event) {
    if (event.pointerType !== 'mouse' || !canFollow.matches) return;
    if (!mascot.classList.contains('tracking')) {
      ({ x, y, width, height } = mascot.getBoundingClientRect());
      mascot.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      mascot.classList.add('tracking');
    }

    const direction = event.clientX - (x + width / 2);
    if (Math.abs(direction) > 6) facingLeft = direction < 0;
    mascot.classList.toggle('facing-left', facingLeft);

    const left = facingLeft ? event.clientX + gap : event.clientX - gap - width;
    const below = event.clientY + gap;
    const top = below + height + margin <= innerHeight ? below : event.clientY - gap - height;
    targetX = Math.max(margin, Math.min(innerWidth - width - margin, left));
    targetY = Math.max(margin, Math.min(innerHeight - height - margin, top));
    if (!frame) {
      lastTime = performance.now();
      frame = requestAnimationFrame(glide);
    }
  }

  window.addEventListener('pointermove', follow, { passive: true });
  window.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'mouse') park();
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', park);
  window.addEventListener('resize', park);
  window.addEventListener('blur', park);
  canFollow.addEventListener('change', park);
})();
