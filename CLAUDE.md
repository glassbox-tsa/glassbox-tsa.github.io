# Glassbox — Project Brief for Claude

Read this file at the start of every session. It is the single source of truth for decisions on this project. Update it whenever the team makes a decision.

## Project
- **Who:** Texas high school TSA team 198 (Sugar Land, TX), competing in **Webmaster**, 2026–27 season: regionals → state (Fort Worth) → nationals.
- **What:** *Glassbox*, a minimalist, interactive AI learning portal for high school students (grades 9–12) that demystifies AI by:
  1. explaining how AI works (foundational understanding)
  2. showcasing practical AI tools
  3. teaching students to use AI effectively and ethically in school
- **Goals:** maximize the 150-pt website score and the 50-pt semifinal interview; advance to state and nationals.
- **Rulebook:** the official TSA HS Webmaster guidelines (2027 & 2028) are the source of truth. The full official theme text from TSA Themes & Problems still needs to be added here (see Open Items).

## Division of work
- **Team:** concepts, page ideas, content direction, designs (sketches, wireframes, colors, layout). Every design and content decision is the team's.
- **Claude:** writes the code that turns the team's designs into a working site; advises.

## How to work with the team
- Be blunt. If an idea is weak, off-theme, over-complicated, or earns no points, say so, explain why, and propose a better alternative.
- Ask before building when a concept or design is unclear. Don't guess at important decisions.
- Optimize for the rubric (below). Flag work that costs effort but earns nothing.
- After writing or changing code, briefly explain how it works and why it was built that way. The team must be able to explain every part in the interview (Knowledge counts double).
- Cite credible sources for any AI facts used in site content, so they can go on the reference page.
- When a session produces code or shapes a decision, remind the team to log it in the AI Use Log (date, task, how the output was used).
- Be concise.

## Hard rules (a violation costs 20% = 30 pts, or disqualification)
- No website builders or CMS (Wix, Squarespace, Webflow, WordPress, Joomla, Drupal).
- Site live 24/7 on a public web server, no login or password.
- All pages developed during the current school year.
- Every framework and library documented on the reference page.
- Works on current Chrome, Edge, Firefox, Safari, and mobile.
- Zero broken links or images. Never link to a page that doesn't exist yet.
- Reference page must include all four items:
  1. list of all sources used
  2. written permission for any copyrighted material
  3. Student Copyright Checklist (PDF, 1 page max)
  4. Resources and AI Reflection (PDF, 4 pages max)
- No team member names on the site (including in the site URL).

## Rubric (website, 150 pts)
| Criterion | Multiplier | Max |
|---|---|---|
| Theme Challenges | x3 | 30 |
| Theme | x2 | 20 |
| Content | x2 | 20 |
| Layout and Navigation | x2 | 20 |
| Graphics and Color Scheme | x2 | 20 |
| Function and Compatibility | x1 | 10 |
| Spelling and Grammar | x1 | 10 |
| Reference Page | x1 | 10 |
| Resources and AI Reflection | x1 | 10 |

Priority order: Theme Challenges → Theme, Content, Layout, Graphics → the rest.
Only the top 12 websites reach the interview (50 pts: Knowledge x2, Articulation, Delivery, Engagement).

In-House round also requires, on the site: a references/sources list and a **Plan for Completion** (next steps + development timeline). Lives in `documentation.html` (with the references).

## Decisions made
- **Name:** Glassbox.
- **Style direction:** minimalist, but not sparse. Graphics and Color rewards high-quality graphics and engaging interactive elements.
- **No live AI chatbot / LLM API** (API key exposure, cost, reliability, unpredictable output for students).
- **Interactive elements must each teach one specific concept.** Prefer 3–4 excellent demos over many weak ones.
- **Tools section is organized by school task**, not by brand: good use, misuse, limits, privacy, and age/terms notes for each tool.
- **Design reference:** exglabs.com (ExG Labs, a wearable sEMG company; not made by the team). Inspiration only, never copied. Visual analysis pending.

