const initializeIntroTransition = () => {
  const root = document.documentElement;

  if (!root.classList.contains("intro-pending")) {
    return;
  }

  const overlay = document.querySelector(".intro-overlay");
  const backdrop = overlay && overlay.querySelector(".intro-backdrop");
  const logo = overlay && overlay.querySelector(".intro-logo");
  const headerLogo = document.querySelector(".site-header .brand img");

  if (!overlay || !backdrop || !logo || !headerLogo) {
    console.error("Beranda intro could not start: required logo elements are missing.");
    root.classList.remove("intro-pending");
    if (overlay) {
      overlay.remove();
    }
    return;
  }

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    root.classList.remove("intro-pending");
    overlay.remove();
    return;
  }

  if (typeof logo.animate !== "function" || typeof backdrop.animate !== "function") {
    console.error("Beranda intro could not start: Web Animations API is unavailable.");
    root.classList.remove("intro-pending");
    overlay.remove();
    return;
  }

  const startRect = logo.getBoundingClientRect();
  const targetRect = headerLogo.getBoundingClientRect();

  if (startRect.width === 0 || targetRect.width === 0) {
    console.error("Beranda intro could not start: logo dimensions are unavailable.");
    root.classList.remove("intro-pending");
    overlay.remove();
    return;
  }

  const offsetX = targetRect.left + targetRect.width / 2 - window.innerWidth / 2;
  const offsetY = targetRect.top + targetRect.height / 2 - window.innerHeight / 2;
  const targetScale = targetRect.width / startRect.width;
  const logoAnimation = logo.animate(
    [
      {
        opacity: 0,
        transform: "translate(-50%, -50%) scale(0.84)",
        offset: 0,
        easing: "ease-out",
      },
      {
        opacity: 1,
        transform: "translate(-50%, -50%) scale(1)",
        offset: 1000 / 3000,
        easing: "linear",
      },
      {
        opacity: 1,
        transform: "translate(-50%, -50%) scale(1)",
        offset: 1600 / 3000,
        easing: "cubic-bezier(0.22, 0.78, 0.25, 1)",
      },
      {
        opacity: 1,
        transform: `translate(${offsetX}px, ${offsetY}px) translate(-50%, -50%) scale(${targetScale})`,
        offset: 1,
      },
    ],
    {
      duration: 3000,
      easing: "linear",
      fill: "forwards",
    }
  );

  logoAnimation.onfinish = () => {
    root.classList.remove("intro-pending");
    root.classList.add("intro-revealing");
    const backdropFade = backdrop.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: 420,
      easing: "ease-out",
    });
    backdropFade.onfinish = () => {
      root.classList.remove("intro-revealing");
      overlay.remove();
    };
  };
};

const initializeTikTokPlayers = () => {
  const players = Array.from(document.querySelectorAll("[data-tiktok-player]"));

  if (players.length === 0) {
    console.error("TikTok players could not initialize: no embedded players found.");
    return;
  }

  const loadedPlayers = new WeakSet();

  const sendPlayerMessage = (player, type) => {
    if (!loadedPlayers.has(player) || !player.contentWindow) {
      return;
    }

    player.contentWindow.postMessage(
      { type, value: null, "x-tiktok-player": true },
      "https://www.tiktok.com"
    );
  };

  const stopInitialPlayback = (player) => {
    sendPlayerMessage(player, "mute");
    sendPlayerMessage(player, "pause");
  };

  players.forEach((player) => {
    if (!player.dataset.embedSrc) {
      console.error("TikTok player is missing its embed URL.", player);
      return;
    }

    const embedUrl = new URL(player.dataset.embedSrc);
    embedUrl.searchParams.set("loop", "1");
    embedUrl.searchParams.set("rel", "0");

    player.loading = "eager";
    player.dataset.activeEmbedSrc = embedUrl.href;
    player.addEventListener("load", () => {
      if (player.src !== player.dataset.activeEmbedSrc) {
        return;
      }

      loadedPlayers.add(player);
      stopInitialPlayback(player);
    });
    player.src = embedUrl.href;
  });

  window.addEventListener("message", (event) => {
    if (event.origin !== "https://www.tiktok.com" || !event.data?.["x-tiktok-player"]) {
      return;
    }

    const player = players.find((item) => item.contentWindow === event.source);
    if (!player || player.src !== player.dataset.activeEmbedSrc) {
      return;
    }

    if (event.data.type === "onPlayerReady") {
      loadedPlayers.add(player);
      stopInitialPlayback(player);
      return;
    }

    if (event.data.type === "onPlayerError" || event.data.type === "onError") {
      console.warn("TikTok embed reported a player error.", event.data.value);
      return;
    }

    if (
      (event.data.type === "onStateChange" && event.data.value === 1) ||
      (event.data.type === "onMute" && event.data.value === false) ||
      (event.data.type === "onVolumeChange" && event.data.value > 0)
    ) {
      sendPlayerMessage(player, "mute");
    }
  });
};

const initializeMapPreview = () => {
  const preview = document.querySelector("[data-map-preview]");

  if (!preview) {
    return;
  }

  const controls = [];
  preview.querySelectorAll("[data-map-toggle]").forEach((button) => {
    const detailId = button.getAttribute("aria-controls");
    const detail = detailId && document.getElementById(detailId);

    if (!detail) {
      console.error("Map preview control is missing its detail panel.", button);
      return;
    }

    controls.push({ button, detail });
    button.addEventListener("click", () => {
      const shouldOpen = button.getAttribute("aria-expanded") !== "true";

      controls.forEach((control) => {
        control.button.setAttribute("aria-expanded", "false");
        control.detail.hidden = true;
      });

      if (shouldOpen) {
        button.setAttribute("aria-expanded", "true");
        detail.hidden = false;
      }
    });
  });

  preview.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") {
      return;
    }

    const openControl = controls.find(
      (control) => control.button.getAttribute("aria-expanded") === "true"
    );

    if (!openControl) {
      return;
    }

    openControl.button.setAttribute("aria-expanded", "false");
    openControl.detail.hidden = true;
    openControl.button.focus();
  });

  if (
    window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
    !window.matchMedia("(hover: hover) and (pointer: fine)").matches
  ) {
    return;
  }

  preview.addEventListener(
    "pointermove",
    (event) => {
      if (event.pointerType === "touch") {
        return;
      }

      const bounds = preview.getBoundingClientRect();

      if (bounds.width === 0 || bounds.height === 0) {
        return;
      }

      const horizontalPosition = (event.clientX - bounds.left) / bounds.width - 0.5;
      const verticalPosition = (event.clientY - bounds.top) / bounds.height - 0.5;

      preview.style.setProperty("--map-tilt-y", `${-5 + horizontalPosition * 8}deg`);
      preview.style.setProperty("--map-tilt-x", `${1.5 - verticalPosition * 5}deg`);
    },
    { passive: true }
  );

  const resetTilt = () => {
    preview.style.removeProperty("--map-tilt-x");
    preview.style.removeProperty("--map-tilt-y");
  };

  preview.addEventListener("pointerleave", resetTilt);
  preview.addEventListener("pointercancel", resetTilt);
};

initializeIntroTransition();
initializeTikTokPlayers();
initializeMapPreview();
