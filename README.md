# Glassbox

An interactive AI learning portal for high school students. TSA High School Webmaster entry, 2026–27.

Live site: https://glassbox-tsa.github.io

## How it's built
Plain HTML, CSS, and JavaScript. No build step, no frameworks, no libraries.

- `index.html` home, progress dashboard
- `learn.html`, `tools.html`, `use-ai-well.html` the three modules
- `about.html`, `documentation.html` (Plan for Completion + references + forms)
- `css/styles.css` all styles
- `js/main.js` shared code: XP, levels, badges, quiz engine, menus
- `js/home.js`, `js/learn.js`, `js/tools.js`, `js/ethics.js` page demos
- `assets/docs/` competition PDFs (removed for In-House; add the filled forms back before regionals)

To preview locally, open `index.html` in a browser, or run `python3 -m http.server` in this folder.
