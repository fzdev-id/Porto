(() => {
  const root = document.documentElement;

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return;
  }

  if (!root.classList.contains("intro-pending")) {
    root.classList.add("page-transition-ready");
  }
  window.addEventListener("pageshow", () => {
    root.classList.remove("page-transition-leaving");
  });

  document.addEventListener("click", (event) => {
    const target = event.target;
    const link = target instanceof Element ? target.closest("a[href]") : null;

    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      !link ||
      (link.target && link.target !== "_self") ||
      link.hasAttribute("download")
    ) {
      return;
    }

    const destination = new URL(link.href, window.location.href);

    if (
      destination.origin !== window.location.origin ||
      (destination.protocol !== "http:" &&
        destination.protocol !== "https:" &&
        destination.protocol !== "file:")
    ) {
      return;
    }

    if (
      destination.pathname === window.location.pathname &&
      destination.search === window.location.search
    ) {
      return;
    }

    event.preventDefault();
    root.classList.add("page-transition-leaving");
    window.setTimeout(() => window.location.assign(destination.href), 180);
  });
})();
