/* SAEED.EXE v5 — boot, navigation, tour facade, easter eggs */

(function () {
  if (window.top !== window.self) {
    try {
      window.top.location = window.self.location.href;
    } catch (e) {}
  }

  document.documentElement.classList.add("js");

  function assetUrl(path) {
    try {
      return new URL(path, document.baseURI).href;
    } catch (e) {
      return path;
    }
  }

  document.querySelectorAll("img").forEach((img) => {
    img.addEventListener("error", () => {
      const fallback = img.getAttribute("src");
      if (!fallback || img.dataset.fallbackTried === "1") return;
      img.dataset.fallbackTried = "1";
      const picture = img.closest("picture");
      if (picture) picture.querySelectorAll("source").forEach((source) => source.remove());
      img.src = assetUrl(fallback);
    });
  });

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const splash = document.getElementById("intro-splash");
  const boot = document.getElementById("intro-boot");

  function showSaveToast(text) {
    let toast = document.getElementById("save-toast");
    if (!toast) {
      toast = document.createElement("div");
      toast.id = "save-toast";
      toast.className = "save-toast";
      toast.setAttribute("role", "status");
      document.body.appendChild(toast);
    }
    toast.textContent = text;
    toast.classList.add("show");
    clearTimeout(showSaveToast._t);
    showSaveToast._t = setTimeout(() => toast.classList.remove("show"), 1800);
  }

  function pixelWipe(done) {
    if (reduceMotion) {
      done();
      return;
    }
    const wipe = document.createElement("div");
    wipe.className = "pixel-wipe";
    wipe.setAttribute("aria-hidden", "true");
    for (let i = 0; i < 96; i++) wipe.appendChild(document.createElement("span"));
    document.body.appendChild(wipe);
    requestAnimationFrame(() => {
      [...wipe.children].forEach((cell, i) => {
        cell.style.transitionDelay = (i % 12) * 12 + Math.floor(i / 12) * 10 + "ms";
      });
      wipe.classList.add("is-out");
    });
    setTimeout(() => {
      wipe.remove();
      done();
    }, 620);
  }

  function runBoot() {
    if (!splash || !boot) return;
    if (reduceMotion || (window.location.hash || "").toLowerCase().startsWith("#formal")) {
      boot.classList.add("is-ready");
      splash.classList.add("is-ready");
      return;
    }
    splash.classList.add("is-booting");
    const lines = [...boot.querySelectorAll("p")];
    lines.forEach((line, i) => {
      setTimeout(() => line.classList.add("is-on"), 180 + i * 220);
    });
    setTimeout(() => {
      splash.classList.remove("is-booting");
      splash.classList.add("is-ready");
      boot.classList.add("is-ready");
    }, 180 + lines.length * 220 + 180);
  }

  function startFromSplash(event) {
    if (event) event.preventDefault();
    if (!splash || splash.dataset.started === "1") return;
    splash.dataset.started = "1";
    pixelWipe(() => {
      if (typeof startGame === "function") startGame();
    });
  }

  if (splash) {
    splash.addEventListener("click", startFromSplash);
    splash.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") startFromSplash(e);
    });
    runBoot();
  }

  const lightboxContent = document.getElementById("lightbox-content");
  if (lightboxContent) {
    lightboxContent.addEventListener("click", (e) => e.stopPropagation());
  }
  const lightboxClose = document.querySelector(".lightbox-close");
  if (lightboxClose) {
    lightboxClose.addEventListener("click", () => {
      if (typeof closeLightbox === "function") closeLightbox();
    });
  }

  document.querySelectorAll(".level-card").forEach((card) => {
    card.addEventListener("click", () => {
      if (typeof playPixelSound === "function") playPixelSound("select");
    });
  });

  document.querySelectorAll("[data-goto]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.getAttribute("data-goto");
      const from = btn.getAttribute("data-from");
      if (typeof goToProject === "function") goToProject(target, from || null);
    });
  });

  document.querySelectorAll("[data-return-map]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const slug = btn.getAttribute("data-return-map");
      if (typeof returnToMap === "function") returnToMap(slug);
    });
  });

  const TOUR_ORIGIN = "https://momento360.com/";
  function loadTour(host) {
    const src = host.getAttribute("data-tour-src");
    if (!src || !src.startsWith(TOUR_ORIGIN) || host.dataset.loaded === "1") return;
    host.dataset.loaded = "1";
    const iframe = document.createElement("iframe");
    iframe.src = src;
    iframe.title = "El Abd Booth — 360° Virtual Tour";
    iframe.loading = "lazy";
    iframe.referrerPolicy = "no-referrer";
    iframe.allow = "fullscreen; accelerometer; gyroscope";
    iframe.setAttribute("sandbox", "allow-scripts allow-same-origin");
    iframe.setAttribute("allowfullscreen", "allowfullscreen");
    host.replaceChildren(iframe);
    if (typeof playPixelSound === "function") playPixelSound("select");
  }

  document.querySelectorAll("[data-tour-src]").forEach((host) => {
    const btn = host.querySelector(".tour-launch");
    if (btn) btn.addEventListener("click", () => loadTour(host));
  });

  const dock = document.getElementById("quest-dock");
  if (dock) {
    const links = [...dock.querySelectorAll("a")];
    const sections = links
      .map((link) => document.querySelector(link.getAttribute("href")))
      .filter(Boolean);
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          links.forEach((link) => {
            link.classList.toggle("is-active", link.getAttribute("href") === "#" + entry.target.id);
          });
        });
      },
      { threshold: 0.35 },
    );
    sections.forEach((section) => io.observe(section));
  }

  window.addEventListener("keydown", (e) => {
    if (e.key === "m" || e.key === "M") {
      const audioBtn = document.getElementById("audio-toggle");
      if (audioBtn && document.body.getAttribute("data-mode") !== "formal") audioBtn.click();
    }
  });

  let typed = "";
  window.addEventListener("keydown", (e) => {
    if (e.key.length !== 1) return;
    typed = (typed + e.key.toLowerCase()).slice(-8);
    if (typed.endsWith("saeed")) {
      document.body.classList.toggle("secret-palette");
      showSaveToast("SECRET PALETTE");
      if (typeof playPixelSound === "function") playPixelSound("complete");
    }
    if (typed.endsWith("iddqd")) {
      showSaveToast("GOD MODE? NICE TRY");
      if (typeof playPixelSound === "function") playPixelSound("nav");
    }
  });

  const heroAvatar = document.getElementById("hero-avatar");
  const heroBubble = document.getElementById("hero-bubble");
  const heroLines = ["HEY. I'M SAEED.", "PICK A MISSION.", "CLICK TO JUMP."];
  let heroLine = 0;
  if (heroAvatar) {
    heroAvatar.addEventListener("click", () => {
      if (!reduceMotion) {
        heroAvatar.classList.remove("is-jump");
        void heroAvatar.offsetWidth;
        heroAvatar.classList.add("is-jump");
      }
      if (heroBubble) heroBubble.textContent = "LET'S GO!";
      if (typeof playPixelSound === "function") playPixelSound("select");
    });
    heroAvatar.addEventListener("animationend", (event) => {
      if (event.target === heroAvatar || event.target.classList.contains("hero-sprite")) {
        heroAvatar.classList.remove("is-jump");
      }
    });
  }
  if (heroBubble && !reduceMotion) {
    window.setInterval(() => {
      if (heroAvatar && heroAvatar.classList.contains("is-jump")) return;
      heroLine = (heroLine + 1) % heroLines.length;
      heroBubble.textContent = heroLines[heroLine];
    }, 2800);
  }

  let brandClicks = 0;
  const brand = document.querySelector(".brand");
  if (brand) {
    brand.addEventListener("click", (e) => {
      brandClicks += 1;
      if (brandClicks >= 5) {
        brandClicks = 0;
        showSaveToast("PLAYER 01 SAVED");
        if (typeof addCoins === "function") addCoins(250, brand);
        if (typeof playPixelSound === "function") playPixelSound("complete");
      }
    });
  }
})();
