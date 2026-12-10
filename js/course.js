/* =========================================================
   Glassbox: the learning space (learn.html)
   Shows one lesson at a time. The side panel lists every
   module and lesson; a lesson unlocks only after the one
   before it is complete. The URL hash (#m2-l3) remembers
   where you are, so links and the back button work.
   ========================================================= */
(function () {
  "use strict";

  var steps = [];      // [{ id, title, el, m, mTitle, kind }]
  var modules = [];    // [{ m, title, blurb, steps: [index, ...] }]
  var current = -1;
  var busy = false;    // true while a transition is running

  function $(id) { return document.getElementById(id); }

  function collect() {
    document.querySelectorAll(".module-group").forEach(function (g) {
      var m = +g.getAttribute("data-module");
      var mod = { m: m, title: g.getAttribute("data-title"), blurb: g.getAttribute("data-blurb"), steps: [] };
      g.querySelectorAll(".step").forEach(function (el) {
        var id = el.getAttribute("data-step");
        mod.steps.push(steps.length);
        steps.push({ id: id, title: el.getAttribute("data-title"), el: el, m: m, mTitle: mod.title, kind: /quiz$/.test(id) ? "quiz" : "lesson" });
      });
      modules.push(mod);
    });
  }

  function isDone(i) { return GB.isDone(steps[i].id); }
  function isUnlocked(i) { return i === 0 || GB.getUnlockAll() || isDone(i - 1) || isDone(i); }
  function firstOpen() {
    for (var i = 0; i < steps.length; i++) if (!isDone(i)) return isUnlocked(i) ? i : 0;
    return 0;
  }
  function indexOf(id) {
    for (var i = 0; i < steps.length; i++) if (steps[i].id === id) return i;
    return -1;
  }
  function lessonLabel(i) {
    var s = steps[i], mod = modules[s.m - 1];
    if (s.kind === "quiz") return "Knowledge check";
    return "Lesson " + (mod.steps.indexOf(i) + 1) + " of " + (mod.steps.length - 1);
  }

  /* ---------- Side panel ---------- */
  function renderNav() {
    var list = $("course-list");
    var html = modules.map(function (mod) {
      var p = GB.moduleProgress(mod.m);
      return '<div class="cl-module">' +
        '<div class="cl-mhead"><span class="cl-mnum">Module ' + mod.m + '</span><span class="cl-mtitle">' + mod.title + "</span>" +
        '<span class="cl-mbar"><span style="width:' + (p.pct * 100) + '%"></span></span></div><ol>' +
        mod.steps.map(function (i) {
          var cls = isDone(i) ? "is-done" : isUnlocked(i) ? "is-open" : "is-locked";
          if (i === current) cls += " is-current";
          var locked = !isUnlocked(i);
          return '<li><a class="cl-step ' + cls + '" href="#' + steps[i].id + '"' + (locked ? ' aria-disabled="true" tabindex="-1"' : "") +
            (i === current ? ' aria-current="step"' : "") + '><span class="cl-ico" aria-hidden="true"></span><span>' + steps[i].title + "</span>" +
            (locked ? '<span class="visually-hidden"> (locked)</span>' : "") + "</a></li>";
        }).join("") + "</ol></div>";
    }).join("");
    html += '<div class="cl-foot"><label class="switch"><input type="checkbox" id="unlock-all"' + (GB.getUnlockAll() ? " checked" : "") +
      '><span class="switch-track" aria-hidden="true"></span><span>Unlock all lessons</span></label></div>';
    list.innerHTML = html;
    $("unlock-all").addEventListener("change", function (e) {
      GB.setUnlockAll(e.target.checked);
      // Turning the switch off while viewing a locked lesson: go back to the next open one.
      if (!e.target.checked && current >= 0 && !isUnlocked(current)) show(firstOpen());
    });
    if (current >= 0) $("cnt-pos").textContent = "Module " + steps[current].m + " · " + lessonLabel(current);
  }

  /* ---------- Top bar and pager ---------- */
  function renderTop() {
    var s = steps[current], mod = modules[s.m - 1];
    var segs = mod.steps.map(function (i) {
      return '<i class="' + (isDone(i) ? "on" : "") + (i === current ? " here" : "") + '"></i>';
    }).join("");
    $("course-top").innerHTML = '<p class="ct-crumb"><span>Module ' + s.m + ": " + mod.title + "</span><span>" + lessonLabel(current) + "</span></p>" +
      '<div class="segmented ct-segs" aria-hidden="true">' + segs + "</div>";
  }

  function renderPager() {
    var s = steps[current], next = steps[current + 1];
    var left = current > 0 ? '<button class="btn btn-ghost" type="button" data-go="' + (current - 1) + '">&larr; Back</button>' : "<span></span>";
    var right;
    if (s.kind === "lesson" && !isDone(current)) {
      right = '<button class="btn btn-accent" type="button" data-complete-step>Complete and continue &rarr;</button>';
    } else if (s.kind === "quiz" && !isDone(current) && !(next && GB.getUnlockAll())) {
      right = '<span class="pager-note">Pass the check to continue</span>';
    } else if (next) {
      right = '<button class="btn" type="button" data-go="' + (current + 1) + '">' + (next.m !== s.m ? "Start Module " + next.m : "Next") + " &rarr;</button>";
    } else {
      right = '<button class="btn btn-accent" type="button" data-open-progress>See your badges</button>';
    }
    $("course-pager").innerHTML = left + right;
  }

  function renderChrome() { renderNav(); renderTop(); renderPager(); }

  /* ---------- Moving between lessons ---------- */
  function show(i, opts) {
    opts = opts || {};
    if (i < 0 || i >= steps.length) return;
    if (!isUnlocked(i)) {
      GB.toast("Finish the lesson before it to unlock this one", "🔒");
      i = firstOpen();
    }
    if (i === current || busy) {
      if (i === current) {
        // Redirected from a locked lesson back to this one: fix the address bar too.
        if (location.hash.slice(1) !== steps[i].id && history.replaceState) history.replaceState(null, "", "#" + steps[i].id);
        renderChrome();
      }
      return;
    }
    var prev = current >= 0 ? steps[current].el : null;
    current = i;
    if (history.replaceState) history.replaceState(null, "", "#" + steps[i].id);
    else location.hash = steps[i].id;
    closeList();

    function enter() {
      if (prev) { prev.classList.remove("is-active", "is-leaving"); }
      var el = steps[i].el;
      el.classList.add("is-active", "is-entering");
      setTimeout(function () { el.classList.remove("is-entering"); busy = false; }, 500);
      renderChrome();
      if (!opts.initial) {
        var top = $("course").getBoundingClientRect().top + window.scrollY - 70;
        if (window.scrollY > top) window.scrollTo({ top: top, behavior: "smooth" });
        el.focus({ preventScroll: true });
      }
    }
    if (prev && !opts.initial) {
      busy = true;
      prev.classList.add("is-leaving");
      setTimeout(enter, 200);
    } else {
      enter();
    }
  }

  function closeList() {
    var nav = $("course-nav");
    nav.classList.remove("open");
    nav.querySelector(".course-nav-toggle").setAttribute("aria-expanded", "false");
  }

  function init() {
    if (!$("course")) return;
    document.documentElement.classList.add("course-js");
    collect();

    document.addEventListener("click", function (e) {
      var go = e.target.closest("[data-go]");
      if (go) { show(+go.getAttribute("data-go")); return; }
      if (e.target.closest("[data-complete-step]")) {
        GB.award(steps[current].id);
        var nxt = current + 1;
        setTimeout(function () { if (nxt < steps.length) show(nxt); else renderChrome(); }, 260);
        return;
      }
      if (e.target.closest("#course-pager [data-open-progress]")) { GB.openDrawer(true); return; }
      var link = e.target.closest(".cl-step");
      if (link) {
        e.preventDefault();
        if (link.getAttribute("aria-disabled") === "true") { GB.toast("Finish the lesson before it to unlock this one", "🔒"); return; }
        show(indexOf(link.getAttribute("href").slice(1)));
      }
    });
    // Footer links and "Start Module 2" buttons change the hash.
    window.addEventListener("hashchange", function () {
      var i = indexOf(location.hash.slice(1));
      if (i >= 0 && i !== current) show(i);
    });
    // Progress changed (lesson done, quiz passed, reset): refresh locks and bars.
    document.addEventListener("gb:change", function () { if (current >= 0) renderChrome(); });
    document.addEventListener("gb:reset", function () { current = -1; busy = false; steps.forEach(function (s) { s.el.classList.remove("is-active"); }); show(0, { initial: true }); });

    var toggle = document.querySelector(".course-nav-toggle");
    toggle.addEventListener("click", function () {
      var nav = $("course-nav"), open = !nav.classList.contains("open");
      nav.classList.toggle("open", open);
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });

    var start = indexOf(location.hash.slice(1));
    show(start >= 0 && isUnlocked(start) ? start : firstOpen(), { initial: true });
  }

  document.addEventListener("DOMContentLoaded", init);
})();
