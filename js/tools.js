/* =========================================================
   Glassbox: Module 2 (AI Tools and Techniques) script
   1. Prompt builder: toggle the 5 parts, live preview + strength meter
   2. Fact-check the AI: flag false claims, then reveal
   3. Module 2 knowledge check
   ========================================================= */
(function () {
  "use strict";

  /* ---------- 1. Prompt builder ---------- */
  var PARTS = [
    { id: "task", name: "Task", why: "Without a clear task, the AI guesses what you want.",
      opts: ["Quiz me on photosynthesis.", "Explain photosynthesis to me.", "Give me feedback on my summary of photosynthesis (pasted below)."] },
    { id: "context", name: "Context", why: "Your level and class change the right answer.",
      opts: ["I'm in 9th grade biology and we just covered the light reactions.", "I'm in AP Biology and my exam is on Friday.", "I'm a 10th grader who learns best with real-world examples."] },
    { id: "role", name: "Role", why: "A role sets the tone and the teaching style.",
      opts: ["Act as a patient tutor.", "Act as a strict exam coach.", "Act as a study partner who asks follow-up questions."] },
    { id: "format", name: "Format", why: "A format makes the answer usable.",
      opts: ["Ask me 5 multiple-choice questions, one at a time.", "Use short bullet points and one simple diagram described in words.", "Keep it under 150 words."] },
    { id: "limits", name: "Limits", why: "Limits keep the AI helping you learn, not doing the work.",
      opts: ["Don't tell me the answer until I try. If I'm wrong, give a hint first.", "Only use information from my notes below.", "If you're not sure about something, say so."] }
  ];

  function promptBuilder() {
    var host = document.getElementById("pb-parts");
    if (!host) return;
    var on = { task: true }, choice = { task: 0, context: 0, role: 0, format: 0, limits: 0 };

    host.innerHTML = PARTS.map(function (p) {
      return '<div class="pb-part" data-part="' + p.id + '">' +
        '<label class="toggle"><input type="checkbox" data-toggle="' + p.id + '"' + (on[p.id] ? " checked" : "") + "> " + p.name + "</label>" +
        '<p class="why">' + p.why + "</p>" +
        '<select data-choice="' + p.id + '" aria-label="' + p.name + ' option">' + p.opts.map(function (o, i) { return '<option value="' + i + '">' + o + "</option>"; }).join("") + "</select></div>";
    }).join("");

    function render() {
      var order = ["role", "context", "task", "format", "limits"];
      var lines = order.filter(function (id) { return on[id]; }).map(function (id) {
        var p = PARTS.filter(function (x) { return x.id === id; })[0];
        return p.opts[choice[id]];
      });
      var out = document.getElementById("pb-out");
      if (lines.length) out.textContent = lines.join(" ");
      else out.innerHTML = '<span class="ph">Turn on at least one part to build a prompt.</span>';

      var count = Object.keys(on).filter(function (k) { return on[k]; }).length;
      var score = count / PARTS.length;
      document.getElementById("pb-meter").style.width = (score * 100) + "%";
      var label = count >= 4 ? "Strong" : count >= 2 ? "Okay" : "Weak";
      if (!on.task) label = "Missing a task";
      document.getElementById("pb-label").textContent = label + " (" + count + "/5)";
      document.getElementById("pb-feedback").innerHTML = PARTS.map(function (p) {
        return '<li class="' + (on[p.id] ? "" : "miss") + '">' + (on[p.id] ? p.name + " included" : "Add " + p.name.toLowerCase() + ": " + p.why) + "</li>";
      }).join("");
      host.querySelectorAll(".pb-part").forEach(function (el) { el.classList.toggle("on", !!on[el.getAttribute("data-part")]); });
      host.querySelectorAll("select").forEach(function (s) { s.disabled = !on[s.getAttribute("data-choice")]; });
      if (count >= 4 && on.task) GB.award("m2-d-prompt", "Built a strong prompt");
    }

    host.addEventListener("change", function (e) {
      var t = e.target;
      if (t.hasAttribute("data-toggle")) on[t.getAttribute("data-toggle")] = t.checked;
      if (t.hasAttribute("data-choice")) choice[t.getAttribute("data-choice")] = +t.value;
      render();
    });
    document.getElementById("pb-copy").addEventListener("click", function () {
      var text = document.getElementById("pb-out").textContent;
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(function () { GB.toast("Prompt copied", "✓"); });
      } else {
        GB.toast("Select the prompt text to copy it", "i");
      }
    });
    render();
  }

  /* ---------- 2. Fact-check the AI ---------- */
  var CLAIMS = [
    { t: "The Great Wall of China is a series of walls and fortifications built across northern China over many centuries.", ok: true,
      n: "True. It was built and rebuilt by many dynasties over roughly 2,000 years." },
    { t: "The earliest sections date back to around the 7th century BCE.", ok: true,
      n: "True. Early walls were built by separate states starting around the 7th century BCE." },
    { t: "Including all of its branches, it stretches more than 13,000 miles (about 21,000 km).", ok: true,
      n: "True. A 2012 Chinese government survey measured about 21,196 km (13,171 miles) including all branches." },
    { t: "It is the only human-made structure you can see from the Moon with the naked eye.", ok: false,
      n: "False. This is a famous myth. The wall is long but narrow, and it cannot be seen from the Moon with the naked eye." },
    { t: "Most of the wall that tourists visit today was built during the Ming dynasty (1368–1644).", ok: true,
      n: "True. The best-preserved sections near Beijing are Ming-era." },
    { t: "A 2019 Harvard study by Dr. Wei Zhang found that the mortar contains crushed pearls, which is why it has lasted so long.", ok: false,
      n: "Unverifiable, and a classic hallucination: a specific study, a university, and a name, but no such study can be found. (Some sections really do use mortar made with sticky rice.)" },
    { t: "The entire wall was finished in about ten years under a single emperor.", ok: false,
      n: "False. Qin Shi Huang connected some earlier walls, but construction continued for many centuries afterward." }
  ];

  function factCheck() {
    var box = document.getElementById("fact-answer");
    if (!box) return;
    var flagged = {}, checked = false;
    CLAIMS.forEach(function (c, i) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "claim"; b.textContent = c.t;
      b.setAttribute("aria-pressed", "false");
      b.addEventListener("click", function () {
        if (checked) return;
        flagged[i] = !flagged[i];
        b.classList.toggle("flagged", flagged[i]);
        b.setAttribute("aria-pressed", flagged[i] ? "true" : "false");
      });
      box.appendChild(b);
      box.appendChild(document.createTextNode(" "));
    });
    var notes = document.getElementById("fact-notes");
    document.getElementById("fact-check").addEventListener("click", function () {
      if (checked) return;
      checked = true;
      var right = 0;
      box.querySelectorAll(".claim").forEach(function (b, i) {
        var correct = !!flagged[i] === !CLAIMS[i].ok;
        if (correct) right++;
        b.classList.remove("flagged");
        b.classList.add(correct ? "right" : "wrong");
      });
      var falseOnes = CLAIMS.map(function (c, i) { return { c: c, i: i }; }).filter(function (x) { return !x.c.ok; });
      notes.innerHTML = '<div class="claim-note"><b>You judged ' + right + " of " + CLAIMS.length + " sentences correctly.</b> Green = you got it right, red = you missed it. Here are the problem claims:</div>" +
        falseOnes.map(function (x) { return '<div class="claim-note"><b>&ldquo;' + x.c.t.slice(0, 60) + "&hellip;&rdquo;</b><br>" + x.c.n + "</div>"; }).join("") +
        '<div class="claim-note">Notice that every sentence sounded equally confident. That is why you verify facts with trusted sources instead of trusting the tone.</div>';
      GB.award("m2-d-fact", "Fact-checked an AI answer");
    });
    document.getElementById("fact-reset").addEventListener("click", function () {
      checked = false; flagged = {}; notes.innerHTML = "";
      box.querySelectorAll(".claim").forEach(function (b) { b.className = "claim"; b.setAttribute("aria-pressed", "false"); });
    });
  }

  /* ---------- 3. Knowledge check ---------- */
  var QUESTIONS = [
    { q: "Which prompt will most likely get the most useful study help?",
      options: ["&ldquo;photosynthesis&rdquo;", "&ldquo;Tell me about photosynthesis.&rdquo;", "&ldquo;Act as a tutor. I&rsquo;m in 9th grade biology. Quiz me with 5 questions on photosynthesis, one at a time, and give hints before answers.&rdquo;", "&ldquo;Do my photosynthesis homework.&rdquo;"],
      answer: 2, explain: "It includes a role, context, task, format, and limits, so the model has what it needs, and it keeps you doing the learning." },
    { q: "An AI gives you a statistic with a citation to a journal article. What should you do first?",
      options: ["Use it, since it has a citation", "Find and open the actual article to confirm it exists and says that", "Ask the AI if it is sure", "Change the wording so it is not plagiarism"],
      answer: 1, explain: "AI can invent citations that look real. Trace the claim to the original source. Asking the AI again is not verification." },
    { q: "What is &ldquo;lateral reading&rdquo;?",
      options: ["Reading a page from left to right carefully", "Checking what other trusted sources say about a claim or website", "Reading only the first paragraph", "Using AI to summarize a source"],
      answer: 1, explain: "Fact-checkers leave the page and open new tabs to see what other reliable sources say about it." },
    { q: "Which is the best use of AI for a math problem set meant to build your skills?",
      options: ["Photograph each problem and copy the solution", "Ask for a hint or the next step after you get stuck, then finish it yourself", "Ask it to write the answers in your handwriting style", "Skip the problems it finds hard"],
      answer: 1, explain: "Hints keep you doing the thinking, which is the point of practice. LLMs can also make arithmetic mistakes, so check the work." },
    { q: "Before using a new AI tool for school, you should check&hellip;",
      options: ["Only whether it is free", "Its age requirements, your school&rsquo;s rules, and what it does with your data", "How many followers it has", "Nothing, since all AI tools work the same way"],
      answer: 1, explain: "Tools have different age limits in their terms, different data practices, and your teacher or school may only allow certain tools." }
  ];

  document.addEventListener("DOMContentLoaded", function () {
    promptBuilder();
    factCheck();
    GB.quiz(document.getElementById("quiz-m2"), 2, QUESTIONS);
  });
})();
