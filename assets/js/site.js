(() => {
  const attributionKey = "poslyt:first-touch-attribution";
  const requestedMarket = new URLSearchParams(window.location.search).get("market")?.toUpperCase();
  const market = window.location.pathname.startsWith("/in/")
    ? "IN"
    : window.location.pathname.startsWith("/ae/")
      ? "AE"
      : ["IN", "AE"].includes(requestedMarket)
        ? requestedMarket
        : "GLOBAL";

  const captureAttribution = () => {
    try {
      const existing = window.sessionStorage.getItem(attributionKey);
      if (existing) return JSON.parse(existing);
      const query = new URLSearchParams(window.location.search);
      let referrerHost = "";
      if (document.referrer) {
        const referrer = new URL(document.referrer);
        if (referrer.hostname !== window.location.hostname) referrerHost = referrer.hostname.toLowerCase();
      }
      const attribution = {
        market,
        landing_path: window.location.pathname.slice(0, 200) || "/",
        referrer_host: referrerHost.slice(0, 253),
        utm_source: String(query.get("utm_source") || "").slice(0, 100),
        utm_medium: String(query.get("utm_medium") || "").slice(0, 100),
        utm_campaign: String(query.get("utm_campaign") || "").slice(0, 100),
      };
      window.sessionStorage.setItem(attributionKey, JSON.stringify(attribution));
      return attribution;
    } catch {
      return { market, landing_path: window.location.pathname.slice(0, 200) || "/" };
    }
  };

  window.POSLYT_INQUIRY_ATTRIBUTION = captureAttribution();

  const header = document.querySelector("[data-site-header]");
  const menuButton = document.querySelector("[data-menu-toggle]");
  const nav = document.querySelector("[data-nav-links]");
  const menuIcon = menuButton?.querySelector("use");

  const setMenu = (open) => {
    if (!menuButton || !nav) return;
    nav.classList.toggle("is-open", open);
    menuButton.setAttribute("aria-expanded", String(open));
    menuButton.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
    menuIcon?.setAttribute("href", open ? "/assets/icons/lucide.svg#x" : "/assets/icons/lucide.svg#menu");
    document.body.classList.toggle("nav-open", open);
  };

  const updateHeader = () => header?.classList.toggle("is-scrolled", window.scrollY > 8);

  menuButton?.addEventListener("click", () => setMenu(menuButton.getAttribute("aria-expanded") !== "true"));
  nav?.querySelectorAll("a").forEach((link) => link.addEventListener("click", () => setMenu(false)));
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") setMenu(false);
  });
  window.addEventListener("resize", () => {
    if (window.innerWidth > 820) setMenu(false);
  });
  window.addEventListener("scroll", updateHeader, { passive: true });
  updateHeader();

  document.querySelectorAll("[data-current-year]").forEach((node) => {
    node.textContent = String(new Date().getFullYear());
  });
})();
