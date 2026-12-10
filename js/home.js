/* =========================================================
   Glassbox: home page script
   1. Hero "lens": a dot field that turns into a connected
      network wherever your cursor (or finger) is, as if you
      were looking through glass at the model inside.
   2. Black box / glass box toggle in the pipeline section.
   ========================================================= */
(function () {
  "use strict";

  function hero() {
    var canvas = document.getElementById("hero-canvas");
    if (!canvas) return;
    var ctx = canvas.getContext("2d");
    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var dots = [], w, h, dpr, gap = 26, cols = 1;
    // The lens starts in the middle and drifts on its own until the user moves the pointer.
    var lens = { x: 0, y: 0, tx: 0, ty: 0, r: 170, auto: true };
    var t0 = performance.now(), running = true;
    // The dots outside the lens never change, so they are drawn once onto an
    // offscreen canvas and copied in each frame. Only the ~100 dots inside the
    // lens are redrawn, which keeps the animation smooth.
    var field = document.createElement("canvas"), fctx = field.getContext("2d");

    function build() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      gap = w < 600 ? 22 : 26;
      lens.r = w < 600 ? 120 : 170;
      dots = [];
      for (var y = gap / 2; y < h; y += gap) {
        for (var x = gap / 2; x < w; x += gap) {
          // Each dot has a small random offset so the network looks organic.
          dots.push({ x: x, y: y, ox: (Math.random() - 0.5) * 10, oy: (Math.random() - 0.5) * 10, p: Math.random() * 6.28 });
        }
        if (y === gap / 2) cols = dots.length; // dots per row
      }
      if (lens.auto) { lens.x = lens.tx = w / 2; lens.y = lens.ty = h * 0.45; }
      field.width = w * dpr; field.height = h * dpr;
      fctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      for (var i = 0; i < dots.length; i++) {
        var fadeY = Math.min(1, Math.max(0.15, 1 - (dots[i].y / h - 0.55) * 1.6));
        fctx.fillStyle = "rgba(13,15,16," + (0.12 * fadeY).toFixed(3) + ")";
        fctx.fillRect(dots[i].x - 1, dots[i].y - 1, 2, 2);
      }
    }

    function frame(now) {
      if (!running) return;
      var t = (now - t0) / 1000;
      if (lens.auto && !reduce) {
        lens.tx = w / 2 + Math.cos(t * 0.35) * w * 0.28;
        lens.ty = h * 0.5 + Math.sin(t * 0.5) * h * 0.22;
      }
      lens.x += (lens.tx - lens.x) * 0.08;
      lens.y += (lens.ty - lens.y) * 0.08;
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(field, 0, 0, w, h);

      // Only dots near the lens need work: skip whole rows above and below it.
      var inside = [];
      var r0 = Math.max(0, Math.floor((lens.y - lens.r) / gap) - 1);
      var r1 = Math.ceil((lens.y + lens.r) / gap) + 1;
      for (var i = r0 * cols; i < Math.min(dots.length, r1 * cols); i++) {
        var d = dots[i];
        var dx = d.x - lens.x, dy = d.y - lens.y;
        var dist = Math.sqrt(dx * dx + dy * dy);
        var k = Math.max(0, 1 - dist / lens.r); // 1 at the center of the lens, 0 outside
        if (k > 0) {
          var px = d.x + d.ox * k, py = d.y + d.oy * k + Math.sin(t * 1.5 + d.p) * 2 * k;
          inside.push({ x: px, y: py, k: k });
          ctx.fillStyle = "rgba(11,110,121," + (0.25 + k * 0.75).toFixed(2) + ")";
          ctx.beginPath(); ctx.arc(px, py, 1.25 + k * 1.75, 0, 6.283); ctx.fill();
        }
      }
      // Connect nearby dots inside the lens: the "network" becomes visible.
      // Lines are grouped into 6 brightness levels so each level is one draw call.
      ctx.lineWidth = 1;
      var BUCKETS = 6, paths = [];
      for (var q = 0; q < BUCKETS; q++) paths.push(new Path2D());
      for (var a = 0; a < inside.length; a++) {
        for (var b = a + 1; b < inside.length; b++) {
          var A = inside[a], B = inside[b];
          var ddx = A.x - B.x, ddy = A.y - B.y;
          if (ddx * ddx + ddy * ddy < gap * gap * 2.2) {
            var lvl = Math.min(BUCKETS - 1, Math.floor(Math.min(A.k, B.k) * BUCKETS));
            paths[lvl].moveTo(A.x, A.y); paths[lvl].lineTo(B.x, B.y);
          }
        }
      }
      for (q = 0; q < BUCKETS; q++) {
        ctx.strokeStyle = "rgba(11,110,121," + (((q + 0.5) / BUCKETS) * 0.55).toFixed(3) + ")";
        ctx.stroke(paths[q]);
      }
      // Lens ring
      ctx.strokeStyle = "rgba(11,110,121,0.35)";
      ctx.setLineDash([3, 6]);
      ctx.beginPath(); ctx.arc(lens.x, lens.y, lens.r, 0, 6.283); ctx.stroke();
      ctx.setLineDash([]);
      if (!reduce) requestAnimationFrame(frame);
    }

    function move(e) {
      var r = canvas.getBoundingClientRect();
      var p = e.touches ? e.touches[0] : e;
      lens.auto = false;
      lens.tx = p.clientX - r.left; lens.ty = p.clientY - r.top;
      if (reduce) requestAnimationFrame(frame);
    }
    var section = canvas.parentElement;
    section.addEventListener("pointermove", move);
    section.addEventListener("pointerleave", function () { lens.auto = true; });

    build();
    window.addEventListener("resize", function () { build(); if (reduce) requestAnimationFrame(frame); });
    // Pause the animation when the hero is scrolled out of view (saves battery).
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (en) {
        var was = running; running = en[0].isIntersecting;
        if (running && !was && !reduce) requestAnimationFrame(frame);
      }).observe(canvas);
    }
    requestAnimationFrame(frame);
  }

  function boxToggle() {
    var btn = document.getElementById("bb-toggle");
    var node = document.getElementById("model-node");
    if (!btn || !node) return;
    btn.addEventListener("click", function () {
      var glass = node.classList.contains("is-black");
      node.classList.toggle("is-black", !glass);
      btn.setAttribute("aria-pressed", glass ? "true" : "false");
      btn.textContent = glass ? "Back to black box" : "Make it a glass box";
      document.getElementById("model-title").textContent = glass ? "Patterns (glass box)" : "??? (black box)";
      document.getElementById("model-desc").textContent = glass
        ? "Billions of numbers, called weights, tuned during training to spot patterns. No understanding, just very good statistics."
        : "Something happens in here. You just have to trust it.";
    });
  }

  document.addEventListener("DOMContentLoaded", function () { hero(); boxToggle(); });
})();
