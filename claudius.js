(() => {
  const mascot = document.querySelector('.claudius-follower');
  const body = mascot.querySelector('.claudius-heading');
  const sprite = mascot.querySelector('.claudius-sprite');
  const allowsMotion = matchMedia('(prefers-reduced-motion: no-preference)');
  const hasMouse = matchMedia('(any-hover: hover) and (any-pointer: fine)');

  // The atlas starts with a resting pose, followed by one 24-frame walking cycle.
  const cycleFrames = 24;
  const strideInBodyLengths = 0.22;
  const margin = 6;
  const tapSlop = 10;
  const tapMaxTime = 550;
  let width, height, x, y, pointerX, pointerY, goalX, goalY;
  let inputType;
  let tap = null;
  let heading = Math.PI;
  let turnSpeed = 0;
  let speed = 0;
  let phase = 0;
  let frame = 0;
  let shownPose = 0;
  let lastTime = 0;

  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const approach = (value, target, step) => value + clamp(target - value, -step, step);

  function showPose(index) {
    if (shownPose === index) return;
    shownPose = index;
    sprite.style.backgroundPosition = (index % 5) * 25 + '% ' + Math.floor(index / 5) * 25 + '%';
  }

  function paint() {
    mascot.style.transform = `translate3d(${x - width / 2}px, ${y - height / 2}px, 0)`;
    body.style.transform = `rotate(${heading}rad)`;
  }

  function park() {
    cancelAnimationFrame(frame);
    frame = 0;
    pointerX = pointerY = inputType = undefined;
    tap = null;
    heading = Math.PI;
    turnSpeed = speed = phase = 0;
    showPose(0);
    mascot.classList.remove('tracking', 'tap-target');
    mascot.style.removeProperty('transform');
    body.style.removeProperty('transform');
  }

  function advance(dt) {
    const dx = goalX - x, dy = goalY - y;
    const distance = Math.hypot(dx, dy);
    const walking = distance > 0.4;
    const ax = walking ? dx : pointerX - x;
    const ay = walking ? dy : pointerY - y;
    const aim = Math.hypot(ax, ay) > 0.4 ? Math.atan2(ay, ax) : heading;
    const error = Math.atan2(Math.sin(aim - heading), Math.cos(aim - heading));
    const maxTurn = 2.65;
    let turn = 0;
    if (Math.abs(error) > 0.006) {
      turnSpeed = approach(turnSpeed, clamp(error * 5, -maxTurn, maxTurn), 12 * dt);
      turn = turnSpeed * dt;
      if (turn * error > 0 && Math.abs(turn) >= Math.abs(error)) turn = error;
      heading += turn;
    } else {
      turnSpeed = 0;
    }

    const stride = strideInBodyLengths * width;
    const cadence = 1.35 + 1.55 * clamp(distance / (2.8 * width), 0, 1);
    const braking = 2.6 * width;
    const alignment = clamp((Math.cos(error - turn) - 0.30) / 0.70, 0, 1);
    const desiredSpeed = walking ? Math.min(stride * cadence, Math.sqrt(2 * braking * distance)) * alignment : 0;
    speed = walking ? approach(speed, desiredSpeed, (speed > desiredSpeed ? braking : 1.65 * width) * dt) : 0;

    // Translate along the nose. On a U-turn the animal brakes, pivots, then steps forward.
    const travel = Math.min(distance, speed * dt);
    const cos = Math.cos(heading), sin = Math.sin(heading);
    const halfW = (Math.abs(cos) * width + Math.abs(sin) * height) / 2;
    const halfH = (Math.abs(sin) * width + Math.abs(cos) * height) / 2;
    const newX = clamp(x + cos * travel, halfW + margin, innerWidth - halfW - margin);
    const newY = clamp(y + sin * travel, halfH + margin, innerHeight - halfH - margin);
    const forward = Math.hypot(newX - x, newY - y);
    x = newX;
    y = newY;
    if (forward > 0.00001 || Math.abs(turn) > 0.00001) {
      // During a pivot the feet sweep an arc around the body's center even at zero forward speed.
      phase = (phase + Math.hypot(forward, turn * width * 0.10) / stride) % 1;
      showPose(1 + Math.round(phase * cycleFrames) % cycleFrames);
      return true;
    }
    if (walking || Math.abs(error) > 0.006) return true;

    // Set the last lifted pair of feet down before switching to the stationary photograph.
    const planted = Math.round(phase * 2) / 2;
    if (shownPose && Math.abs(planted - phase) > 0.5 / cycleFrames) {
      phase = approach(phase, planted, dt);
      showPose(1 + Math.round(phase * cycleFrames) % cycleFrames);
      return true;
    }
    phase = 0;
    showPose(0);
    return false;
  }

  function animate(now) {
    // Limit catch-up after a stall; short substeps also keep turning consistent across refresh rates.
    const elapsed = clamp((now - lastTime) / 1000, 0, 0.064);
    lastTime = now;
    const ticks = Math.max(1, Math.ceil(elapsed * 120));
    let active = true;
    for (let i = 0; i < ticks && active; i++) active = advance(elapsed / ticks);
    paint();
    frame = active ? requestAnimationFrame(animate) : 0;
  }

  function walkTo(event) {
    if (!allowsMotion.matches) return;
    if (inputType === event.pointerType && pointerX === event.clientX && pointerY === event.clientY) return;
    if (!mascot.classList.contains('tracking')) {
      const rect = mascot.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      x = rect.left + width / 2;
      y = rect.top + height / 2;
      paint();
      mascot.classList.add('tracking');
    }
    inputType = event.pointerType;
    mascot.classList.toggle('tap-target', inputType === 'touch');
    pointerX = event.clientX;
    pointerY = event.clientY;
    const dx = pointerX - x, dy = pointerY - y;
    const distance = Math.hypot(dx, dy);
    const stopShort = inputType === 'touch' ? 0 : width / 2 + 12;
    const run = distance ? Math.max(0, 1 - stopShort / distance) : 0;
    // Keep room for the entire rotating silhouette, including when a pointer rests at a corner.
    const radius = Math.hypot(width, height) / 2 + margin;
    goalX = clamp(x + dx * run, radius, innerWidth - radius);
    goalY = clamp(y + dy * run, radius, innerHeight - radius);
    if (!frame) {
      lastTime = performance.now();
      frame = requestAnimationFrame(animate);
    }
  }

  // Observe taps without capturing the pointer or cancelling native scrolling and link activation.
  const observe = { capture: true, passive: true };
  const cancelTap = () => { tap = null; };
  function withinTap(event) {
    return tap && tap.id === event.pointerId &&
      Math.hypot(event.clientX - tap.x, event.clientY - tap.y) <= tapSlop;
  }
  window.addEventListener('pointerdown', event => {
    cancelTap();
    if (event.pointerType === 'touch' && event.isPrimary && allowsMotion.matches) {
      tap = { id: event.pointerId, x: event.clientX, y: event.clientY, time: event.timeStamp };
    } else if (event.pointerType === 'pen') {
      park();
    }
  }, observe);
  window.addEventListener('pointermove', event => {
    if (event.pointerType === 'mouse' && hasMouse.matches) walkTo(event);
    if (event.pointerType === 'touch' && !withinTap(event)) cancelTap();
  }, observe);
  window.addEventListener('pointerup', event => {
    if (event.pointerType === 'touch' && withinTap(event) && event.timeStamp - tap.time <= tapMaxTime) {
      walkTo(event);
    }
    cancelTap();
  }, observe);
  window.addEventListener('pointercancel', cancelTap, observe);
  window.addEventListener('scroll', cancelTap, observe);
  window.addEventListener('contextmenu', cancelTap, observe);
  document.documentElement.addEventListener('pointerleave', event => {
    if (event.pointerType === 'mouse' && inputType === 'mouse') park();
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) park(); });
  window.addEventListener('resize', park);
  window.addEventListener('blur', park);
  allowsMotion.addEventListener('change', park);
  hasMouse.addEventListener('change', () => { if (inputType === 'mouse') park(); });
})();
