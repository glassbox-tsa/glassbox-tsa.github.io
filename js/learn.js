/* =========================================================
   Glassbox: Module 1 (How AI Works) script
   1. Train-a-model demo: k-nearest-neighbors classifier on a canvas
   2. Next-word predictor demo: probabilities + temperature
   3. Module 1 knowledge check (uses GB.quiz from main.js)
   ========================================================= */
(function () {
  "use strict";

  /* ---------- 1. Train a model (k-nearest neighbors) ----------
     Each example is {x, y, c} with x,y from 0 to 1 and c = class 0 or 1.
     To predict a spot, find the k closest examples and take a vote. */
  function trainDemo() {
    var canvas = document.getElementById("train-canvas");
    if (!canvas) return;
    var ctx = canvas.getContext("2d");
    var W = canvas.width, H = canvas.height;
    var points = [], current = 0, K = 3;
    var COLORS = [[11, 110, 121], [194, 87, 12]];

    function predict(x, y) {
      // Distance to every example, sorted nearest first.
      var d = points.map(function (p) { return { c: p.c, d: (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y) }; });
      d.sort(function (a, b) { return a.d - b.d; });
      var k = Math.min(K, d.length), votes = [0, 0];
      for (var i = 0; i < k; i++) votes[d[i].c]++;
      return { c: votes[1] > votes[0] ? 1 : 0, conf: Math.max(votes[0], votes[1]) / k };
    }

    function draw() {
      ctx.clearRect(0, 0, W, H);
      var hasA = points.some(function (p) { return p.c === 0; });
      var hasB = points.some(function (p) { return p.c === 1; });
      // Shade the background in blocks with the model's prediction.
      if (hasA || hasB) {
        var cell = 12;
        for (var y = 0; y < H; y += cell) {
          for (var x = 0; x < W; x += cell) {
            var p = predict((x + cell / 2) / W, (y + cell / 2) / H);
            var c = COLORS[p.c];
            ctx.fillStyle = "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + (0.1 + p.conf * 0.12).toFixed(3) + ")";
            ctx.fillRect(x, y, cell, cell);
          }
        }
      }
      // Light grid for the "instrument" look.
      ctx.strokeStyle = "rgba(13,15,16,0.06)";
      ctx.lineWidth = 1;
      for (var g = 0; g <= W; g += 48) {
        ctx.beginPath(); ctx.moveTo(g + 0.5, 0); ctx.lineTo(g + 0.5, H); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, g + 0.5); ctx.lineTo(W, g + 0.5); ctx.stroke();
      }
      // Examples: teal circles and orange squares (shape + color, so it works for color-blind users).
      points.forEach(function (p) {
        var c = COLORS[p.c], px = p.x * W, py = p.y * H;
        ctx.fillStyle = "rgb(" + c.join(",") + ")";
        ctx.strokeStyle = "#fff"; ctx.lineWidth = 2;
        ctx.beginPath();
        if (p.c === 0) ctx.arc(px, py, 8, 0, 6.283); else ctx.rect(px - 7.5, py - 7.5, 15, 15);
        ctx.fill(); ctx.stroke();
      });
      if (!points.length) {
        ctx.fillStyle = "rgba(13,15,16,0.45)";
        ctx.font = "600 16px Manrope, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("Click or tap to add training examples", W / 2, H / 2);
      }
      update();
    }

    function update() {
      var a = points.filter(function (p) { return p.c === 0; }).length;
      var b = points.length - a;
      document.getElementById("cnt-a").textContent = a;
      document.getElementById("cnt-b").textContent = b;
      var msg = document.getElementById("train-msg");
      if (a >= 5 && b >= 5) {
        msg.textContent = "Model trained. The shading shows its rules. Add more examples and watch the borders move.";
        GB.award("m1-d-train", "Trained your first model");
      } else if (a && b && (a < 3 || b < 3)) {
        msg.textContent = "Lopsided data: one color has very few examples, so the model mostly ignores it.";
      } else {
        msg.textContent = "Add at least 5 of each color to train the model.";
      }
    }

    // Two examples closer than this (as a fraction of the board) would sit on
    // top of each other, so the count would not match the dots you can see.
    var MIN_GAP = 0.04;
    function tooClose(x, y) {
      return points.some(function (p) { return (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y) < MIN_GAP * MIN_GAP; });
    }
    canvas.addEventListener("click", function (e) {
      var r = canvas.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      if (x < 0 || x > 1 || y < 0 || y > 1 || tooClose(x, y)) return; // ignore double-clicks on the same spot
      points.push({ x: x, y: y, c: current });
      draw();
    });
    document.querySelectorAll(".class-pick button").forEach(function (b) {
      b.addEventListener("click", function () {
        current = +b.getAttribute("data-class");
        document.querySelectorAll(".class-pick button").forEach(function (o) { o.setAttribute("aria-pressed", o === b ? "true" : "false"); });
      });
    });

    // Presets: two clusters, either balanced or with orange nearly missing.
    function cluster(cx, cy, n, c, spread) {
      // Place n separate examples, retrying any spot that would overlap another.
      for (var i = 0, tries = 0; i < n && tries < 500; tries++) {
        var ang = Math.random() * 6.283, rad = Math.sqrt(Math.random()) * spread;
        var x = cx + Math.cos(ang) * rad, y = cy + Math.sin(ang) * rad;
        if (x < 0.03 || x > 0.97 || y < 0.03 || y > 0.97 || tooClose(x, y)) continue;
        points.push({ x: x, y: y, c: c }); i++;
      }
    }
    document.getElementById("preset-balanced").addEventListener("click", function () {
      points = []; cluster(0.3, 0.35, 9, 0, 0.18); cluster(0.7, 0.65, 9, 1, 0.18); draw();
    });
    document.getElementById("preset-skewed").addEventListener("click", function () {
      points = []; cluster(0.32, 0.4, 16, 0, 0.26); cluster(0.72, 0.68, 2, 1, 0.08);
      // A few teal examples near the orange area: the minority gets outvoted.
      cluster(0.62, 0.78, 3, 0, 0.08); draw();
    });
    document.getElementById("train-clear").addEventListener("click", function () { points = []; draw(); });
    draw();
  }

  /* ---------- 2. Next-word predictor ----------
     NEXT maps the last word to possible next words with base probabilities.
     Temperature reshapes them: p^(1/T), then normalize. */
  var STARTS = {
    cat: ["The", "cat", "sat", "on", "the"],
    hw: ["For", "homework", "tonight,", "I", "need", "to"],
    tx: ["The", "capital", "of", "Texas", "is"]
  };
  var NEXT = {
    "the": [["mat", 41], ["floor", 22], ["couch", 18], ["keyboard", 12], ["moon", 7]],
    "mat": [[".", 38], ["and", 27], ["all", 15], ["quietly", 12], ["because", 8]],
    "floor": [[".", 38], ["and", 27], ["all", 15], ["quietly", 12], ["because", 8]],
    "couch": [[".", 38], ["and", 27], ["all", 15], ["quietly", 12], ["because", 8]],
    "keyboard": [[".", 30], ["and", 34], ["again", 20], ["because", 16]],
    "moon": [[".", 30], ["and", 25], ["somehow", 30], ["because", 15]],
    "and": [["purred", 38], ["slept", 30], ["stared", 22], ["sang", 10]],
    "all": [["day", 68], ["night", 24], ["week", 8]],
    "quietly": [[".", 60], ["and", 30], ["again", 10]],
    "because": [["it", 52], ["the", 28], ["nobody", 20]],
    "it": [["was", 55], ["wanted", 30], ["could", 15]],
    "to": [["finish", 34], ["read", 24], ["study", 20], ["write", 14], ["nap", 8]],
    "finish": [["my", 55], ["the", 35], ["everything", 10]],
    "read": [["chapter", 44], ["my", 30], ["the", 26]],
    "study": [["for", 50], ["my", 30], ["chemistry", 20]],
    "write": [["my", 48], ["an", 36], ["the", 16]],
    "nap": [["first", 55], [".", 35], ["forever", 10]],
    "my": [["essay", 38], ["notes", 26], ["project", 22], ["lab", 14]],
    "an": [["essay", 62], ["outline", 30], ["email", 8]],
    "for": [["my", 40], ["the", 38], ["a", 22]],
    "a": [["test", 60], ["quiz", 35], ["while", 5]],
    "is": [["Austin", 92], ["Houston", 4], ["Dallas", 2], ["El Paso", 2]],
    "Austin": [[".", 88], [",", 12]],
    "Houston": [[".", 80], [",", 20]],
    "Dallas": [[".", 80], [",", 20]],
    "El Paso": [[".", 80], [",", 20]]
  };
  var FALLBACK = [[".", 60], ["today", 25], ["again", 15]];
  var WRONG_CAPITALS = { "Houston": 1, "Dallas": 1, "El Paso": 1 };

  function tokenDemo() {
    var sel = document.getElementById("tok-start");
    if (!sel) return;
    var temp = document.getElementById("temp"), tempOut = document.getElementById("temp-out");
    var sentenceEl = document.getElementById("tok-sentence"), listEl = document.getElementById("tok-list");
    var note = document.getElementById("tok-note");
    var words = [], added = 0, finished = false, pending = false;

    function options() {
      var last = words[words.length - 1];
      var base = NEXT[last] || NEXT[last && last.toLowerCase()] || FALLBACK;
      var T = parseFloat(temp.value);
      var shaped = base.map(function (o) { return [o[0], Math.pow(o[1], 1 / T)]; });
      var sum = shaped.reduce(function (s, o) { return s + o[1]; }, 0);
      return shaped.map(function (o) { return { w: o[0], p: o[1] / sum }; });
    }

    function render() {
      sentenceEl.innerHTML = "";
      words.forEach(function (w, i) {
        var s = document.createElement("span");
        if (i >= words.length - added) s.className = "tok";
        s.textContent = w;
        sentenceEl.appendChild(s);
        sentenceEl.appendChild(document.createTextNode(" "));
      });
      if (!finished) { var c = document.createElement("span"); c.className = "cursor"; c.setAttribute("aria-hidden", "true"); sentenceEl.appendChild(c); }
      listEl.innerHTML = "";
      if (finished) return;
      options().forEach(function (o) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "prob-item";
        b.setAttribute("data-w", o.w);
        b.innerHTML = '<span class="w"></span><span class="bar"><span style="width:' + (o.p * 100).toFixed(1) + '%"></span></span><span class="pct">' + (o.p * 100).toFixed(0) + "%</span>";
        b.querySelector(".w").textContent = o.w === "." ? ". (end)" : o.w;
        b.setAttribute("aria-label", (o.w === "." ? "end the sentence" : o.w) + ", " + (o.p * 100).toFixed(0) + " percent");
        b.addEventListener("click", function () { if (!pending) pick(o.w); });
        listEl.appendChild(b);
      });
    }

    function pick(w) {
      if (finished) return;
      if (w === "." || w === ",") {
        words[words.length - 1] += w;
        if (w === ".") finished = true;
      } else {
        words.push(w); added++;
      }
      if (WRONG_CAPITALS[w]) {
        note.innerHTML = "<strong>That was a hallucination.</strong> The capital of Texas is Austin. At high temperature, an unlikely (and false) word got picked, and it reads just as confidently as the truth.";
      } else if (finished) {
        note.textContent = "Sentence finished. Every word was chosen by probability, not by checking facts. Try another prompt or a different temperature.";
      }
      if (added >= 6) finished = true;
      if (finished) GB.award("m1-d-tokens", "Generated text one token at a time");
      render();
    }

    function auto() {
      if (finished || pending) return; // one auto-pick at a time
      var opts = options(), r = Math.random(), acc = 0;
      for (var i = 0; i < opts.length; i++) {
        acc += opts[i].p;
        if (r <= acc) { flash(opts[i].w); return; }
      }
      flash(opts[opts.length - 1].w);
    }
    function flash(w) {
      var btn = listEl.querySelector('[data-w="' + w.replace(/"/g, "") + '"]');
      if (btn) btn.classList.add("picked");
      pending = true;
      setTimeout(function () { pending = false; pick(w); }, 280);
    }

    function start() {
      words = STARTS[sel.value].slice(); added = 0; finished = false; pending = false;
      note.innerHTML = "Keep picking words until the sentence ends to complete this demo. Then try &ldquo;The capital of Texas is&rdquo; at temperature 2.0 a few times.";
      render();
    }

    sel.addEventListener("change", start);
    temp.addEventListener("input", function () { tempOut.textContent = parseFloat(temp.value).toFixed(1); render(); });
    document.getElementById("tok-auto").addEventListener("click", auto);
    document.getElementById("tok-reset").addEventListener("click", start);
    start();
  }

  /* ---------- 3. Knowledge check ---------- */
  var QUESTIONS = [
    { q: "What is the main difference between machine learning and traditional programming?",
      options: ["Machine learning runs faster on computers", "In machine learning, the computer finds its own rules from examples", "Machine learning does not need any data", "Traditional programs can only do math"],
      answer: 1, explain: "Traditional programs follow rules a person writes. Machine learning models work out their own rules from patterns in training data." },
    { q: "A large language model writes its answer by&hellip;",
      options: ["Looking up the answer in a database of facts", "Copying a matching web page", "Repeatedly predicting a likely next token", "Asking a human expert in real time"],
      answer: 2, explain: "An LLM predicts one token at a time based on probabilities learned from its training text, then repeats the loop." },
    { q: "Why do AI chatbots sometimes &ldquo;hallucinate&rdquo; fake facts or citations?",
      options: ["They are programmed to lie", "They choose likely-sounding words, not verified facts", "Their internet connection drops", "Only old chatbots hallucinate"],
      answer: 1, explain: "A fake citation looks like real citations in the training data, so it is a likely sequence of tokens. The model has no built-in fact check." },
    { q: "In the training demo, why did lopsided data make the model paint almost everything teal?",
      options: ["Teal is the default color", "The model had too few orange examples to learn that group", "The algorithm is broken", "Orange examples are harder to click"],
      answer: 1, explain: "With only a few orange examples, teal neighbors outvote them. Missing or underrepresented data leads to biased predictions." },
    { q: "Which statement about AI bias is accurate?",
      options: ["AI is always neutral because it is math", "Bias only happens if a programmer adds it on purpose", "AI can learn unfair patterns from the data it was trained on", "Bias only affects image generators"],
      answer: 2, explain: "Bias often comes from training data. Studies like Gender Shades showed much higher error rates for groups that were underrepresented in the data." }
  ];

  document.addEventListener("DOMContentLoaded", function () {
    trainDemo();
    tokenDemo();
    GB.quiz(document.getElementById("quiz-m1"), 1, QUESTIONS);
    document.addEventListener("gb:reset", function () { /* demos keep their state; only progress resets */ });
  });
})();
