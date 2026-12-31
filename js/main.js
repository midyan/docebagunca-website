(function () {
  "use strict";

  const header = document.querySelector(".site-header");
  const nav = document.querySelector("#nav-principal");
  const navToggle = document.querySelector(".nav-toggle");
  const navLinks = document.querySelectorAll('.nav__link, .footer__list a[href^="#"]');
  const yearEl = document.querySelector("#ano-atual");

  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  function getScrollOffset() {
    return header ? header.offsetHeight + 8 : 0;
  }

  function scrollToHash(hash, pushHistory) {
    if (!hash || hash === "#") {
      return;
    }
    const target = document.querySelector(hash);
    if (!target) {
      return;
    }
    const top =
      target.getBoundingClientRect().top + window.scrollY - getScrollOffset();
    window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
    if (pushHistory && window.history && window.history.pushState) {
      window.history.pushState(null, "", hash);
    }
  }

  function closeMobileNav() {
    if (!nav || !navToggle) {
      return;
    }
    nav.classList.remove("is-open");
    navToggle.setAttribute("aria-expanded", "false");
    navToggle.setAttribute("aria-label", "Abrir menu");
    document.body.classList.remove("nav-open");
  }

  function openMobileNav() {
    if (!nav || !navToggle) {
      return;
    }
    nav.classList.add("is-open");
    navToggle.setAttribute("aria-expanded", "true");
    navToggle.setAttribute("aria-label", "Fechar menu");
    document.body.classList.add("nav-open");
  }

  if (navToggle && nav) {
    navToggle.addEventListener("click", function () {
      const expanded = navToggle.getAttribute("aria-expanded") === "true";
      if (expanded) {
        closeMobileNav();
      } else {
        openMobileNav();
      }
    });
  }

  document.addEventListener("click", function (event) {
    const link = event.target.closest('a[href^="#"]');
    if (!link) {
      return;
    }
    const hash = link.getAttribute("href");
    if (!hash || hash === "#") {
      return;
    }
    const id = hash.slice(1);
    if (!document.getElementById(id)) {
      return;
    }
    event.preventDefault();
    closeMobileNav();
    scrollToHash(hash, true);
  });

  window.addEventListener("hashchange", function () {
    scrollToHash(window.location.hash, false);
  });

  if (window.location.hash) {
    window.requestAnimationFrame(function () {
      scrollToHash(window.location.hash, false);
    });
  }

  const sectionIds = ["inicio", "sobre", "acervo", "galeria", "orcamentos"];
  const sections = sectionIds
    .map(function (id) {
      return document.getElementById(id);
    })
    .filter(Boolean);

  if (sections.length && navLinks.length) {
    const observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) {
            return;
          }
          const id = entry.target.id;
          navLinks.forEach(function (link) {
            const href = link.getAttribute("href");
            if (href === "#" + id || (id === "orcamentos" && href === "#orcamentos")) {
              link.classList.add("is-active");
            } else if (link.classList.contains("nav__link")) {
              link.classList.remove("is-active");
            }
          });
        });
      },
      {
        rootMargin: "-" + getScrollOffset() + "px 0px -55% 0px",
        threshold: 0,
      },
    );

    sections.forEach(function (section) {
      observer.observe(section);
    });

    window.addEventListener(
      "resize",
      function () {
        observer.disconnect();
        sections.forEach(function (section) {
          observer.observe(section);
        });
      },
      { passive: true },
    );
  }

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") {
      closeMobileNav();
    }
  });
})();