/* =========================================================
   Glassbox: shared site script (runs on every page)
   1. Progress store (XP, levels, badges, streak) in localStorage
   2. UI: header XP chip, progress drawer, dashboard, toasts
   3. Lesson "mark complete" buttons and side-rail scrollspy
   4. Reusable quiz engine
   5. Page chrome: mobile menu, header shadow, scroll reveals, tabs
   6. Decorative dot-grid canvas for page heroes
   No libraries. Everything is plain JavaScript.
   ========================================================= */
(function () {
  "use strict";
  document.documentElement.classList.remove("no-js");

  /* ---------- 1. Progress store ---------- */
  var KEY = "glassbox-progress-v1";

  // Every activity that earns XP. "kind" decides how it counts toward a module.
  var ACTIVITIES = {
    // Module 1: How AI Works
    "m1-l1": { m: 1, xp: 20, kind: "lesson", name: "What AI is (and isn't)" },
    "m1-l2": { m: 1, xp: 20, kind: "lesson", name: "How machines learn" },
    "m1-l3": { m: 1, xp: 20, kind: "lesson", name: "Tokens and prediction" },
    "m1-l4": { m: 1, xp: 20, kind: "lesson", name: "Hallucinations" },
    "m1-l5": { m: 1, xp: 20, kind: "lesson", name: "Bias in, bias out" },
    "m1-d-train": { m: 1, xp: 30, kind: "demo", name: "Train a Model demo" },
    "m1-d-tokens": { m: 1, xp: 30, kind: "demo", name: "Next-Word Predictor demo" },
    "m1-quiz": { m: 1, xp: 50, kind: "quiz", name: "Module 1 knowledge check" },
    // Module 2: AI Tools and Techniques
    "m2-l1": { m: 2, xp: 20, kind: "lesson", name: "Types of AI tools" },
    "m2-l2": { m: 2, xp: 20, kind: "lesson", name: "Prompting that works" },
    "m2-l3": { m: 2, xp: 20, kind: "lesson", name: "AI by school task" },
    "m2-l4": { m: 2, xp: 20, kind: "lesson", name: "Verify everything" },
    "m2-d-prompt": { m: 2, xp: 30, kind: "demo", name: "Prompt Builder demo" },
    "m2-d-fact": { m: 2, xp: 30, kind: "demo", name: "Fact-Check the AI demo" },
    "m2-quiz": { m: 2, xp: 50, kind: "quiz", name: "Module 2 knowledge check" },
    // Module 3: Using AI Ethically
    "m3-l1": { m: 3, xp: 20, kind: "lesson", name: "Academic integrity" },
    "m3-l2": { m: 3, xp: 20, kind: "lesson", name: "Citing and disclosing AI" },
    "m3-l3": { m: 3, xp: 20, kind: "lesson", name: "Privacy and your data" },
    "m3-l4": { m: 3, xp: 20, kind: "lesson", name: "Fairness and bias" },
    "m3-l5": { m: 3, xp: 20, kind: "lesson", name: "When not to use AI" },
    "m3-d-sort": { m: 3, xp: 30, kind: "demo", name: "Where's the Line? demo" },
    "m3-d-privacy": { m: 3, xp: 30, kind: "demo", name: "Safe to Share? demo" },
    "m3-d-cite": { m: 3, xp: 30, kind: "demo", name: "AI Citation Builder" },
    "m3-quiz": { m: 3, xp: 50, kind: "quiz", name: "Module 3 knowledge check" }
  };
  var QUIZ_BONUS = 10; // XP per correct answer, first time only

  // Levels are named after how see-through the box has become.
  var LEVELS = [
    { min: 0, name: "Black Box" },
    { min: 100, name: "Smoked Glass" },
    { min: 250, name: "Frosted Glass" },
    { min: 400, name: "Tinted Glass" },
    { min: 575, name: "Clear Glass" },
    { min: 750, name: "Glass Box" }
  ];

  var MODULES = {
    1: { title: "How AI Works", url: "learn.html#m1-l1" },
    2: { title: "AI Tools and Techniques", url: "learn.html#m2-l1" },
    3: { title: "Using AI Ethically", url: "learn.html#m3-l1" }
  };

  function blank() {
    return { xp: 0, done: {}, quizBest: {}, quizCorrect: {}, badges: {}, streak: { last: null, count: 0, best: 0 }, unlockAll: false };
  }
  function load() {
    try {
      var s = JSON.parse(localStorage.getItem(KEY));
      if (s && typeof s.xp === "number") {
        var b = blank();
        for (var k in b) if (!(k in s)) s[k] = b[k];
        return s;
      }
    } catch (e) { /* storage blocked or corrupt: start fresh */ }
    return blank();
  }
  var state = load();
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* private mode: progress lasts this visit only */ }
  }

  function levelFor(xp) {
    var i = 0;
    for (var j = 0; j < LEVELS.length; j++) if (xp >= LEVELS[j].min) i = j;
    var next = LEVELS[i + 1];
    var pct = next ? (xp - LEVELS[i].min) / (next.min - LEVELS[i].min) : 1;
    return { index: i, num: i + 1, name: LEVELS[i].name, next: next, pct: Math.max(0, Math.min(1, pct)) };
  }

  // A module's required steps are its lessons and its quiz. Demos are bonus XP.
  function moduleItems(m) {
    return Object.keys(ACTIVITIES).filter(function (id) { return ACTIVITIES[id].m === m && ACTIVITIES[id].kind !== "demo"; });
  }
  function moduleProgress(m) {
    var items = moduleItems(m);
    var done = items.filter(function (id) { return state.done[id]; }).length;
    return { done: done, total: items.length, pct: done / items.length, complete: done === items.length };
  }
  function kindDone(kind) {
    return Object.keys(ACTIVITIES).filter(function (id) { return ACTIVITIES[id].kind === kind && state.done[id]; }).length;
  }

  // Daily streak: counts consecutive calendar days with a visit.
  function dayStr(d) { return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(); }
  (function updateStreak() {
    var today = new Date();
    var t = dayStr(today);
    var y = new Date(today); y.setDate(today.getDate() - 1);
    if (state.streak.last === t) return;
    state.streak.count = state.streak.last === dayStr(y) ? state.streak.count + 1 : 1;
    state.streak.last = t;
    state.streak.best = Math.max(state.streak.best || 0, state.streak.count);
    save();
  })();

  /* Badges: each has an id, a name, how to earn it, an icon, and a test. */
  var BADGES = [
    { id: "first-look", name: "First Look", how: "Complete any lesson", icon: "eye", test: function () { return kindDone("lesson") >= 1; } },
    { id: "pattern", name: "Pattern Spotter", how: "Train a model in Module 1", icon: "dots", test: function () { return !!state.done["m1-d-train"]; } },
    { id: "token", name: "Token Teller", how: "Finish the Next-Word Predictor", icon: "token", test: function () { return !!state.done["m1-d-tokens"]; } },
    { id: "prompt", name: "Prompt Crafter", how: "Build a strong prompt", icon: "spark", test: function () { return !!state.done["m2-d-prompt"]; } },
    { id: "fact", name: "Fact Checker", how: "Catch the AI's mistakes", icon: "check", test: function () { return !!state.done["m2-d-fact"]; } },
    { id: "integrity", name: "Line Keeper", how: "Sort every integrity scenario", icon: "scale", test: function () { return !!state.done["m3-d-sort"]; } },
    { id: "quiz-ace", name: "Perfect Score", how: "Get 100% on any knowledge check", icon: "star", test: function () { return [1, 2, 3].some(function (m) { return state.quizBest[m] === 1; }); } },
    { id: "m1", name: "Model Mechanic", how: "Complete Module 1", icon: "chip", test: function () { return moduleProgress(1).complete; } },
    { id: "m2", name: "Tool Master", how: "Complete Module 2", icon: "wrench", test: function () { return moduleProgress(2).complete; } },
    { id: "m3", name: "Ethics Anchor", how: "Complete Module 3", icon: "shield", test: function () { return moduleProgress(3).complete; } },
    { id: "streak", name: "On a Roll", how: "Visit 3 days in a row", icon: "flame", test: function () { return (state.streak.best || 0) >= 3; } },
    { id: "glassbox", name: "Glass Box", how: "Complete all three modules", icon: "cube", test: function () { return [1, 2, 3].every(function (m) { return moduleProgress(m).complete; }); } }
  ];

  var ICONS = {
    eye: '<path d="M14 32s7-11 18-11 18 11 18 11-7 11-18 11-18-11-18-11z"/><circle cx="32" cy="32" r="5"/>',
    dots: '<circle cx="22" cy="24" r="3"/><circle cx="32" cy="32" r="3"/><circle cx="42" cy="22" r="3"/><circle cx="24" cy="40" r="3"/><circle cx="40" cy="41" r="3"/>',
    token: '<rect x="15" y="25" width="10" height="14" rx="2"/><rect x="27" y="25" width="10" height="14" rx="2"/><rect x="39" y="25" width="10" height="14" rx="2" stroke-dasharray="3 3"/>',
    spark: '<path d="M32 16v10M32 38v10M16 32h10M38 32h10M21 21l6 6M37 37l6 6M43 21l-6 6M27 37l-6 6"/>',
    check: '<circle cx="29" cy="29" r="10"/><path d="M36.5 36.5L46 46M24.5 29l3.5 3.5 6-6.5"/>',
    scale: '<path d="M32 16v32M22 48h20M18 24h28M18 24l-5 11h10zM46 24l-5 11h10z"/>',
    star: '<path d="M32 15l5 11 12 1.5-9 8 2.5 12L32 41.5 21.5 47.5 24 35.5l-9-8L27 26z"/>',
    chip: '<rect x="21" y="21" width="22" height="22" rx="2"/><path d="M27 15v6M37 15v6M27 43v6M37 43v6M15 27h6M15 37h6M43 27h6M43 37h6"/>',
    wrench: '<path d="M40 16a9 9 0 0 0-8 12L17 43l4 4 15-15a9 9 0 0 0 12-8l-5 3-4-1-1-4z"/>',
    shield: '<path d="M32 15l14 5v11c0 9-6 15-14 18-8-3-14-9-14-18V20z"/><path d="M26 32l4 4 8-8"/>',
    flame: '<path d="M32 15c3 7 11 11 11 21a11 11 0 0 1-22 0c0-6 4-8 5-13 2 3 3 5 6 6-1-5-1-9 0-14z"/>',
    cube: '<path d="M32 14l16 9v18l-16 9-16-9V23z"/><path d="M16 23l16 9 16-9M32 32v18"/>'
  };
  function badgeSVG(icon, earned) {
    var gid = "g" + Math.random().toString(36).slice(2, 8);
    return '<svg viewBox="0 0 64 64" aria-hidden="true">' +
      '<defs><linearGradient id="' + gid + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#dff0f1"/><stop offset="1" stop-color="' + (earned ? "#9fe3e9" : "#e5e5e0") + '"/></linearGradient></defs>' +
      '<path d="M32 3l25 14.5v29L32 61 7 46.5v-29z" fill="url(#' + gid + ')" stroke="' + (earned ? "#0b6e79" : "#b9bbb4") + '" stroke-width="2"/>' +
      '<g fill="none" stroke="' + (earned ? "#07525a" : "#8a8e90") + '" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">' + ICONS[icon] + "</g></svg>";
  }

  function checkBadges(silent) {
    BADGES.forEach(function (b) {
      if (!state.badges[b.id] && b.test()) {
        state.badges[b.id] = Date.now();
        if (!silent) toast("Badge unlocked: " + b.name, "✦");
      }
    });
  }

  /* award(): the single place XP is granted. Safe to call twice. */
  function award(id, extraLabel) {
    var a = ACTIVITIES[id];
    if (!a || state.done[id]) return false;
    var before = levelFor(state.xp).index;
    state.done[id] = Date.now();
    state.xp += a.xp;
    toast(extraLabel || a.name, "+" + a.xp + " XP");
    var after = levelFor(state.xp);
    if (after.index > before) setTimeout(function () { toast("Level up: " + after.name, "LVL " + after.num); }, 450);
    checkBadges(false);
    save();
    renderAll();
    return true;
  }
  function addBonus(xp, label) {
    var before = levelFor(state.xp).index;
    state.xp += xp;
    toast(label, "+" + xp + " XP");
    var after = levelFor(state.xp);
    if (after.index > before) setTimeout(function () { toast("Level up: " + after.name, "LVL " + after.num); }, 450);
    save();
    renderAll();
  }

  function reset() {
    state = blank();
    try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ }
    save();
    renderAll();
    document.dispatchEvent(new CustomEvent("gb:reset"));
    toast("Progress reset", "↺");
  }

  /* ---------- 2. UI rendering ---------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  var toastStack;
  function toast(text, plus) {
    if (!toastStack) {
      toastStack = document.createElement("div");
      toastStack.className = "toast-stack";
      toastStack.setAttribute("role", "status");
      toastStack.setAttribute("aria-live", "polite");
      document.body.appendChild(toastStack);
    }
    var t = document.createElement("div");
    t.className = "toast";
    t.innerHTML = '<span class="plus"></span><span class="txt"></span>';
    t.querySelector(".plus").textContent = plus || "";
    t.querySelector(".txt").textContent = text;
    toastStack.appendChild(t);
    var chip = $(".xp-chip");
    if (chip) { chip.classList.remove("bump"); void chip.offsetWidth; chip.classList.add("bump"); }
    setTimeout(function () { t.classList.add("out"); setTimeout(function () { t.remove(); }, 320); }, 2600);
  }

  function badgesHTML() {
    return BADGES.map(function (b) {
      var got = !!state.badges[b.id];
      return '<div class="badge ' + (got ? "earned" : "locked") + '" title="' + b.name + ": " + b.how + '">' +
        badgeSVG(b.icon, got) + "<b>" + b.name + "</b><small>" + (got ? "Earned" : b.how) + "</small>" +
        '<span class="visually-hidden">' + (got ? " (earned)" : " (locked)") + "</span></div>";
    }).join("");
  }

  function segments(m) {
    var items = moduleItems(m);
    return '<div class="segmented" aria-hidden="true">' + items.map(function (id) { return '<i class="' + (state.done[id] ? "on" : "") + '"></i>'; }).join("") + "</div>";
  }

  function moduleRowsHTML() {
    return [1, 2, 3].map(function (m) {
      var p = moduleProgress(m);
      var q = state.quizBest[m];
      return '<div class="mp-row"><a href="' + MODULES[m].url + '">Module ' + m + ": " + MODULES[m].title + "</a>" +
        '<span class="mono">' + p.done + "/" + p.total + (p.complete ? " ✓" : "") + "</span>" + segments(m) +
        '<span class="mono" style="grid-column:1/-1">Best quiz score: ' + (q === undefined ? "not taken" : Math.round(q * 100) + "%") + "</span></div>";
    }).join("");
  }

  /* The Glassbox level indicator: a glass cube that fills with light.
     pct (0 to 1) is progress toward the next level; the liquid rises with it. */
  var cubeN = 0;
  function cubeSVG(pct) {
    var id = "cube" + (cubeN++);
    var y = 4 + (1 - pct) * 34; // top of the liquid inside the 40x40 box
    return '<svg class="xp-cube" viewBox="0 0 40 40" aria-hidden="true"><defs>' +
      '<clipPath id="' + id + 'c"><path d="M20 2.5l16 9.2v18.6L20 39.5 4 30.3V11.7z"/></clipPath>' +
      '<linearGradient id="' + id + 'g" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#0b6e79"/><stop offset=".55" stop-color="#8fdde2"/><stop offset="1" stop-color="#c9b8ff"/></linearGradient>' +
      '<linearGradient id="' + id + 's" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset="1" stop-color="#fff" stop-opacity=".15"/></linearGradient></defs>' +
      '<g clip-path="url(#' + id + 'c)"><rect width="40" height="40" fill="rgba(255,255,255,.35)"/>' +
      '<g class="liquid" style="transform:translateY(' + y.toFixed(1) + 'px)"><path class="wave" fill="url(#' + id + 'g)" d="M0 1 Q5 -1.5 10 1 T20 1 T30 1 T40 1 T50 1 T60 1 V40 H0Z"/></g>' +
      '<path d="M4 11.7L20 21l16-9.3" fill="none" stroke="rgba(255,255,255,.7)" stroke-width="1"/></g>' +
      '<path d="M20 2.5l16 9.2v18.6L20 39.5 4 30.3V11.7z" fill="none" stroke="url(#' + id + 's)" stroke-width="1.4" stroke-linejoin="round"/>' +
      '<path d="M20 21v18.5" stroke="rgba(255,255,255,.55)" stroke-width="1"/></svg>';
  }

  function levelCardHTML() {
    var L = levelFor(state.xp);
    var badgeCount = Object.keys(state.badges).length;
    return '<div class="level-hero">' + cubeSVG(L.next ? L.pct : 1) + '<div><p class="mono">LEVEL ' + L.num + " OF " + LEVELS.length + "</p>" +
      '<div class="big">' + L.name + "</div></div></div>" +
      '<div class="progress-bar" role="progressbar" aria-label="Progress to next level" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + Math.round(L.pct * 100) + '"><span style="width:' + (L.pct * 100) + '%"></span></div>' +
      '<p class="mono">' + (L.next ? state.xp + " XP · " + (L.next.min - state.xp) + " XP to " + L.next.name : state.xp + " XP · Max level reached. The box is fully clear.") + "</p>" +
      '<div class="stat-row"><div><b>' + state.xp + "</b><span>Total XP</span></div><div><b>" + badgeCount + "/" + BADGES.length + "</b><span>Badges</span></div><div><b>" + state.streak.count + "</b><span>Day streak</span></div></div>";
  }

  function renderChip() {
    var chip = $(".xp-chip");
    if (!chip) return;
    var L = levelFor(state.xp);
    if (!$(".xp-cube", chip)) {
      chip.innerHTML = cubeSVG(0) + '<span class="xp-meta"><span class="xp-level"></span><span class="xp-num"></span></span>';
    }
    // Let the liquid rise smoothly to the new level of progress.
    var liquid = $(".liquid", chip), y = 4 + (1 - (L.next ? L.pct : 1)) * 34;
    requestAnimationFrame(function () { liquid.style.transform = "translateY(" + y.toFixed(1) + "px)"; });
    $(".xp-level", chip).textContent = L.name;
    $(".xp-num", chip).textContent = "LV " + L.num + " \u00b7 " + state.xp + " XP";
    chip.setAttribute("aria-label", "Open your progress: level " + L.num + ", " + L.name + ", " + state.xp + " XP");
  }

  function renderDrawer() {
    var body = $("#progress-drawer .drawer-body");
    if (!body) return;
    body.innerHTML =
      '<div class="card level-card" style="position:relative">' + levelCardHTML() + "</div>" +
      '<div><p class="rail-label">Modules</p><div class="module-progress">' + moduleRowsHTML() + "</div></div>" +
      '<div><p class="rail-label">Badges</p><div class="badges">' + badgesHTML() + "</div></div>" +
      '<div><button class="btn btn-ghost btn-sm" type="button" data-reset>Reset progress</button></div>';
  }

  function renderDashboard() {
    var lv = $("#dash-level");
    if (lv) lv.innerHTML = levelCardHTML();
    var mods = $("#dash-modules");
    if (mods) mods.innerHTML = moduleRowsHTML();
    var bd = $("#dash-badges");
    if (bd) bd.innerHTML = badgesHTML();
    $all("[data-module-progress]").forEach(function (el) {
      var m = +el.getAttribute("data-module-progress");
      var p = moduleProgress(m);
      el.innerHTML = segments(m) + '<div class="row"><span>' + (p.done ? p.done + " of " + p.total + " done" : p.total + " steps") + "</span><span>" + (p.complete ? "Complete \u2713" : "") + "</span></div>";
    });
  }

  // The level graphic: a cube that gets clearer as the level rises.
  function glassSVG(levelIndex) {
    var o = 1 - levelIndex / (LEVELS.length - 1); // 1 = black, 0 = clear
    var fill = "rgba(13,15,16," + (0.15 + o * 0.85).toFixed(2) + ")";
    return '<svg class="level-glass" viewBox="0 0 200 200" aria-hidden="true">' +
      '<path d="M100 20l70 40v80l-70 40-70-40V60z" fill="' + fill + '" stroke="#5fd4de" stroke-width="1.5"/>' +
      '<path d="M30 60l70 40 70-40M100 100v80" fill="none" stroke="#5fd4de" stroke-width="1.5" opacity="0.8"/>' +
      '<g fill="#5fd4de" opacity="' + (1 - o).toFixed(2) + '"><circle cx="78" cy="118" r="4"/><circle cx="100" cy="132" r="4"/><circle cx="122" cy="118" r="4"/><circle cx="100" cy="104" r="4"/></g></svg>';
  }

  function renderCompleteButtons() {
    $all("[data-complete]").forEach(function (btn) {
      var id = btn.getAttribute("data-complete");
      var done = !!state.done[id];
      btn.classList.toggle("is-done", done);
      btn.textContent = done ? "Completed ✓" : "Mark lesson complete (+" + ACTIVITIES[id].xp + " XP)";
      btn.setAttribute("aria-pressed", done ? "true" : "false");
    });
    $all("[data-rail-check]").forEach(function (el) {
      el.classList.toggle("done", !!state.done[el.getAttribute("data-rail-check")]);
    });
    $all("[data-demo-status]").forEach(function (el) {
      var id = el.getAttribute("data-demo-status");
      var done = !!state.done[id];
      el.className = "demo-xp" + (done ? " done" : "");
      el.textContent = done ? "\u2713 Done" : "+" + ACTIVITIES[id].xp + " XP";
    });
  }

  function renderAll() {
    checkBadges(true);
    renderChip();
    renderDrawer();
    renderDashboard();
    renderCompleteButtons();
    document.dispatchEvent(new CustomEvent("gb:change"));
  }

  /* ---------- 3. Drawer, lesson buttons, rail ---------- */
  function openDrawer(open) {
    var d = $("#progress-drawer"), bd = $(".drawer-backdrop"), chip = $(".xp-chip");
    if (!d) return;
    d.classList.toggle("open", open);
    bd.classList.toggle("open", open);
    d.setAttribute("aria-hidden", open ? "false" : "true");
    if (chip) chip.setAttribute("aria-expanded", open ? "true" : "false");
    if (open) { var c = $(".drawer-head .icon-btn", d); if (c) c.focus(); }
    else if (chip) chip.focus();
  }

  document.addEventListener("click", function (e) {
    var t = e.target.closest ? e.target : e.target.parentElement;
    if (!t) return;
    if (t.closest(".xp-chip")) { openDrawer(true); return; }
    if (t.closest("[data-close-drawer]") || t.classList.contains("drawer-backdrop")) { openDrawer(false); return; }
    if (t.closest("[data-reset]")) {
      if (window.confirm("Reset all Glassbox progress on this device? XP, badges, and quiz scores will be cleared.")) reset();
      return;
    }
    var c = t.closest("[data-complete]");
    if (c) award(c.getAttribute("data-complete"));
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { openDrawer(false); closeMenu(); }
  });

  // Side-rail scrollspy: highlight the lesson currently on screen.
  function initRail() {
    var links = $all(".lesson-rail a[href^='#']");
    if (!links.length || !("IntersectionObserver" in window)) return;
    var map = {};
    links.forEach(function (a) { map[a.getAttribute("href").slice(1)] = a; });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          links.forEach(function (a) { a.classList.remove("active"); });
          var a = map[en.target.id];
          if (a) a.classList.add("active");
        }
      });
    }, { rootMargin: "-35% 0px -60% 0px" });
    Object.keys(map).forEach(function (id) { var s = document.getElementById(id); if (s) io.observe(s); });
  }

  /* ---------- 4. Quiz engine ----------
     GB.quiz(container, moduleNumber, questions)
     questions: [{ q, options: [..], answer: index, explain }] */
  function quiz(root, m, questions) {
    if (!root) return;
    var id = "m" + m + "-quiz";
    var i = 0, score = 0, answered = false;
    function header() {
      return '<div class="quiz-head"><h3>Knowledge check: Module ' + m + '</h3><span class="mono">' +
        (i < questions.length ? "Question " + (i + 1) + " of " + questions.length : "Results") + " · Pass at 80%</span></div>";
    }
    var lastPct = 0;
    function renderQ() {
      answered = false;
      var Q = questions[i];
      root.innerHTML = header() + '<div class="quiz-body q-enter"><p class="quiz-q" id="qq-' + m + '">' + Q.q + '</p><div class="quiz-opts" role="group" aria-labelledby="qq-' + m + '">' +
        Q.options.map(function (o, k) { return '<button type="button" class="quiz-opt" data-k="' + k + '"><span class="letter">' + "ABCD"[k] + "</span><span>" + o + "</span></button>"; }).join("") +
        '</div><div class="quiz-live" aria-live="polite"></div></div>' +
        '<div class="quiz-foot"><div class="progress-bar" style="flex:1;max-width:240px"><span style="width:' + lastPct + '%"></span></div>' +
        '<button type="button" class="btn btn-sm" data-next disabled>' + (i === questions.length - 1 ? "See results" : "Next question") + "</button></div>";
      // Start the bar at its old width, then let CSS animate it to the new one.
      var bar = $(".quiz-foot .progress-bar span", root), target = i / questions.length * 100;
      requestAnimationFrame(function () { requestAnimationFrame(function () { bar.style.width = target + "%"; }); });
      lastPct = target;
    }
    function renderResult() {
      var pct = score / questions.length;
      var pass = pct >= 0.8;
      var prev = state.quizBest[m];
      if (prev === undefined || pct > prev) { state.quizBest[m] = pct; save(); }
      lastPct = 0;
      root.innerHTML = header() + '<div class="quiz-body q-enter"><div class="quiz-result"><div class="score">' + score + "/" + questions.length + "</div>" +
        "<p>" + (pass ? "Passed. Nice work: you can explain this module to a friend now." : "Not quite 80% yet. Review the lessons above, then try again. Only your best score is kept.") + "</p>" +
        '<div class="btn-row"><button type="button" class="btn" data-retry>Try again</button>' +
        (pass ? (m < 3 ? '<a class="btn btn-accent" href="' + MODULES[m + 1].url + '">Start Module ' + (m + 1) + "</a>" : '<button class="btn btn-accent" type="button" data-open-progress>See your badges</button>') : "") +
        "</div></div></div>";
      if (pass) award(id, "Passed Module " + m + " knowledge check");
      else { checkBadges(false); save(); renderAll(); }
    }
    root.addEventListener("click", function (e) {
      var opt = e.target.closest(".quiz-opt");
      if (opt && !answered) {
        answered = true;
        var Q = questions[i], k = +opt.getAttribute("data-k"), right = k === Q.answer;
        $all(".quiz-opt", root).forEach(function (b) {
          b.disabled = true;
          if (+b.getAttribute("data-k") === Q.answer) b.classList.add("correct");
        });
        if (!right) opt.classList.add("incorrect");
        if (right) {
          score++;
          var key = m + "-" + i;
          if (!state.quizCorrect[key]) { state.quizCorrect[key] = 1; addBonus(QUIZ_BONUS, "Correct answer"); }
        }
        $(".quiz-live", root).innerHTML = '<div class="quiz-explain"><strong>' + (right ? "Correct. " : "Not quite. ") + "</strong>" + Q.explain + "</div>";
        var nx = $("[data-next]", root); nx.disabled = false; nx.focus();
        return;
      }
      if (e.target.closest("[data-next]")) {
        i++;
        if (i < questions.length) renderQ(); else renderResult();
        var top = root.getBoundingClientRect().top;
        if (top < 70) root.scrollIntoView({ block: "start", behavior: "smooth" });
        return;
      }
      if (e.target.closest("[data-retry]")) { i = 0; score = 0; renderQ(); }
      if (e.target.closest("[data-open-progress]")) openDrawer(true);
    });
    renderQ();
  }

  /* ---------- 5. Page chrome ---------- */
  function closeMenu() {
    var nav = $(".main-nav"), btn = $(".menu-toggle");
    if (nav && nav.classList.contains("open")) { nav.classList.remove("open"); btn.setAttribute("aria-expanded", "false"); btn.textContent = "Menu"; }
  }
  function initChrome() {
    var btn = $(".menu-toggle"), nav = $(".main-nav");
    if (btn && nav) {
      btn.addEventListener("click", function () {
        var open = !nav.classList.contains("open");
        nav.classList.toggle("open", open);
        btn.setAttribute("aria-expanded", open ? "true" : "false");
        btn.textContent = open ? "Close" : "Menu";
      });
    }
    var header = $(".site-header");
    function onScroll() { if (header) header.classList.toggle("scrolled", window.scrollY > 8); }
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    // Scroll reveals: add .in once an element enters the viewport.
    var els = $all(".reveal, .reveal-stagger");
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } });
      }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
      els.forEach(function (el) { io.observe(el); });
    } else {
      els.forEach(function (el) { el.classList.add("in"); });
    }

    // Accessible tabs: [role=tablist] > [role=tab][aria-controls]
    $all("[role='tablist']").forEach(function (list) {
      var tabs = $all("[role='tab']", list);
      function select(tab) {
        tabs.forEach(function (t) {
          var on = t === tab;
          t.setAttribute("aria-selected", on ? "true" : "false");
          t.tabIndex = on ? 0 : -1;
          document.getElementById(t.getAttribute("aria-controls")).hidden = !on;
        });
      }
      tabs.forEach(function (t, idx) {
        t.addEventListener("click", function () { select(t); });
        t.addEventListener("keydown", function (e) {
          var n = null;
          if (e.key === "ArrowRight") n = tabs[(idx + 1) % tabs.length];
          if (e.key === "ArrowLeft") n = tabs[(idx - 1 + tabs.length) % tabs.length];
          if (n) { e.preventDefault(); select(n); n.focus(); }
        });
      });
    });

    var y = $("#year");
    if (y) y.textContent = new Date().getFullYear();
  }

  /* ---------- 6. Dot-grid canvas (page heroes) ----------
     A field of small squares whose opacity ripples in a slow wave.
     Purely decorative, so it is hidden from screen readers. */
  function dotGrid(canvas) {
    var ctx = canvas.getContext("2d");
    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var w, h, dpr, gap = 22, t0 = performance.now(), visible = true;
    function size() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function frame(now) {
      if (!visible) return;
      var t = (now - t0) / 1000;
      ctx.clearRect(0, 0, w, h);
      for (var y = gap / 2; y < h; y += gap) {
        for (var x = gap / 2; x < w; x += gap) {
          var fade = Math.max(0, 1 - y / h * 1.1);
          var wave = 0.5 + 0.5 * Math.sin(x * 0.012 + y * 0.018 - t * 0.9);
          var a = (0.06 + wave * 0.22) * fade;
          ctx.fillStyle = "rgba(11,110,121," + a.toFixed(3) + ")";
          var s = 2 + wave * 1.5;
          ctx.fillRect(x - s / 2, y - s / 2, s, s);
        }
      }
      if (!reduce) requestAnimationFrame(frame);
    }
    size();
    window.addEventListener("resize", function () { size(); if (reduce) frame(performance.now()); });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (en) {
        var was = visible; visible = en[0].isIntersecting;
        if (visible && !was && !reduce) requestAnimationFrame(frame);
      }).observe(canvas);
    }
    requestAnimationFrame(frame);
  }

  /* ---------- 7. Living page effects ---------- */
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Split headline text into words so each word can rise in turn.
  function splitHeadings() {
    $all(".split").forEach(function (h) {
      var n = 0;
      (function walk(node) {
        Array.prototype.slice.call(node.childNodes).forEach(function (c) {
          if (c.nodeType === 3) {
            var frag = document.createDocumentFragment();
            c.textContent.split(/(\s+)/).forEach(function (part) {
              if (!part) return;
              if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(" ")); return; }
              var w = document.createElement("span"); w.className = "w";
              var inner = document.createElement("span"); inner.textContent = part; inner.style.setProperty("--i", n++);
              w.appendChild(inner); frag.appendChild(w);
            });
            c.parentNode.replaceChild(frag, c);
          } else if (c.nodeType === 1 && c.tagName !== "BR") walk(c);
        });
      })(h);
      requestAnimationFrame(function () { requestAnimationFrame(function () { h.classList.add("is-in"); }); });
    });
  }

  // Count numbers up from zero when they scroll into view.
  function countUps() {
    var els = $all("[data-count]");
    if (!els.length || !("IntersectionObserver" in window) || reduceMotion) return;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        io.unobserve(en.target);
        var el = en.target, end = +el.getAttribute("data-count"), suf = el.getAttribute("data-suffix") || "", t0 = performance.now();
        (function tick(now) {
          var k = Math.min(1, (now - t0) / 1600), e = 1 - Math.pow(1 - k, 3);
          el.textContent = Math.round(end * e) + suf;
          if (k < 1) requestAnimationFrame(tick);
        })(t0);
      });
    }, { threshold: 0.6 });
    els.forEach(function (el) { el.textContent = "0" + (el.getAttribute("data-suffix") || ""); io.observe(el); });
  }

  // The light in the background leans toward the pointer, and glass cards catch it.
  function livingLight() {
    var amb = $(".ambient");
    if (!amb || reduceMotion || !window.matchMedia("(pointer: fine)").matches) return;
    var tx = 0, ty = 0, x = 0, y = 0, raf = null, card = null, cx = 0, cy = 0;
    // The pointer event only records where the pointer is. All reading and
    // writing of layout happens once per frame in step(), so fast mouse
    // movement never causes extra layout work.
    window.addEventListener("pointermove", function (e) {
      tx = e.clientX / window.innerWidth - 0.5; ty = e.clientY / window.innerHeight - 0.5;
      card = e.target.closest ? e.target.closest(".card") : null;
      cx = e.clientX; cy = e.clientY;
      if (!raf) raf = requestAnimationFrame(step);
    }, { passive: true });
    function step() {
      raf = null;
      if (card) {
        var r = card.getBoundingClientRect();
        card.style.setProperty("--px", (cx - r.left) + "px");
        card.style.setProperty("--py", (cy - r.top) + "px");
        card = null;
      }
      x += (tx - x) * 0.06; y += (ty - y) * 0.06;
      amb.style.setProperty("--mx", x.toFixed(3)); amb.style.setProperty("--my", y.toFixed(3));
      if (Math.abs(tx - x) + Math.abs(ty - y) > 0.001) raf = requestAnimationFrame(step);
    }
  }

  /* Pause looping decorations (gradient sheen, glows) in sections that are
     scrolled out of view, so the browser only animates what you can see. */
  function pauseOffscreen() {
    if (!("IntersectionObserver" in window)) return;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { en.target.classList.toggle("is-offscreen", !en.isIntersecting); });
    }, { rootMargin: "100px 0px" });
    $all("main > section, .site-footer").forEach(function (el) { io.observe(el); });
  }

  /* ---------- Boot ---------- */
  document.addEventListener("DOMContentLoaded", function () {
    initChrome();
    initRail();
    $all("canvas.dots-bg").forEach(dotGrid);
    splitHeadings();
    countUps();
    livingLight();
    pauseOffscreen();
    renderAll();
  });

  // Public API for page scripts (demos and quizzes).
  window.GB = {
    award: award,
    isDone: function (id) { return !!state.done[id]; },
    quiz: quiz,
    toast: toast,
    reset: reset,
    moduleProgress: moduleProgress,
    getUnlockAll: function () { return !!state.unlockAll; },
    setUnlockAll: function (v) { state.unlockAll = !!v; save(); renderAll(); },
    openDrawer: openDrawer
  };
})();
