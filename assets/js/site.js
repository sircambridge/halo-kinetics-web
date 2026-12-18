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

  // Buy now placeholders
  var dialog = document.getElementById('buy-dialog');
  document.querySelectorAll('[data-buy]').forEach(function (b) {
    b.addEventListener('click', function () { dialog.showModal(); });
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
  function step(dt) {
    if (held === null) { body += speed * dt; speed *= Math.exp(-dt * 1.6); }
    if (mode === 'follow') lightSpeed = speed;
    else if (mode === 'reverse') lightSpeed = -2 * speed;
    else if (mode === 'drift') lightSpeed = 1.1;
    else if (Math.abs(speed) > Math.abs(lightSpeed) || speed * lightSpeed < -0.5) lightSpeed = speed;
    else lightSpeed *= Math.exp(-dt * 0.35);
    light += lightSpeed * dt;
  }
  function frame(t) {
    var dt = Math.min(0.05, (t - last) / 1000 || 0); last = t;
    if (visible) {
      if (held !== null && t - held.t > 60) speed = 0;
      step(dt); draw();
    }
    requestAnimationFrame(frame);
  }
  function angle(e) { var r = cv.getBoundingClientRect(); return Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2); }
  cv.addEventListener('pointerdown', function (e) { cv.setPointerCapture(e.pointerId); held = { a: angle(e), t: performance.now() }; speed = 0; });
  cv.addEventListener('pointermove', function (e) {
    if (held === null) return;
    var a = angle(e), now = performance.now(), d = a - held.a;
    d -= TAU * Math.round(d / TAU);
    var dt = Math.max(0.004, (now - held.t) / 1000);
    speed = speed * 0.6 + Math.max(-25, Math.min(25, d / dt)) * 0.4; body += d; held = { a: a, t: now };
  });
  ['pointerup', 'pointercancel'].forEach(function (n) { cv.addEventListener(n, function () { held = null; }); });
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
  if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { visible = es[0].isIntersecting; }).observe(cv);
  draw(); requestAnimationFrame(frame);
})();
