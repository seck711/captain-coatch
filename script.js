(function () {
  var header = document.querySelector(".site-header");
  var nav = document.querySelector(".site-nav");
  var toggle = document.querySelector(".nav-toggle");
  var yearEl = document.getElementById("year");

  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  // Plats du jour (publiés depuis /admin)
  function showPlats(plats) {
    var grid = document.getElementById("plats-du-jour");
    var model = document.getElementById("plat-modele");
    var openButton = document.getElementById("voir-plats");
    if (!grid || !plats || !plats.length) return;

    plats.forEach(function (plat) {
      var card = model.content.cloneNode(true);
      var photo = card.querySelector("img");
      photo.src = "/api/plat-photo/" + plat.photo;
      photo.alt = plat.nom;
      card.querySelector("h3").textContent = plat.nom;
      card.querySelector(".plat-description").textContent = plat.description;
      card.querySelector(".plat-prix").textContent = plat.prix;
      card.querySelector("a").href =
        "https://wa.me/221773359063?text=" +
        encodeURIComponent(
          "Bonjour Captain Coach, je suis intéressé(e) par ce plat : " + plat.nom + "."
        );
      grid.appendChild(card);
    });

    // 1 plat : grande carte · 2 ou 4 : deux colonnes · sinon : trois colonnes
    if (plats.length === 1) grid.classList.add("plats--un");
    else if (plats.length === 2 || plats.length === 4) grid.classList.add("plats--deux");

    function openPlats() {
      grid.hidden = false;
      openButton.setAttribute("aria-expanded", "true");
      grid.scrollIntoView({ block: "start" });
    }

    document.getElementById("demander-plats").hidden = true;
    openButton.hidden = false;
    openButton.addEventListener("click", openPlats);
    if (window.location.hash === "#plats-du-jour") openPlats();
  }

  fetch("/api/plat")
    .then(function (response) {
      return response.ok ? response.json() : {};
    })
    .then(function (data) {
      showPlats(data.plats);
    })
    .catch(function () {
      // Sans réponse du serveur, le bouton « Demander les plats du jour » reste affiché
    });

  var HERO_IMG_WIDTH = 1600;
  var GALLERY_IMG_WIDTH = 900;
  var LIGHTBOX_IMG_WIDTH = 1920;

  function useImageCdn() {
    var host = window.location.hostname;
    return (
      host !== "localhost" &&
      host !== "127.0.0.1" &&
      window.location.protocol !== "file:"
    );
  }

  function toSitePath(src) {
    if (!src || src.indexOf("http") === 0) return src;
    return src.charAt(0) === "/" ? src : "/" + src;
  }

  function optimizedImageUrl(src, width) {
    if (!src || !useImageCdn() || !/\.(jpe?g|png)$/i.test(src)) return src;
    return (
      "/.netlify/images?url=" +
      encodeURIComponent(toSitePath(src)) +
      "&w=" +
      width +
      "&fm=webp&q=80"
    );
  }

  function resolveImageSrc(src, width) {
    if (!src) return src;
    if (useImageCdn()) return optimizedImageUrl(src, width);
    if (/\.jpe?g$/i.test(src)) return src.replace(/\.jpe?g$/i, ".webp");
    return src;
  }

  function setImageSrc(img, src, width, options) {
    if (!img || !src) return;
    options = options || {};
    var resolved = options.direct
      ? src
      : resolveImageSrc(src, width);
    img.onerror = null;
    img.src = resolved;
    if (resolved !== src) {
      img.onerror = function () {
        img.onerror = null;
        img.src = src;
      };
    }
  }

  var GALLERY_FEATURED = [
    "PHOTO-2023-12-19-16-13-51.jpg",
    "PHOTO-2023-12-27-15-29-34.jpg",
    "PHOTO-2024-01-26-22-02-23.jpg",
    "PHOTO-2024-07-04-21-14-07.jpg",
    "PHOTO-2024-07-06-13-14-51 (1).jpg",
    "PHOTO-2024-07-11-21-45-24.jpg",
    "PHOTO-2025-07-04-22-13-27.jpg",
    "PHOTO-2026-05-15-16-18-51.jpg",
    "PHOTO-2025-07-02-19-47-20.jpg",
    "PHOTO-2024-12-25-00-25-37.jpg",
    "PHOTO-2026-05-15-22-04-34.jpg",
  ];
  // 11 photos + la carte « Autres photos » = 12 cases (grille toujours complète)

  function galleryFileName(src) {
    if (!src) return "";
    try {
      return decodeURIComponent(src.split("?")[0].split("/").pop());
    } catch (e) {
      return src.split("/").pop();
    }
  }

  function isFeaturedGalleryPhoto(src) {
    return GALLERY_FEATURED.indexOf(galleryFileName(src)) !== -1;
  }

  var galleryGrid = document.querySelector(".gallery-grid--photos");
  var featuredFigures = [];
  var hiddenFigures = [];

  if (galleryGrid) {
    galleryGrid
      .querySelectorAll(".gallery-item:not(.gallery-item-more)")
      .forEach(function (figure) {
        var img = figure.querySelector("img");
        var rawSrc = img && img.getAttribute("src");
        if (isFeaturedGalleryPhoto(rawSrc)) {
          featuredFigures.push({
            figure: figure,
            order: GALLERY_FEATURED.indexOf(galleryFileName(rawSrc)),
          });
        } else {
          figure.classList.add("gallery-item--hidden");
          hiddenFigures.push(figure);
        }
      });

    featuredFigures.sort(function (a, b) {
      return a.order - b.order;
    });

    featuredFigures.forEach(function (entry) {
      galleryGrid.appendChild(entry.figure);
    });
    hiddenFigures.forEach(function (figure) {
      galleryGrid.appendChild(figure);
    });
  }

  function enhanceContentImages() {
    document
      .querySelectorAll(
        ".gallery-item img[src], .about-portrait img[src], .about-intro img[src]"
      )
      .forEach(function (img) {
        var raw = img.getAttribute("src");
        if (!raw || raw.indexOf("images/") === -1) return;
        img.setAttribute("data-raw-src", raw);
        img.setAttribute("decoding", "async");
        if (img.closest(".gallery-item")) {
          img.setAttribute(
            "sizes",
            "(max-width: 700px) 100vw, (max-width: 1100px) 50vw, 360px"
          );
          setImageSrc(img, raw, GALLERY_IMG_WIDTH, { direct: true });
        } else {
          setImageSrc(img, raw, GALLERY_IMG_WIDTH);
        }
      });
  }

  enhanceContentImages();

  var motionOk = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Barre de progression de lecture + légère profondeur des photos
  (function scrollEffects() {
    var bar = document.createElement("div");
    bar.className = "scroll-progress";
    bar.setAttribute("aria-hidden", "true");
    document.body.appendChild(bar);

    var parallax = motionOk
      ? Array.prototype.slice.call(
          document.querySelectorAll(".about-portrait-frame img, .bento-photo-bg")
        )
      : [];
    var ticking = false;

    // Flèche « retour en haut » : anneau qui se remplit pendant la lecture
    var topButton = document.getElementById("back-to-top");
    var topProgress = topButton && topButton.querySelector(".back-to-top-progress");
    if (topButton) {
      topButton.hidden = false;
      topButton.addEventListener("click", function () {
        topButton.classList.add("is-launching");
        window.setTimeout(function () {
          topButton.classList.remove("is-launching");
        }, 700);
        window.scrollTo({ top: 0, behavior: motionOk ? "smooth" : "auto" });
        var home = document.getElementById("accueil");
        if (home) home.focus({ preventScroll: true });
      });
    }

    function update() {
      ticking = false;
      var max = document.documentElement.scrollHeight - window.innerHeight;
      var ratio = max > 0 ? Math.min(window.scrollY / max, 1) : 0;
      bar.style.transform = "scaleX(" + ratio + ")";
      if (topButton) {
        topButton.classList.toggle("is-shown", window.scrollY > window.innerHeight * 0.9);
        topButton.classList.toggle("is-bottom", ratio > 0.97);
        topProgress.style.strokeDashoffset = String(100 - ratio * 100);
      }
      var vh = window.innerHeight;
      parallax.forEach(function (img) {
        var r = img.parentElement.getBoundingClientRect();
        if (r.bottom < 0 || r.top > vh) return;
        var progress = (r.top + r.height / 2 - vh / 2) / vh; // -1 … 1
        img.style.translate = "0 " + (progress * -6).toFixed(2) + "%";
      });
    }

    function request() {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(update);
      }
    }

    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", request);
    update();
  })();

  // Cartes qui s'inclinent en suivant la souris (ordinateur seulement)
  (function tiltCards() {
    if (!motionOk || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    var selector = ".exemple, .plat, .credential-card, .about-card, .bento-item";
    document.addEventListener("pointermove", function (e) {
      var card = e.target.closest && e.target.closest(selector);
      if (!card) return;
      var r = card.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width - 0.5;
      var y = (e.clientY - r.top) / r.height - 0.5;
      card.classList.add("is-tilting");
      card.style.setProperty("--ry", (x * 8).toFixed(2) + "deg");
      card.style.setProperty("--rx", (y * -8).toFixed(2) + "deg");
      card.style.setProperty("--mx", ((x + 0.5) * 100).toFixed(1) + "%");
      card.style.setProperty("--my", ((y + 0.5) * 100).toFixed(1) + "%");
    });
    document.addEventListener(
      "pointerout",
      function (e) {
        var card = e.target.closest && e.target.closest(selector);
        if (!card || (e.relatedTarget && card.contains(e.relatedTarget))) return;
        card.classList.remove("is-tilting");
        card.style.removeProperty("--rx");
        card.style.removeProperty("--ry");
      },
      true
    );
  })();

  // Apparition en douceur des blocs au défilement
  (function revealOnScroll() {
    if (
      !("IntersectionObserver" in window) ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    var targets = document.querySelectorAll(
      ".section-header, .about-intro > *, .about-subtitle, .credential-card, .about-card, " +
        ".bento-item, .exemple, .nutrition-action, .gallery-grid--photos > .gallery-item, " +
        ".whatsapp-card, .social-panel"
    );
    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.12 }
    );
    targets.forEach(function (el) {
      var siblings = el.parentElement ? el.parentElement.children : [];
      var index = Array.prototype.indexOf.call(siblings, el);
      el.style.transitionDelay = String(Math.min(index, 3) * 90) + "ms";
      el.classList.add("reveal");
      observer.observe(el);
    });
  })();

  function onScroll() {
    if (!header) return;
    header.classList.toggle("is-scrolled", window.scrollY > 24);
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      toggle.setAttribute(
        "aria-label",
        open ? "Fermer le menu" : "Ouvrir le menu"
      );
    });

    nav.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () {
        nav.classList.remove("is-open");
        toggle.setAttribute("aria-expanded", "false");
        toggle.setAttribute("aria-label", "Ouvrir le menu");
      });
    });
  }

  var heroSlides = document.querySelectorAll(".hero-slide");
  if (heroSlides.length > 1) {
    var heroIndex = 0;
    var heroIntervalMs = 3000;
    var heroTimer = null;
    var heroPhotos = document.querySelectorAll(".hero-slide-photo");

    function showHeroSlide(index) {
      heroSlides.forEach(function (slide, i) {
        slide.classList.toggle("is-active", i === index);
      });
      heroIndex = index;
    }

    var nextHeroSlide;

    function startHeroSlideshow() {
      if (heroTimer) clearInterval(heroTimer);
      heroTimer = setInterval(nextHeroSlide, heroIntervalMs);
    }

    function stopHeroSlideshow() {
      if (heroTimer) {
        clearInterval(heroTimer);
        heroTimer = null;
      }
    }

    var prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    );

    function tryStartHeroSlideshow() {
      if (!prefersReducedMotion.matches) startHeroSlideshow();
    }

    showHeroSlide(0);

    // Photos chargées une à une : la première tout de suite, chaque suivante
    // juste avant d'être affichée (au lieu des 11 dès l'ouverture du site).
    var HERO_SLIDE_WIDTH = window.innerWidth <= 768 ? 900 : HERO_IMG_WIDTH;

    function loadHeroPhoto(img) {
      var raw = img && img.getAttribute("data-src");
      if (!raw) return;
      img.removeAttribute("data-src");
      setImageSrc(img, raw, HERO_SLIDE_WIDTH);
    }

    function isHeroPhotoReady(img) {
      return !img || (!img.getAttribute("data-src") && img.complete && img.naturalWidth > 0);
    }

    nextHeroSlide = function () {
      var next = (heroIndex + 1) % heroSlides.length;
      var img = heroPhotos[next];
      if (!isHeroPhotoReady(img)) {
        loadHeroPhoto(img); // pas encore prête : on la montrera au tour suivant
        return;
      }
      showHeroSlide(next);
      loadHeroPhoto(heroPhotos[(next + 1) % heroSlides.length]);
    };

    var firstHero = heroPhotos[0];
    function onFirstHeroReady() {
      loadHeroPhoto(heroPhotos[1]);
      tryStartHeroSlideshow();
    }
    if (!firstHero || firstHero.complete) onFirstHeroReady();
    else {
      firstHero.addEventListener("load", onFirstHeroReady, { once: true });
      firstHero.addEventListener("error", onFirstHeroReady, { once: true });
    }

    prefersReducedMotion.addEventListener("change", function (e) {
      if (e.matches) stopHeroSlideshow();
      else tryStartHeroSlideshow();
    });

    document.addEventListener("visibilitychange", function () {
      if (document.hidden) stopHeroSlideshow();
      else tryStartHeroSlideshow();
    });
  }

  var lightbox = document.getElementById("lightbox");
  var lightboxImg = lightbox && lightbox.querySelector(".lightbox-img");
  var lightboxCaption = lightbox && lightbox.querySelector(".lightbox-caption");
  var lightboxClose = lightbox && lightbox.querySelector(".lightbox-close");
  var lightboxPrev = lightbox && lightbox.querySelector(".lightbox-prev");
  var lightboxNext = lightbox && lightbox.querySelector(".lightbox-next");
  var lightboxFigure = lightbox && lightbox.querySelector(".lightbox-figure");
  var lightboxCounter = lightbox && lightbox.querySelector(".lightbox-counter");
  var galleryItems = [];
  var lightboxIndex = 0;
  var lastFocusedEl = null;
  var didSwipe = false;
  var touchStartX = 0;
  var touchStartY = 0;

  var galleryTriggers = galleryGrid
    ? galleryGrid.querySelectorAll(
        ".gallery-item:not(.gallery-item-more) .gallery-trigger"
      )
    : [];

  galleryTriggers.forEach(function (trigger) {
    var figure = trigger.closest(".gallery-item");
    var img = trigger.querySelector("img");
    var captionEl = figure && figure.querySelector("figcaption");
    if (!img) return;

    var rawSrc =
      img.getAttribute("data-raw-src") || img.getAttribute("src");
    galleryItems.push({
      rawSrc: rawSrc,
      alt: img.getAttribute("alt") || "",
      caption: captionEl ? captionEl.textContent : "",
    });

    trigger.addEventListener("click", function () {
      var index = galleryItems.findIndex(function (item) {
        return item.rawSrc === rawSrc;
      });
      openLightbox(index >= 0 ? index : 0);
    });
  });

  function updateLightboxCounter() {
    if (!lightboxCounter || !galleryItems.length) return;
    lightboxCounter.textContent =
      String(lightboxIndex + 1) + " / " + String(galleryItems.length);
  }

  function showLightboxSlide(index) {
    if (!lightbox || !lightboxImg || !galleryItems.length) return;
    lightboxIndex = (index + galleryItems.length) % galleryItems.length;
    var item = galleryItems[lightboxIndex];
    setImageSrc(lightboxImg, item.rawSrc, LIGHTBOX_IMG_WIDTH, { direct: true });
    lightboxImg.alt = item.alt;
    if (lightboxCaption) {
      lightboxCaption.textContent = item.caption;
      lightboxCaption.hidden = !item.caption;
    }
    updateLightboxCounter();
  }

  function openLightbox(index) {
    if (!lightbox) return;
    lastFocusedEl = document.activeElement;
    showLightboxSlide(index);
    lightbox.hidden = false;
    document.body.style.overflow = "hidden";
    if (lightboxClose) lightboxClose.focus();
  }

  function closeLightbox() {
    if (!lightbox) return;
    lightbox.hidden = true;
    document.body.style.overflow = "";
    if (lightboxImg) lightboxImg.src = "";
    if (lastFocusedEl && lastFocusedEl.focus) lastFocusedEl.focus();
  }

  if (lightboxClose) {
    lightboxClose.addEventListener("click", closeLightbox);
  }

  if (lightboxPrev) {
    lightboxPrev.addEventListener("click", function () {
      showLightboxSlide(lightboxIndex - 1);
    });
  }

  if (lightboxNext) {
    lightboxNext.addEventListener("click", function () {
      showLightboxSlide(lightboxIndex + 1);
    });
  }

  if (lightbox) {
    lightbox.addEventListener("click", function (e) {
      if (didSwipe) {
        didSwipe = false;
        return;
      }
      if (e.target === lightbox) closeLightbox();
    });

    document.addEventListener("keydown", function (e) {
      if (lightbox.hidden) return;
      if (e.key === "Escape") closeLightbox();
      if (e.key === "ArrowLeft") showLightboxSlide(lightboxIndex - 1);
      if (e.key === "ArrowRight") showLightboxSlide(lightboxIndex + 1);
    });
  }

  if (lightboxFigure) {
    lightboxFigure.addEventListener(
      "touchstart",
      function (e) {
        if (lightbox.hidden || !e.changedTouches.length) return;
        touchStartX = e.changedTouches[0].screenX;
        touchStartY = e.changedTouches[0].screenY;
        didSwipe = false;
      },
      { passive: true }
    );

    lightboxFigure.addEventListener(
      "touchend",
      function (e) {
        if (lightbox.hidden || !e.changedTouches.length) return;
        var deltaX = e.changedTouches[0].screenX - touchStartX;
        var deltaY = e.changedTouches[0].screenY - touchStartY;
        var threshold = 48;

        if (
          Math.abs(deltaX) > threshold &&
          Math.abs(deltaX) > Math.abs(deltaY)
        ) {
          didSwipe = true;
          if (deltaX < 0) showLightboxSlide(lightboxIndex + 1);
          else showLightboxSlide(lightboxIndex - 1);
        }
      },
      { passive: true }
    );
  }

  if (galleryGrid && hiddenFigures.length > 0) {
    var extraCount = hiddenFigures.length;
    var anchorPhoto =
      featuredFigures.length > 0
        ? featuredFigures[featuredFigures.length - 1].figure
        : null;
    var previewFigure = hiddenFigures[0];
    var previewImg =
      previewFigure && previewFigure.querySelector("img");
    var previewSrc =
      previewImg &&
      (previewImg.getAttribute("data-raw-src") ||
        previewImg.getAttribute("src"));
    var firstHiddenIndex = featuredFigures.length;
    var moreCard = document.createElement("figure");
    moreCard.className = "gallery-item gallery-item-more";
    var galleryMoreBtn = document.createElement("button");
    galleryMoreBtn.type = "button";
    galleryMoreBtn.className = "gallery-more-card";
    galleryMoreBtn.id = "gallery-more-btn";
    galleryMoreBtn.setAttribute(
      "aria-label",
      "Voir " + String(extraCount) + " autres photos"
    );
    if (previewSrc) {
      var bgImg = document.createElement("img");
      bgImg.className = "gallery-more-bg";
      bgImg.src = previewSrc;
      bgImg.alt = "";
      bgImg.setAttribute("aria-hidden", "true");
      bgImg.decoding = "async";
      galleryMoreBtn.appendChild(bgImg);
    }

    var moreOverlay = document.createElement("span");
    moreOverlay.className = "gallery-more-overlay";
    moreOverlay.setAttribute("aria-hidden", "true");
    galleryMoreBtn.appendChild(moreOverlay);

    var moreContent = document.createElement("span");
    moreContent.className = "gallery-more-content";
    moreContent.innerHTML =
      '<span class="gallery-more-icon" aria-hidden="true">+</span>' +
      '<span class="gallery-more-label">Autres photos</span>' +
      '<span class="gallery-more-count">(' +
      String(extraCount) +
      ")</span>";
    galleryMoreBtn.appendChild(moreContent);

    galleryMoreBtn.addEventListener("click", function () {
      openLightbox(firstHiddenIndex);
    });
    moreCard.appendChild(galleryMoreBtn);
    if (anchorPhoto) {
      anchorPhoto.insertAdjacentElement("afterend", moreCard);
    } else {
      galleryGrid.appendChild(moreCard);
    }
  }
})();
