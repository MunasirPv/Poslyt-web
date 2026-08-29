(() => {
  const form = document.querySelector("[data-demo-form]");
  if (!form) return;

  const status = document.querySelector("[data-form-status]");
  const submitButton = form.querySelector("button[type='submit']");
  const submitLabel = submitButton?.querySelector("[data-submit-label]");
  const turnstileContainer = document.querySelector("[data-turnstile]");
  const productionApi = "https://api.poslyt.online/api/v1/public/inquiries";
  const localApi = "http://localhost:8080/api/v1/public/inquiries";
  const isLocal = ["localhost", "127.0.0.1", ""].includes(window.location.hostname);
  const apiUrl = isLocal ? localApi : productionApi;
  const localTurnstileKey = "1x00000000000000000000AA";
  const configuredKey = document.querySelector("meta[name='poslyt-turnstile-site-key']")?.content.trim();
  const siteKey = isLocal ? localTurnstileKey : configuredKey;
  let turnstileToken = "";
  let turnstileWidgetId;
  let submitting = false;

  const showStatus = (message, type) => {
    if (!status) return;
    status.textContent = message;
    status.className = `form-status form-status--${type} is-visible`;
    status.setAttribute("role", type === "error" ? "alert" : "status");
    status.focus({ preventScroll: true });
  };

  const clearStatus = () => {
    if (!status) return;
    status.textContent = "";
    status.className = "form-status";
  };

  const setSubmitting = (active) => {
    submitting = active;
    if (!submitButton) return;
    submitButton.disabled = active;
    submitButton.setAttribute("aria-busy", String(active));
    if (submitLabel) submitLabel.textContent = active ? "Sending request..." : "Request my demo";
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
    if (!turnstileContainer || !siteKey || siteKey.includes("REPLACE")) {
      turnstileContainer?.setAttribute("data-unavailable", "true");
      return;
    }
    if (!window.turnstile) {
      window.setTimeout(renderTurnstile, 100);
      return;
    }
    turnstileWidgetId = window.turnstile.render(turnstileContainer, {
      sitekey: siteKey,
      theme: "light",
      size: "flexible",
      callback: (token) => {
        turnstileToken = token;
        clearStatus();
      },
      "expired-callback": () => {
        turnstileToken = "";
        showStatus("The security check expired. Please complete it again.", "error");
      },
      "error-callback": () => {
        turnstileToken = "";
        showStatus("The security check could not load. Please refresh or contact us on WhatsApp.", "error");
      },
    });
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
      showStatus("Your request has been received.", "success");
      form.reset();
      return;
    }

    if (!turnstileToken) {
      showStatus("Please complete the security check before submitting.", "error");
      turnstileContainer?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    const payload = Object.fromEntries(
      Object.keys(fields).map((name) => [name, String(form.elements.namedItem(name)?.value || "").trim()]),
    );
    payload.turnstile_token = turnstileToken;
    payload.website = "";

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
        turnstileToken = "";
        if (window.turnstile && turnstileWidgetId !== undefined) window.turnstile.reset(turnstileWidgetId);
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
    } catch (error) {
      const message = error.name === "AbortError"
        ? "The request timed out. Your details are still here, so you can retry or contact us on WhatsApp."
        : "The service is currently unreachable. Your details are still here, so you can retry or contact us on WhatsApp.";
      showStatus(message, "error");
    } finally {
      window.clearTimeout(timeout);
      setSubmitting(false);
    }
  });

  renderTurnstile();
})();