- **Baseline build (2026-12-09):** full site built for In-House at the team's request: Home (portal + progress dashboard), 3 modules (learn.html, tools.html, use-ai-well.html) with 14 lessons, 7 demos, 3 quizzes; About (no names); References (all 4 items, draft PDFs in assets/docs/); Plan for Completion. Gamification: XP, 6 glass-themed levels, 12 badges, streak, reset; saved in localStorage (js/main.js).
- **Stack:** plain HTML, CSS, and vanilla JavaScript, no build step, no libraries. Google Fonts (Instrument Serif, Manrope, JetBrains Mono). Hosted on GitHub Pages from main.
- **Pages share a header/footer** that is copied into each HTML file. Edit all pages when changing nav.
- **Redesign (2026-12-10, team feedback):** modules merged into one learning space, learn.html, run by js/course.js. It shows one lesson at a time, with a side panel listing modules and lessons. Each lesson unlocks after the previous one, and an "Unlock all lessons" switch lets judges preview everything. tools.html and use-ai-well.html were removed. Top nav is Home, Learn, About; References and Plan are linked in the footer (both must stay on the site per TSA rules and the In-House rubric). The XP chip and progress drawer appear only on learn.html. Copy is trimmed, with smooth transitions (lesson fade, quiz bar fill, view transitions between pages).

- **Visual redesign (2026-12-10, round 3, team feedback):** warmer, livelier look inspired (not copied) by a soft-gradient reference site: warm off-white background with slowly drifting colored light (teal, lilac, peach, rose) that follows the pointer, film grain, Instrument Serif headings with gradient italic accents, frosted-glass cards, and word-by-word heading reveals. Pill/tag labels were removed (they looked "AI-made"). The level indicator is now a glass cube that fills with liquid as XP grows, with a slowly rotating gradient rim. The glass itself matches the level name (black, smoked, frosted, tinted, clear, glowing). The footer's "TSA entry / No accounts" line was removed; References and Plan stay in the footer.

- **Copy and performance (2026-12-10, team feedback):** site text stays on the topic itself. No promotional lines ("free, no login, about an hour") and no lines about the team or the competition in page content (the References page is the exception, since TSA requires it). No small decorative icon boxes on cards. For smooth animation: no backdrop-filter on cards (only header, drawer, toasts), static grain, looping animations pause off screen, and the hero canvas pre-draws its static dots.

- **Documentation tab (2026-12-10, team request):** references.html and plan.html merged into documentation.html, linked in the top nav as "Documentation" (Home, Learn, About, Documentation). Order: Plan for completion, Sources, Tools, Permissions, Forms. Webmaster has no separate documentation portfolio; the documentation lives on the site. For In-House the two TSA form PDFs were removed (team decision, In-House sheet says not needed; drafts deleted from assets/docs). **Add the team's filled Copyright Checklist and AI Reflection PDFs back to documentation.html before regionals.**

## Recommended, pending team confirmation
- **Original proposed folder structure** (try-it.html was dropped: demos live inside the modules; about.html was added).
  ```
  index.html
  learn.html            (How AI Works) (later)
  tools.html            (AI Tools for School) (later)
  use-ai-well.html      (Effective & ethical use) (later)
  try-it.html           (Interactive hub) (later)
  references.html       (all four required items)
  plan.html             (Plan for Completion, In-House requirement)
  css/styles.css
  js/main.js
  assets/img/
  assets/docs/          (Copyright Checklist PDF, AI Reflection PDF)
  ```

## Open items
- [ ] Add the full official theme/design brief text from TSA Themes & Problems.
- [ ] Confirm the first (regional) submission deadline and any Texas-specific rule changes.
- [ ] Team size and each member's coding experience.
- [ ] Team sketches, site map, wireframes, and style guide (colors, fonts).
- [x] Analyze exglabs.com visually (done 2026-12-09: off-white + ink + one accent, grotesk headlines, dot-matrix/particle graphics, crosshair-corner cards, mono labels, fast 150-200ms eases).
- [ ] Before regionals: add the filled Copyright Checklist and AI Reflection PDFs to documentation.html (removed for In-House).
- [ ] Team to review all lesson text and the Plan for Completion timeline.

## Documentation
The team keeps progress documentation (Google Doc) with these sections: Existing Solutions, Brainstorming Sketches, Site Map, Page Wireframes, Style Guide, Development of the Website, Designs Tested, Testing Results, Technologies Used, AI Use Log, Work Log.
