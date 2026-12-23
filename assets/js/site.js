(function () {
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Clips load and play only while on screen. With reduced motion they wait for the visitor.
  var clips = document.querySelectorAll('video.clip');
  if (still || !('IntersectionObserver' in window)) {
    clips.forEach(function (v) { v.controls = true; });
  } else {
    var seen = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) { var p = e.target.play(); if (p) p.catch(function () { e.target.controls = true; }); }
        else e.target.pause();
      });
    }, { threshold: 0.2 });
    clips.forEach(function (v) { seen.observe(v); });
  }

  // Waitlist: until waitlist_url is set, say so and send nothing
  var wait = document.querySelector('.waitlist[data-closed]');
  if (wait) wait.addEventListener('submit', function (e) {
    e.preventDefault();
    wait.querySelector('.wl-status').textContent = "The waitlist isn't open yet, so your email was not sent.";
  });

  // Patent drawings open larger; without this script the links open the picture itself
  var zoom = document.getElementById('zoom');
  document.querySelectorAll('[data-zoom]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault();
      var to = zoom.querySelector('img'); to.src = a.href; to.alt = a.querySelector('img').alt;
      zoom.showModal();
    });
  });
  zoom.addEventListener('click', function (e) { if (e.target.tagName !== 'BUTTON') zoom.close(); });

  // Interactive ring: 74 LEDs, three bands
  var cv = document.getElementById('ring');
  if (!cv) return;
  var g = cv.getContext('2d'), TAU = Math.PI * 2, N = 74;
  var body = 0, light = 0, speed = 0, lightSpeed = 0, mode = 'follow', held = null, visible = true, last = 0;
  var cols = [[3, 128, 239], [150, 40, 255], [255, 45, 140]];

  function led(i) {
    var a = ((i / N - light / TAU) % 1 + 1) % 1 * 3, k = Math.floor(a) % 3, f = a - Math.floor(a);
    var lit = f < 0.68 ? Math.min(1, f / 0.14, (0.68 - f) / 0.14) : 0;
    return [cols[k], lit];
  }
  function draw() {
    var C = 450, R = 350;
    g.clearRect(0, 0, 900, 900);
    g.save(); g.translate(C, C);
    g.globalCompositeOperation = 'lighter';
    for (var i = 0; i < N; i++) {
      var l = led(i); if (!l[1]) continue;
      var a = i / N * TAU + body, x = Math.cos(a) * R, y = Math.sin(a) * R, c = l[0].join(',');
      var gr = g.createRadialGradient(x, y, 4, x, y, 95);
      gr.addColorStop(0, 'rgba(' + c + ',' + 0.42 * l[1] + ')'); gr.addColorStop(1, 'rgba(' + c + ',0)');
      g.fillStyle = gr; g.fillRect(x - 95, y - 95, 190, 190);
    }
    g.globalCompositeOperation = 'source-over';
    var sh = g.createRadialGradient(-60, -90, 150, 0, 0, 345);
    sh.addColorStop(0, '#c9d0dc'); sh.addColorStop(.6, '#959fb1'); sh.addColorStop(1, '#5f687a');
    g.beginPath(); g.arc(0, 0, 340, 0, TAU); g.arc(0, 0, 205, 0, TAU, true); g.fillStyle = sh; g.fill();
    g.rotate(body);
    g.fillStyle = 'rgba(40,46,58,.5)';
    for (var d = 0; d < 60; d++) { var da = d / 60 * TAU, dr = 250 + (d % 6) * 12; g.beginPath(); g.arc(Math.cos(da) * dr, Math.sin(da) * dr, 2.6, 0, TAU); g.fill(); }
    g.lineWidth = 13;
    for (i = 0; i < N; i++) {
      l = led(i); a = i / N * TAU;
      g.strokeStyle = l[1] ? 'rgb(' + l[0].map(function (v) { return Math.round(v + (255 - v) * 0.45 * l[1]); }).join(',') + ')' : '#1b1f27';
      g.globalAlpha = l[1] ? 0.3 + 0.7 * l[1] : 1;
      g.beginPath(); g.arc(0, 0, 347, a - TAU / N * .42, a + TAU / N * .42); g.stroke();
    }
    g.restore();
  }

  // Bounce and tilt, with the same values as the phone app. Springs run in 4 ms steps to stay steady.
  // pull: towards the finger, px. lean: degrees about the screen's x and y axes. twist: phone's turn, rad/s.
  var pull = [0, 0], shift = [0, 0], shiftV = [0, 0], lean = [0, 0], leanV = [0, 0], twist = 0, from = null;
  var MAX_PULL = 14, MAX_LEAN = 40, SLIDE = 0.045;
  var phone = { on: false, seen: 0, pitch: 0, yaw: 0, twist: 0 }; // degrees per second, screen axes

  function readMotion(e) {
    var r = e.rotationRate; if (!r || r.alpha === null || r.gamma === null) return;
    // alpha, beta and gamma turn about the phone's own x, y and z. Held sideways, x and y swap places on screen.
    var o = screen.orientation ? screen.orientation.angle : window.orientation || 0, q = o * Math.PI / 180;
    var quiet = function (v) { return Math.abs(v) < 3 ? 0 : v; }; // a phone lying still reads a little noise
    phone.pitch = quiet(r.alpha * Math.cos(q) - r.beta * Math.sin(q));
    phone.yaw = quiet(r.alpha * Math.sin(q) + r.beta * Math.cos(q));
    phone.twist = quiet(-r.gamma); // clockwise on screen is positive, like a finger spin
    phone.seen = performance.now();
  }
  function phoneRate() { return (phone.twist - phone.yaw / 2) * Math.PI / 180; } // as the ring's firmware: gz + gy/2
  function springs(dt, now) {
    if (phone.seen && now - phone.seen > 250) phone.pitch = phone.yaw = phone.twist = 0; // readings stopped
    var want = still || held !== null ? 0 : phone.twist * Math.PI / 180;
    var rising = Math.abs(want) > Math.abs(twist) || want * twist < 0;
    twist = held !== null ? 0 : twist + (want - twist) * (1 - Math.exp(-(rising ? 14 : 3) * dt));
    body += twist * dt;
    if (still) return;
    var push = [-phone.pitch * 1.8, phone.yaw * 1.8];
    for (var t = dt; t > 0; t -= 0.004) {
      var h = Math.min(t, 0.004);
      for (var i = 0; i < 2; i++) {
        shiftV[i] += ((pull[i] - shift[i]) * 320 - shiftV[i] * 13) * h; shift[i] += shiftV[i] * h;
        leanV[i] += (-lean[i] * 45 - leanV[i] * 7) * h; lean[i] += (leanV[i] + push[i]) * h;
      }
    }
    var w = cv.offsetWidth, x = ease(lean[0]), y = ease(lean[1]);
    var rest = Math.abs(shift[0]) + Math.abs(shift[1]) < 0.05 && Math.abs(x) + Math.abs(y) < 0.001;
    cv.style.transform = rest ? '' : 'perspective(' + 1.5 * w + 'px) translate(' + (shift[0] + y * SLIDE * w).toFixed(2) + 'px,' +
      (shift[1] - x * SLIDE * w).toFixed(2) + 'px) rotateX(' + (-x * MAX_LEAN).toFixed(2) + 'deg) rotateY(' + (-y * MAX_LEAN).toFixed(2) + 'deg)';
  }
  function ease(deg) { return 2 / (1 + Math.exp(-2 * deg / MAX_LEAN)) - 1; } // -1 to 1, softer near the ends

  function step(dt) {
    if (held === null) { body += speed * dt; speed *= Math.exp(-dt * 1.6); }
    var turn = speed + phoneRate();
    if (mode === 'follow') lightSpeed = turn;
    else if (mode === 'reverse') lightSpeed = -2 * turn;
    else if (mode === 'drift') lightSpeed = 1.1;
    else if (Math.abs(turn) > Math.abs(lightSpeed) || turn * lightSpeed < -0.5) lightSpeed = turn;
    else lightSpeed *= Math.exp(-dt * 0.35);
    light += lightSpeed * dt;
  }
  function frame(t) {
    var dt = Math.min(0.05, (t - last) / 1000 || 0); last = t;
    if (visible) {
      if (held !== null && t - held.t > 60) speed = 0;
      springs(dt, t); step(dt); draw();
    }
    requestAnimationFrame(frame);
  }
  function angle(e) { var r = cv.parentNode.getBoundingClientRect(); return Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2); }
  cv.addEventListener('pointerdown', function (e) { cv.setPointerCapture(e.pointerId); held = { a: angle(e), t: performance.now() }; from = [e.clientX, e.clientY]; speed = 0; });
  cv.addEventListener('pointermove', function (e) {
    if (held === null) return;
    var a = angle(e), now = performance.now(), d = a - held.a;
    d -= TAU * Math.round(d / TAU);
    var dt = Math.max(0.004, (now - held.t) / 1000);
    speed = speed * 0.6 + Math.max(-25, Math.min(25, d / dt)) * 0.4; body += d; held = { a: a, t: now };
    var x = e.clientX - from[0], y = e.clientY - from[1], k = MAX_PULL / (Math.hypot(x, y) + 60); // stiffer the further it goes
    pull = [x * k, y * k];
  });
  ['pointerup', 'pointercancel'].forEach(function (n) { cv.addEventListener(n, function () { held = null; pull = [0, 0]; }); });
  cv.addEventListener('keydown', function (e) {
    var k = { ArrowRight: 5, ArrowLeft: -5 }[e.key]; if (!k) return;
    e.preventDefault(); speed += k;
  });
  document.querySelectorAll('[data-mode]').forEach(function (b) {
    b.addEventListener('click', function () {
      mode = b.dataset.mode;
      document.querySelectorAll('[data-mode]').forEach(function (o) { o.setAttribute('aria-pressed', o === b); });
      if (mode !== 'drift' && Math.abs(speed) < 3 && !still) speed = 7;
    });
  });

  // Phone motion: only on touch devices, and only after a tap, which iPhones require before they ask.
  var mb = document.getElementById('motion'), say = document.getElementById('motion-status');
  if (window.DeviceMotionEvent && window.isSecureContext && matchMedia('(pointer: coarse)').matches) mb.parentNode.hidden = false;
  function motionOff(msg) {
    phone.on = false; phone.seen = phone.pitch = phone.yaw = phone.twist = 0;
    window.removeEventListener('devicemotion', readMotion);
    mb.textContent = "Use my phone's motion"; say.textContent = msg || '';
  }
  mb.addEventListener('click', function () {
    if (phone.on) return motionOff();
    var ask = DeviceMotionEvent.requestPermission ? DeviceMotionEvent.requestPermission() : Promise.resolve('granted');
    ask.then(function (a) {
      if (a !== 'granted') return motionOff('Motion is off for this site. You can still spin the ring with your finger.');
      if (phone.on) return;
      phone.on = true; window.addEventListener('devicemotion', readMotion);
      mb.textContent = 'Stop using motion'; say.textContent = 'Now twist or tilt your phone.';
      setTimeout(function () {
        if (phone.on && !phone.seen) motionOff('This phone is not sharing its motion. You can still spin the ring with your finger.');
      }, 2500);
    }).catch(function () { motionOff("Your browser didn't allow motion. You can still spin the ring with your finger."); });
  });

  if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { visible = es[0].isIntersecting; }).observe(cv);
  draw(); requestAnimationFrame(frame);
})();
