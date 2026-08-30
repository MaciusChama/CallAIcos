/**
 * CallAIcos — Interacciones principales
 * Navbar, menú móvil, scrollspy, animaciones de aparición y año del footer.
 */
(function () {
  "use strict";

  var nav = document.getElementById("nav");
  var toggle = document.getElementById("nav-toggle");
  var yearEl = document.getElementById("year");

  /* ---------- Enlaces de contacto (placeholders → data real) ---------- */
  // Une los canales de contacto de #contacto y el footer con los datos
  // reales de js/config.js. Mientras haya placeholders, los enlaces
  // apuntan a la sección de contacto para no llevar a páginas rotas.
  var cfg = window.CALLAICOS_CONFIG || {};
  document.querySelectorAll(".js-contact").forEach(function (el) {
    var channel = el.getAttribute("data-channel");
    var href = null;
    var ok = function (v) { return v && v.indexOf("[") !== 0; };
    if (channel === "whatsapp" && ok(cfg.whatsapp)) {
      href = "https://wa.me/" + cfg.whatsapp.replace(/\D/g, "");
    } else if (channel === "telegram" && ok(cfg.telegram)) {
      href = "https://t.me/" + cfg.telegram;
    } else if (channel === "discord" && ok(cfg.discord)) {
      href = cfg.discord;
    } else if (channel === "email" && ok(cfg.email)) {
      href = "mailto:" + cfg.email;
    } else if (channel === "instagram" && ok(cfg.instagram)) {
      href = "https://instagram.com/" + cfg.instagram;
    } else if (channel === "linkedin" && ok(cfg.linkedin)) {
      href = cfg.linkedin.indexOf("http") === 0 ? cfg.linkedin : "https://www.linkedin.com/in/" + cfg.linkedin;
    }
    el.setAttribute("href", href || "#contacto");
    if (!href) el.classList.add("is-placeholder");
  });

  /* ---------- Estado del navbar al hacer scroll ---------- */
  function onScroll() {
    if (!nav) return;
    nav.classList.toggle("is-scrolled", window.scrollY > 12);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- Menú móvil ---------- */
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });

    // Cerrar el menú al pulsar un enlace del interior
    nav.querySelectorAll(".nav__menu a").forEach(function (link) {
      link.addEventListener("click", function () {
        nav.classList.remove("open");
        toggle.setAttribute("aria-expanded", "false");
      });
    });

    // Cerrar con la tecla Escape
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && nav.classList.contains("open")) {
        nav.classList.remove("open");
        toggle.setAttribute("aria-expanded", "false");
        toggle.focus();
      }
    });
  }

  /* ---------- Scrollspy: resalta la sección visible ---------- */
  var spyLinks = Array.prototype.slice.call(document.querySelectorAll(".nav__link[data-spy]"));
  if (spyLinks.length && "IntersectionObserver" in window) {
    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          spyLinks.forEach(function (link) {
            link.classList.toggle(
              "is-active",
              link.getAttribute("href") === "#" + entry.target.id
            );
          });
        });
      },
      { rootMargin: "-40% 0px -55% 0px", threshold: 0 }
    );

    spyLinks.forEach(function (link) {
      var target = document.querySelector(link.getAttribute("href"));
      if (target) observer.observe(target);
    });
  }

  /* ---------- Animaciones de aparición ---------- */
  var revealEls = document.querySelectorAll("[data-reveal]");
  if ("IntersectionObserver" in window) {
    var revealObserver = new IntersectionObserver(
      function (entries, obs) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-in");
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );
    revealEls.forEach(function (el) {
      revealObserver.observe(el);
    });
  } else {
    revealEls.forEach(function (el) {
      el.classList.add("is-in");
    });
  }

  /* ---------- Año en el copyright ---------- */
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }
})();