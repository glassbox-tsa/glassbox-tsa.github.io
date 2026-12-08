// Shared scripts for every page.
document.querySelectorAll("#year").forEach(function (el) {
  el.textContent = new Date().getFullYear();
});
