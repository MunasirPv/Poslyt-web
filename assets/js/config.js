window.POSLYT_PUBLIC_CONFIG = Object.freeze({
  inquiryApiUrl: "https://api.poslyt.online/api/v1/public/inquiries",
  turnstileSiteKey: "__TURNSTILE_SITE_KEY__",
});

window.addEventListener("error", (event) => {
  if (event.target instanceof HTMLScriptElement && event.target.src.includes("challenges.cloudflare.com/turnstile")) {
    window.POSLYT_TURNSTILE_FAILED = true;
  }
}, true);
