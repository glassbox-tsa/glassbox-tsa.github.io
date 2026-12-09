/* =========================================================
   Glassbox: Module 3 (Using AI Ethically) script
   1. Where's the line? scenario sorter
   2. AI citation builder (MLA + APA + disclosure)
   3. Safe to share? privacy checker
   4. Module 3 knowledge check
   ========================================================= */
(function () {
  "use strict";

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  /* ---------- 1. Scenario sorter ---------- */
  var SCENARIOS = [
    { t: "You ask a chatbot to quiz you on vocabulary words from your own notes the night before a test.", v: "ok",
      why: "This is studying. The AI is helping you practice, and you are doing the learning." },
    { t: "Your English teacher said “no AI” for this essay, but you use AI to rewrite your conclusion so it sounds better.", v: "no",
      why: "The teacher set a clear rule. Breaking it is an integrity violation, even for one paragraph." },
    { t: "Your assignment doesn’t mention AI. You want to use it to brainstorm topics for a history project.", v: "ask",
      why: "When rules are unclear, ask first. Many teachers will say yes, but it is their call, and you should disclose it." },
    { t: "During an online quiz, you open a chatbot in another tab to check your answers.", v: "no",
      why: "Tests measure what you know without help. Using AI during one is cheating." },
    { t: "Your teacher allows AI feedback. You paste your draft and ask, “Which paragraph has the weakest evidence?”, then revise it yourself.", v: "ok",
      why: "Allowed by the teacher, and you did the revising. Mention the AI feedback in a disclosure statement." },
    { t: "You have AI write your lab report, then change some words so it sounds like you.", v: "no",
      why: "Paraphrasing AI writing and submitting it as your own work is still presenting someone else’s work as yours." },
    { t: "You use AI to explain a math concept you missed while absent, then do the homework yourself.", v: "ok",
      why: "Using AI like a tutor to understand a concept supports learning. Double-check its explanation with your textbook." },
    { t: "You want to use an AI image generator to make the visuals for a graded art project.", v: "ask",
      why: "In an art class the visuals may be the skill being graded. Ask your teacher, and label AI images if allowed." }
  ];

  function sorter() {
    var text = document.getElementById("sc-text");
    if (!text) return;
    var i = 0, score = 0, answered = false, finished = false;
    var fb = document.getElementById("sc-feedback"), next = document.getElementById("sc-next");
    var verdicts = document.querySelectorAll(".verdict");
    var LABEL = { ok: "Usually okay", ask: "Ask first", no: "Not okay" };

    function show() {
      answered = false;
      document.getElementById("sc-count").textContent = "Scenario " + (i + 1) + " of " + SCENARIOS.length;
      text.textContent = SCENARIOS[i].t;
      fb.innerHTML = "";
      next.disabled = true;
      next.textContent = i === SCENARIOS.length - 1 ? "See results" : "Next scenario";
      verdicts.forEach(function (v) { v.disabled = false; v.style.borderColor = ""; });
    }
    verdicts.forEach(function (v) {
      v.addEventListener("click", function () {
        if (answered) return;
        answered = true;
        var pick = v.getAttribute("data-v"), S = SCENARIOS[i], right = pick === S.v;
        if (right) score++;
        verdicts.forEach(function (o) { o.disabled = true; if (o.getAttribute("data-v") === S.v) o.style.borderColor = "var(--ok)"; });
        if (!right) v.style.borderColor = "var(--bad)";
        fb.innerHTML = '<div class="sc-feedback ' + (right ? "ok" : "bad") + '"><b>' + (right ? "Correct: " : "Best answer: ") + LABEL[S.v] + ".</b> " + esc(S.why) + "</div>";
        document.getElementById("sc-score").textContent = "Score: " + score + " of " + (i + 1);
        next.disabled = false;
        next.focus();
      });
    });
    next.addEventListener("click", function () {
      if (finished) { // "Start over" after the results screen
        finished = false; i = 0; score = 0;
        document.getElementById("sc-score").textContent = "Score: 0 of 0";
        show();
        return;
      }
      i++;
      if (i < SCENARIOS.length) { show(); return; }
      finished = true;
      document.getElementById("sc-count").textContent = "Results";
      text.textContent = "You sorted " + score + " of " + SCENARIOS.length + " scenarios correctly. " +
        (score >= 7 ? "You clearly know where the line is." : "Review the traffic-light rules above and try again.");
      fb.innerHTML = "";
      verdicts.forEach(function (v) { v.disabled = true; });
      next.textContent = "Start over";
      GB.award("m3-d-sort", "Sorted every integrity scenario");
    });
    show();
  }

  /* ---------- 2. Citation builder ---------- */
  var MONTHS_MLA = ["Jan.", "Feb.", "Mar.", "Apr.", "May", "June", "July", "Aug.", "Sept.", "Oct.", "Nov.", "Dec."];
  var MONTHS_APA = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

  function citer() {
    var tool = document.getElementById("c-tool");
    if (!tool) return;
    var date = document.getElementById("c-date");
    var today = new Date();
    date.value = today.getFullYear() + "-" + String(today.getMonth() + 1).padStart(2, "0") + "-" + String(today.getDate()).padStart(2, "0");

    function build() {
      var parts = tool.value.split("|"), name = parts[0], maker = parts[1], url = parts[2];
      var version = document.getElementById("c-version").value.trim();
      var prompt = document.getElementById("c-prompt").value.trim() || "Your prompt here";
      var use = document.getElementById("c-use").value;
      var d = date.value ? new Date(date.value + "T12:00:00") : today;
      var mlaDate = d.getDate() + " " + MONTHS_MLA[d.getMonth()] + " " + d.getFullYear();
      var host = url.replace("https://", "");
      // MLA: "Prompt" prompt. Tool, version, Maker, Date, URL.
      document.getElementById("c-mla").innerHTML = "&ldquo;" + esc(prompt.replace(/[.?!]$/, "")) + "&rdquo; prompt. <em>" + esc(name) + "</em>, " +
        (version ? esc(version) + " version, " : "") + esc(maker) + ", " + mlaDate + ", " + esc(host) + ".";
      // APA: Maker. (Year). Tool (version) [Large language model]. URL
      document.getElementById("c-apa").innerHTML = esc(maker) + ". (" + d.getFullYear() + "). <em>" + esc(name) + "</em> " +
        (version ? "(" + esc(version) + " version) " : "") + "[Large language model]. " + esc(url);
      document.getElementById("c-disc").textContent = "AI disclosure: I used " + name + " (" + maker + ") on " + MONTHS_APA[d.getMonth()] + " " + d.getDate() + ", " + d.getFullYear() + " " + use +
        ". My prompt was: “" + prompt.replace(/[.?!]$/, "") + ".” I checked its output against other sources, and the final work is my own.";
    }
    ["c-tool", "c-version", "c-prompt", "c-date", "c-use"].forEach(function (id) {
      var el = document.getElementById(id);
      el.addEventListener("input", build);
      el.addEventListener("change", build);
    });
    document.getElementById("c-build").addEventListener("click", function () { build(); GB.award("m3-d-cite", "Built an AI citation"); });
    build();
  }

  /* ---------- 3. Safe to share? ---------- */
  var ITEMS = [
    { t: "Your full name and home address", bad: true, n: "Personal identifying info can be stored and linked to you." },
    { t: "A general question about the causes of World War I", bad: false, n: "A topic question with no personal info is fine." },
    { t: "Your school login password", bad: true, n: "Never share passwords with anyone or any tool." },
    { t: "A friend’s private message about a problem they’re having", bad: true, n: "It isn’t yours to share. Ask permission, and still keep names out." },
    { t: "Your own class notes with your name removed", bad: false, n: "Good: you removed identifying details first." },
    { t: "A photo of your student ID card", bad: true, n: "IDs contain your name, school, photo, and numbers that identify you." },
    { t: "A draft paragraph from your essay, if AI feedback is allowed", bad: false, n: "Fine when allowed, but check the tool’s data settings." },
    { t: "Details about a medical condition, with your name", bad: true, n: "Health information is highly sensitive. Talk to a trusted adult or doctor instead." }
  ];

  function privacy() {
    var list = document.getElementById("share-list");
    if (!list) return;
    list.innerHTML = ITEMS.map(function (it, i) {
      return '<label class="share-item" data-i="' + i + '"><input type="checkbox" data-i="' + i + '"><span>' + esc(it.t) + '<small class="note" hidden></small></span></label>';
    }).join("");
    var result = document.getElementById("share-result");
    document.getElementById("share-check").addEventListener("click", function () {
      var right = 0;
      list.querySelectorAll(".share-item").forEach(function (lab) {
        var i = +lab.getAttribute("data-i"), it = ITEMS[i];
        var checked = lab.querySelector("input").checked;
        var correct = checked === it.bad;
        if (correct) right++;
        lab.classList.remove("reveal-ok", "reveal-bad");
        lab.classList.add(correct ? "reveal-ok" : "reveal-bad");
        var note = lab.querySelector(".note");
        note.hidden = false;
        note.textContent = (it.bad ? "Don’t share. " : "Okay to share. ") + it.n;
      });
      result.innerHTML = "<strong>" + right + " of " + ITEMS.length + " correct.</strong> Green items you judged correctly; red ones need another look.";
      GB.award("m3-d-privacy", "Checked what's safe to share");
    });
    document.getElementById("share-reset").addEventListener("click", function () {
      result.textContent = "";
      list.querySelectorAll(".share-item").forEach(function (lab) {
        lab.classList.remove("reveal-ok", "reveal-bad");
        lab.querySelector("input").checked = false;
        lab.querySelector(".note").hidden = true;
      });
    });
  }

  /* ---------- 4. Knowledge check ---------- */
  var QUESTIONS = [
    { q: "Your assignment instructions don&rsquo;t mention AI. What&rsquo;s the right move?",
      options: ["Use AI however you want, since it wasn&rsquo;t banned", "Ask your teacher before using it", "Use it but don&rsquo;t mention it", "Never use AI for anything"],
      answer: 1, explain: "When rules are unclear, ask. Teachers set the rules for their class, and asking protects you." },
    { q: "Why should you cite or disclose AI use when it&rsquo;s allowed?",
      options: ["Because it makes the AI&rsquo;s facts reliable", "So your teacher knows how the work was made and what is yours", "It is only needed for images", "To get extra credit"],
      answer: 1, explain: "Disclosure is about honesty: it shows what you did and what AI did. Citing AI does not make its facts true." },
    { q: "Which of these is safest to type into an AI chatbot?",
      options: ["Your password, so it can help you log in", "A friend&rsquo;s private messages", "A general question about how volcanoes form", "A photo of your student ID"],
      answer: 2, explain: "General topic questions contain no personal information. Chats may be stored or reviewed, so keep private details out." },
    { q: "An AI detector says a classmate&rsquo;s essay is &ldquo;90% AI.&rdquo; What does that prove?",
      options: ["They definitely cheated", "Nothing on its own: detectors make mistakes and have been shown to be biased", "The essay is 90% copied", "The teacher must give a zero"],
      answer: 1, explain: "Research found detectors falsely flagged many essays by non-native English writers. A score alone is not proof." },
    { q: "When is it usually best NOT to use AI?",
      options: ["When practicing a skill the assignment is meant to build", "When checking your grammar on an allowed assignment", "When generating practice questions from your notes", "When asking for a simpler explanation of a concept"],
      answer: 0, explain: "If the struggle is the point, like practice problems or a first draft, outsourcing it skips the learning." }
  ];

  document.addEventListener("DOMContentLoaded", function () {
    sorter();
    citer();
    privacy();
    GB.quiz(document.getElementById("quiz-m3"), 3, QUESTIONS);
  });
})();
