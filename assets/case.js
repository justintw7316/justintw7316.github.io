// Marks the section being read in the contents list.
(() => {
  document.documentElement.classList.add("js");
  addEventListener("DOMContentLoaded", () => {
    // Mark the section being read in the case study's contents list.
    const links = [...document.querySelectorAll(".toc a")];
    if (!links.length) return;
    const sections = links.map(link => document.querySelector(link.hash));
    const mark = () => {
      let current = 0;
      sections.forEach((section, i) => {
        if (section.getBoundingClientRect().top < innerHeight * 0.35) current = i;
      });
      links.forEach((link, i) =>
        i === current ? link.setAttribute("aria-current", "true") : link.removeAttribute("aria-current"));
    };
    addEventListener("scroll", mark, { passive: true });
    mark();
  });
})();
