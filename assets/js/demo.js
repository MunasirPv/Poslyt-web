(() => {
  const form = document.querySelector("[data-demo-form]");
  if (!form) return;

  const status = document.querySelector("[data-form-status]");
  const submitButton = form.querySelector("button[type='submit']");
  const submitLabel = submitButton?.querySelector("[data-submit-label]");
  const turnstileContainer = document.querySelector("[data-turnstile]");
  const turnstileStatus = document.querySelector("[data-turnstile-status]");
  const turnstileLabel = document.querySelector("[data-turnstile-label]");
  const publicConfig = window.POSLYT_PUBLIC_CONFIG || {};
  const productionApi = publicConfig.inquiryApiUrl;
  const localApi = "http://localhost:8080/api/v1/public/inquiries";
  const isLocal = ["localhost", "127.0.0.1", ""].includes(window.location.hostname);
  const apiUrl = isLocal ? localApi : productionApi;
  const localTurnstileKey = "1x00000000000000000000AA";
  const configuredKey = String(publicConfig.turnstileSiteKey || "").trim();
  const siteKey = isLocal ? localTurnstileKey : configuredKey;
  const turnstileScript = document.querySelector("script[src*='challenges.cloudflare.com/turnstile']");
  const turnstileDeadline = Date.now() + 8000;
  let turnstileToken = "";
  let turnstileWidgetId;
  let submitting = false;
  let challengeUnavailable = false;

  const setChallengeState = (state, message) => {
    turnstileStatus?.setAttribute("data-state", state);
    if (turnstileLabel) turnstileLabel.textContent = message;
  };

  const markChallengeUnavailable = () => {
    if (challengeUnavailable || turnstileWidgetId !== undefined) return;
    challengeUnavailable = true;
    turnstileContainer?.setAttribute("data-unavailable", "true");
    setChallengeState("unavailable", "Security check unavailable. Use WhatsApp or retry after refreshing.");
  };

  turnstileScript?.addEventListener("error", markChallengeUnavailable, { once: true });

  const showStatus = (message, type, source = "form") => {
    if (!status) return;
    status.textContent = message;
    status.className = `form-status form-status--${type} is-visible`;
    status.dataset.source = source;
    status.setAttribute("role", type === "error" ? "alert" : "status");
    status.focus({ preventScroll: true });
  };

  const clearStatus = () => {
    if (!status) return;
    status.textContent = "";
    status.className = "form-status";
    delete status.dataset.source;
  };

  const setSubmitting = (active) => {
    submitting = active;
    if (!submitButton) return;
    submitButton.disabled = active;
    submitButton.setAttribute("aria-busy", String(active));
    if (submitLabel) submitLabel.textContent = active ? "Sending request..." : "Request my demo";
    if (active) setChallengeState("submitting", "Security check complete. Sending request...");
  };

  const fields = {
    name: { required: true, min: 2, max: 100, label: "Name" },
    phone: { required: true, min: 6, max: 32, label: "Phone number" },
    email: { required: false, max: 254, label: "Email address", type: "email" },
    restaurant_name: { required: false, max: 150, label: "Business name" },
    city: { required: false, max: 120, label: "City or region" },
    message: { required: false, max: 1000, label: "Message" },
  };

  const setFieldError = (name, message = "") => {
    const input = form.elements.namedItem(name);
    const error = form.querySelector(`[data-error-for='${name}']`);
    if (!(input instanceof HTMLElement)) return;
    input.setAttribute("aria-invalid", String(Boolean(message)));
    if (error) error.textContent = message;
  };

  const validate = () => {
    let valid = true;
    let firstInvalid;

    Object.entries(fields).forEach(([name, rules]) => {
      const input = form.elements.namedItem(name);
      if (!(input instanceof HTMLInputElement || input instanceof HTMLTextAreaElement)) return;
      const value = input.value.trim();
      let message = "";

      if (rules.required && !value) message = `${rules.label} is required.`;
      else if (rules.min && value && value.length < rules.min) message = `${rules.label} is too short.`;
      else if (value.length > rules.max) message = `${rules.label} must be ${rules.max} characters or fewer.`;
      else if (rules.type === "email" && value && !/^\S+@\S+\.\S+$/.test(value)) message = "Enter a valid email address.";
      else if (name === "phone" && value && !/^[+()\d][+()\d\s.-]{5,31}$/.test(value)) message = "Enter a valid phone number.";

      setFieldError(name, message);
      if (message) {
        valid = false;
        firstInvalid ||= input;
      }
    });

    firstInvalid?.focus();
    return valid;
  };

  const renderTurnstile = () => {
    if (window.POSLYT_TURNSTILE_FAILED) {
      markChallengeUnavailable();
      return;
    }
    if (!turnstileContainer || !apiUrl || !siteKey || siteKey.includes("__TURNSTILE")) {
      markChallengeUnavailable();
      return;
    }
    if (!window.turnstile) {
      if (Date.now() >= turnstileDeadline) {
        markChallengeUnavailable();
        return;
      }
      window.setTimeout(renderTurnstile, 100);
      return;
    }
    turnstileWidgetId = window.turnstile.render(turnstileContainer, {
      sitekey: siteKey,
      action: "book_demo",
      theme: "light",
      size: "flexible",
      callback: (token) => {
        turnstileToken = token;
        setChallengeState("ready", "Security check complete. Ready to submit.");
        if (status?.dataset.source === "challenge") clearStatus();
      },
      "expired-callback": () => {
        turnstileToken = "";
        setChallengeState("expired", "Security check expired. Complete it again to continue.");
        showStatus("The security check expired. Please complete it again.", "error", "challenge");
      },
      "error-callback": () => {
        turnstileToken = "";
        challengeUnavailable = true;
        setChallengeState("unavailable", "Security check unavailable. Use WhatsApp or refresh to retry.");
        showStatus("The security check could not load. Please refresh or contact us on WhatsApp.", "error", "challenge");
      },
    });
  };

  const resetChallenge = () => {
    turnstileToken = "";
    if (window.turnstile && turnstileWidgetId !== undefined) {
      setChallengeState("loading", "Refreshing security check...");
      window.turnstile.reset(turnstileWidgetId);
    }
  };

  form.addEventListener("input", (event) => {
    if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) {
      setFieldError(event.target.name);
    }
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (submitting) return;
    clearStatus();

    if (!validate()) {
      showStatus("Please correct the highlighted fields.", "error");
      return;
    }

    if (form.elements.namedItem("website")?.value) {
      showStatus("We could not submit your request. Please refresh or use WhatsApp.", "error");
      return;
    }

    if (!turnstileToken) {
      const message = challengeUnavailable
        ? "The security check is unavailable. Please refresh or contact us on WhatsApp."
        : "Please complete the security check before submitting.";
      showStatus(message, "error");
      turnstileContainer?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    const payload = Object.fromEntries(
      Object.keys(fields).map((name) => [name, String(form.elements.namedItem(name)?.value || "").trim()]),
    );
    payload.turnstile_token = turnstileToken;
    payload.website = "";
    payload.attribution = window.POSLYT_INQUIRY_ATTRIBUTION || {
      market: "GLOBAL",
      landing_path: window.location.pathname || "/demo",
    };

    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 12000);
    setSubmitting(true);

    try {
      const response = await fetch(apiUrl, {
        method: "POST",
        headers: { Accept: "application/json", "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
      const body = await response.json().catch(() => ({}));

      if (response.status === 201 && body.success === true) {
        form.reset();
        resetChallenge();
        showStatus("Thanks. Your demo request is confirmed and our team will contact you shortly.", "success");
        return;
      }

      if (response.status === 429) {
        showStatus("Too many requests were sent from this connection. Please wait a few minutes or contact us on WhatsApp.", "error");
      } else if (response.status === 422 && body.fields) {
        Object.entries(body.fields).forEach(([name, message]) => setFieldError(name, String(message)));
        showStatus(body.message || "Please review the form and try again.", "error");
      } else {
        showStatus(body.message || "We could not submit your request. Your details are still here, so you can retry or use WhatsApp.", "error");
      }
      resetChallenge();
    } catch (error) {
      const message = error.name === "AbortError"
        ? "The request timed out. Your details are still here, so you can retry or contact us on WhatsApp."
        : "The service is currently unreachable. Your details are still here, so you can retry or contact us on WhatsApp.";
      showStatus(message, "error");
      resetChallenge();
    } finally {
      window.clearTimeout(timeout);
      setSubmitting(false);
    }
  });

  renderTurnstile();
})();
