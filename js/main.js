(function () {
  "use strict";

  function buildWhatsAppUrl(data, includeQuote) {
    const base = String(data.contact.whatsapp.baseUrl || "https://wa.me").replace(
      /\/$/,
      "",
    );
    const number = data.contact.phone.e164;
    let url = base + "/" + number;
    if (includeQuote && data.contact.whatsapp.quoteMessage) {
      url +=
        "?text=" + encodeURIComponent(data.contact.whatsapp.quoteMessage);
    }
    return url;
  }

  function applyNavItems(data, key, prefix) {
    const items = data.nav && data.nav[key];
    if (!Array.isArray(items)) {
      return;
    }
    items.forEach(function (item, index) {
      const el = document.querySelector(
        '[data-site-ref="' + prefix + "-" + index + '"]',
      );
      if (!el) {
        return;
      }
      if (item.href) {
        el.setAttribute("href", item.href);
      }
      if (item.label) {
        el.textContent = item.label;
      }
    });
  }

  function applySiteData(data) {
    if (!data || typeof data !== "object") {
      return;
    }

    if (data.site && data.site.title) {
      document.title = data.site.title;
    }
    if (data.meta) {
      const desc = document.querySelector('meta[name="description"]');
      if (desc && data.meta.description) {
        desc.setAttribute("content", data.meta.description);
      }
      const ogTitle = document.querySelector('meta[property="og:title"]');
      if (ogTitle && data.site && data.site.title) {
        ogTitle.setAttribute("content", data.site.title);
      }
      const ogDesc = document.querySelector('meta[property="og:description"]');
      if (ogDesc && data.meta.ogDescription) {
        ogDesc.setAttribute("content", data.meta.ogDescription);
      }
    }

    const topWa = document.querySelector('[data-site-ref="top-bar-whatsapp"]');
    if (topWa) {
      topWa.setAttribute("href", buildWhatsAppUrl(data, false));
      if (data.social && data.social.whatsapp) {
        topWa.setAttribute("aria-label", data.social.whatsapp.ariaLabel || "");
      }
    }

    const topIg = document.querySelector('[data-site-ref="top-bar-instagram"]');
    if (topIg && data.social && data.social.instagram) {
      topIg.setAttribute("href", data.social.instagram.url || "");
      topIg.setAttribute("aria-label", data.social.instagram.ariaLabel || "");
    }

    const logoLabel =
      data.site && data.site.name ? data.site.name + " — início" : "";
    document.querySelectorAll('[data-site-ref="logo-link"]').forEach(function (el) {
      if (logoLabel) {
        el.setAttribute("aria-label", logoLabel);
      }
    });
    document
      .querySelectorAll('[data-site-ref="logo-text"], [data-site-ref="logo-text-footer"]')
      .forEach(function (el) {
        if (data.site && data.site.nameDisplay) {
          el.textContent = data.site.nameDisplay;
        }
      });

    applyNavItems(data, "header", "nav-header");
    applyNavItems(data, "footer", "nav-footer");

    const heroCta = document.querySelector('[data-site-ref="cta-hero"]');
    if (heroCta) {
      heroCta.setAttribute("href", buildWhatsAppUrl(data, true));
      if (data.ctas && data.ctas.hero && data.ctas.hero.label) {
        heroCta.textContent = data.ctas.hero.label;
      }
    }

    const orcCta = document.querySelector('[data-site-ref="cta-orcamentos"]');
    if (orcCta) {
      orcCta.setAttribute("href", buildWhatsAppUrl(data, true));
      if (data.ctas && data.ctas.orcamentos && data.ctas.orcamentos.label) {
        orcCta.textContent = data.ctas.orcamentos.label;
      }
    }

    const footerWa = document.querySelector('[data-site-ref="footer-whatsapp"]');
    if (footerWa) {
      footerWa.setAttribute("href", buildWhatsAppUrl(data, false));
      if (data.footer && data.footer.whatsappLabel) {
        footerWa.textContent = data.footer.whatsappLabel;
      }
    }

    const footerEmail = document.querySelector('[data-site-ref="footer-email"]');
    if (footerEmail && data.contact && data.contact.email) {
      footerEmail.setAttribute("href", "mailto:" + data.contact.email);
      footerEmail.textContent = data.contact.email;
    }

    const footerIg = document.querySelector('[data-site-ref="footer-instagram"]');
    if (footerIg && data.social && data.social.instagram) {
      footerIg.setAttribute("href", data.social.instagram.url || "");
      footerIg.textContent = data.social.instagram.handle || "";
    }

    const copyrightName = document.querySelector(
      '[data-site-ref="copyright-name"]',
    );
    if (copyrightName && data.site && data.site.copyrightName) {
      copyrightName.textContent = data.site.copyrightName;
    }
  }

  function initSiteBehavior() {
    const header = document.querySelector(".site-header");
    const nav = document.querySelector("#nav-principal");
    const navToggle = document.querySelector(".nav-toggle");
    const navLinks = document.querySelectorAll(
      '.nav__link, .footer__list a[href^="#"]',
    );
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
              if (
                href === "#" + id ||
                (id === "orcamentos" && href === "#orcamentos")
              ) {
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
  }

  function boot() {
    const dataUrl = new URL("site-data.json", document.baseURI).href;
    fetch(dataUrl)
      .then(function (response) {
        if (!response.ok) {
          throw new Error("site-data.json " + response.status);
        }
        return response.json();
      })
      .then(function (data) {
        applySiteData(data);
      })
      .catch(function (err) {
        console.warn("Could not load site data:", err);
      })
      .finally(function () {
        initSiteBehavior();
      });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();