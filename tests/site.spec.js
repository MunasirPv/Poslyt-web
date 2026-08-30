const { test, expect } = require("@playwright/test");

const turnstileScriptUrl = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
const readyTurnstile = `
  window.turnstile = {
    render: function (element, options) {
      window.__turnstileOptions = options;
      setTimeout(function () { options.callback("test-token"); }, 0);
      return 1;
    },
    reset: function () {
      setTimeout(function () { window.__turnstileOptions.callback("retry-token"); }, 0);
    }
  };
`;

async function fillDemoForm(page) {
  await page.locator("#name").fill("Taylor Reed");
  await page.locator("#phone").fill("+971 50 000 0000");
}

const pages = [
  "index.html", "pos.html", "admin.html", "demo.html", "privacy-policy.html", "terms.html",
  "in/restaurant-pos.html", "ae/restaurant-pos.html",
  "features/offline-restaurant-pos.html", "features/kot-kitchen.html", "features/table-billing.html", "features/register-receipts.html",
  "resources/index.html", "resources/restaurant-pos-buying-guide-india.html", "resources/restaurant-pos-buying-guide-uae.html",
  "resources/offline-pos-checklist.html", "resources/kot-kitchen-workflow-guide.html", "resources/register-closing-checklist.html", "resources/receipt-kitchen-printer-guide.html",
];
for (const path of pages) {
  test(`${path} loads without horizontal overflow`, async ({ page }) => {
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(`/${path}`);
    await expect(page.locator("main")).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(1);
    expect(errors).toEqual([]);
  });
}

test("mobile navigation opens and closes", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "mobile", "Mobile-only interaction");
  await page.goto("/index.html");
  const toggle = page.locator("[data-menu-toggle]");
  await expect(toggle).toHaveAccessibleName("Open navigation");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await expect(toggle).toHaveAccessibleName("Close navigation");
  await expect(page.getByRole("link", { name: "POS Billing" }).first()).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
});

test("homepage leads with POS billing and introduces Admin later", async ({ page }) => {
  await page.goto("/index.html");
  await expect(page).toHaveTitle(/Restaurant POS Billing/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("POS billing");
  await expect(page.getByRole("link", { name: /Book a POS demo/i }).first()).toBeVisible();
  await expect(page.locator(".hero-product-frame img")).toHaveAttribute("src", /pos-billing-tablet/);
  const sectionOrder = await page.evaluate(() => {
    const billing = document.querySelector("#workflows");
    const admin = document.querySelector(".admin-companion");
    return Boolean(billing && admin && (billing.compareDocumentPosition(admin) & Node.DOCUMENT_POSITION_FOLLOWING));
  });
  expect(sectionOrder).toBe(true);
});

test("POS page shows the complete captured billing workflow", async ({ page }) => {
  await page.goto("/pos.html");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("first item to final receipt");
  for (const asset of ["pos-billing-tablet", "pos-checkout-phone", "pos-kitchen-tablet", "pos-register-tablet", "pos-sync-tablet"]) {
    await expect(page.locator(`img[src*='${asset}']`).first()).toBeAttached();
  }
});

test("regional pages have reciprocal market links and POS-first headings", async ({ page }) => {
  for (const [path, heading] of [["/in/restaurant-pos.html", /Restaurant billing/], ["/ae/restaurant-pos.html", /Restaurant billing/]]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(heading);
    await expect(page.locator('link[rel="alternate"][hreflang="en-IN"]')).toHaveCount(1);
    await expect(page.locator('link[rel="alternate"][hreflang="en-AE"]')).toHaveCount(1);
    await expect(page.getByRole("link", { name: /Book .*POS demo/i }).first()).toBeVisible();
  }
});

test("resource search filters guides without changing layout", async ({ page }) => {
  await page.goto("/resources/index.html");
  await page.locator("[data-resource-search]").fill("printer");
  await expect(page.locator("[data-resource-card]:visible")).toHaveCount(1);
  await expect(page.locator("[data-resource-status]")).toContainText("1 guide shown");
});

for (const viewport of [
  { width: 360, height: 800 },
  { width: 768, height: 1024 },
  { width: 1280, height: 800 },
  { width: 1440, height: 900 },
]) {
  test(`priority SEO pages fit ${viewport.width}x${viewport.height}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    for (const path of ["/in/restaurant-pos.html", "/ae/restaurant-pos.html", "/resources/index.html"]) {
      await page.goto(path);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow).toBeLessThanOrEqual(1);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    }
  });
}

test.describe("demo form", () => {
  test.beforeEach(async ({ page }) => {
    await page.route(turnstileScriptUrl, (route) => route.fulfill({ contentType: "application/javascript", body: readyTurnstile }));
  });

  test("loads the security check with the required action", async ({ page }) => {
    await page.goto("/demo.html");
    await expect(page.locator("[data-turnstile-status]")).toHaveAttribute("data-state", "ready");
    expect(await page.evaluate(() => window.__turnstileOptions.action)).toBe("book_demo");
  });

  test("shows loading before a challenge is completed", async ({ page }) => {
    await page.unroute(turnstileScriptUrl);
    await page.route(turnstileScriptUrl, (route) => route.fulfill({
      contentType: "application/javascript",
      body: "window.turnstile={render:function(el,o){window.__turnstileOptions=o;return 1},reset:function(){}};",
    }));
    await page.goto("/demo.html");
    await expect(page.locator("[data-turnstile-status]")).toContainText("Loading security check");
  });

  test("reports challenge expiration without clearing fields", async ({ page }) => {
    await page.goto("/demo.html");
    await fillDemoForm(page);
    await page.evaluate(() => window.__turnstileOptions["expired-callback"]());
    await expect(page.locator("[data-turnstile-status]")).toHaveAttribute("data-state", "expired");
    await expect(page.locator("#name")).toHaveValue("Taylor Reed");
  });

  test("offers fallback when the challenge script fails", async ({ page }) => {
    await page.unroute(turnstileScriptUrl);
    await page.route(turnstileScriptUrl, (route) => route.abort("failed"));
    await page.goto("/demo.html");
    await expect(page.locator("[data-turnstile-status]")).toHaveAttribute("data-state", "unavailable");
    await expect(page.getByRole("link", { name: /WhatsApp/ }).first()).toBeVisible();
  });

  test("shows accessible field errors", async ({ page }) => {
    await page.goto("/demo.html");
    await page.getByRole("button", { name: "Request my demo" }).click();
    await expect(page.locator("[data-form-status]")).toContainText("correct the highlighted fields");
    await expect(page.locator("#name")).toHaveAttribute("aria-invalid", "true");
  });

  test("submits once and resets only after confirmed creation", async ({ page }) => {
    let requests = 0;
    await page.route("**/api/v1/public/inquiries", (route) => {
      requests += 1;
      return route.fulfill({ status: 201, contentType: "application/json", body: JSON.stringify({ success: true, message: "Created", id: 42 }) });
    });
    await page.goto("/demo.html");
    await fillDemoForm(page);
    await page.getByRole("button", { name: "Request my demo" }).click();
    await expect(page.locator("[data-form-status]")).toContainText("confirmed");
    await expect(page.locator("#name")).toHaveValue("");
    expect(requests).toBe(1);
  });

  test("sends first-touch market and campaign attribution", async ({ page }) => {
    let requestBody;
    await page.route("**/api/v1/public/inquiries", async (route) => {
      requestBody = route.request().postDataJSON();
      return route.fulfill({ status: 201, contentType: "application/json", body: JSON.stringify({ success: true, message: "Created", id: 46 }) });
    });
    await page.goto("/ae/restaurant-pos?utm_source=google&utm_medium=organic&utm_campaign=uae-pos");
    await page.goto("/demo.html");
    await fillDemoForm(page);
    await page.getByRole("button", { name: "Request my demo" }).click();
    await expect(page.locator("[data-form-status]")).toContainText("confirmed");
    expect(requestBody.attribution).toEqual({
      market: "AE",
      landing_path: "/ae/restaurant-pos",
      referrer_host: "",
      utm_source: "google",
      utm_medium: "organic",
      utm_campaign: "uae-pos",
    });
  });

  test("preserves fields when the API rejects the request", async ({ page }) => {
    await page.route("**/api/v1/public/inquiries", (route) => route.fulfill({ status: 429, contentType: "application/json", body: JSON.stringify({ success: false, code: "rate_limited", message: "Try later" }) }));
    await page.goto("/demo.html");
    await fillDemoForm(page);
    await page.getByRole("button", { name: "Request my demo" }).click();
    await expect(page.locator("[data-form-status]")).toContainText("Too many requests");
    await expect(page.locator("#name")).toHaveValue("Taylor Reed");
  });

  test("preserves fields after a rejected challenge", async ({ page }) => {
    await page.route("**/api/v1/public/inquiries", (route) => route.fulfill({ status: 422, contentType: "application/json", body: JSON.stringify({ success: false, code: "challenge_failed", message: "Complete the security check again." }) }));
    await page.goto("/demo.html");
    await fillDemoForm(page);
    await page.getByRole("button", { name: "Request my demo" }).click();
    await expect(page.locator("[data-form-status]")).toContainText("Complete the security check again");
    await expect(page.locator("#name")).toHaveValue("Taylor Reed");
    await expect(page.locator("[data-turnstile-status]")).toHaveAttribute("data-state", "ready");
  });

  test("maps server field validation without clearing values", async ({ page }) => {
    await page.route("**/api/v1/public/inquiries", (route) => route.fulfill({ status: 422, contentType: "application/json", body: JSON.stringify({ success: false, code: "validation_failed", message: "Review the form.", fields: { phone: "Phone is already in use." } }) }));
    await page.goto("/demo.html");
    await fillDemoForm(page);
    await page.getByRole("button", { name: "Request my demo" }).click();
    await expect(page.locator("[data-error-for='phone']")).toContainText("already in use");
    await expect(page.locator("#phone")).toHaveValue("+971 50 000 0000");
  });

  test("preserves fields when the service is offline", async ({ page }) => {
    await page.route("**/api/v1/public/inquiries", (route) => route.abort("internetdisconnected"));
    await page.goto("/demo.html");
    await fillDemoForm(page);
    await page.getByRole("button", { name: "Request my demo" }).click();
    await expect(page.locator("[data-form-status]")).toContainText("unreachable");
    await expect(page.locator("#name")).toHaveValue("Taylor Reed");
  });

  test("preserves fields after timeout", async ({ page }) => {
    await page.addInitScript(() => {
      const nativeSetTimeout = window.setTimeout;
      window.setTimeout = (callback, delay, ...args) => nativeSetTimeout(callback, delay === 12000 ? 25 : delay, ...args);
    });
    await page.route("**/api/v1/public/inquiries", async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 250));
      return route.fulfill({ status: 504, contentType: "application/json", body: "{}" });
    });
    await page.goto("/demo.html");
    await fillDemoForm(page);
    await page.getByRole("button", { name: "Request my demo" }).click();
    await expect(page.locator("[data-form-status]")).toContainText("timed out");
    await expect(page.locator("#name")).toHaveValue("Taylor Reed");
  });

  test("allows retry after a server failure", async ({ page }) => {
    let requests = 0;
    await page.route("**/api/v1/public/inquiries", (route) => {
      requests += 1;
      const status = requests === 1 ? 500 : 201;
      const body = requests === 1
        ? { success: false, code: "inquiry_unavailable", message: "Please retry." }
        : { success: true, message: "Created", id: 44 };
      return route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
    });
    await page.goto("/demo.html");
    await fillDemoForm(page);
    await page.getByRole("button", { name: "Request my demo" }).click();
    await expect(page.locator("[data-form-status]")).toContainText("Please retry");
    await expect(page.locator("[data-turnstile-status]")).toHaveAttribute("data-state", "ready");
    await page.getByRole("button", { name: "Request my demo" }).click();
    await expect(page.locator("[data-form-status]")).toContainText("confirmed");
    expect(requests).toBe(2);
  });

  test("ignores duplicate clicks while a request is pending", async ({ page }) => {
    let requests = 0;
    await page.route("**/api/v1/public/inquiries", async (route) => {
      requests += 1;
      await new Promise((resolve) => setTimeout(resolve, 100));
      return route.fulfill({ status: 201, contentType: "application/json", body: JSON.stringify({ success: true, message: "Created", id: 45 }) });
    });
    await page.goto("/demo.html");
    await fillDemoForm(page);
    await page.locator("[data-demo-form]").evaluate((form) => {
      form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
      form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    });
    await expect(page.locator("[data-form-status]")).toContainText("confirmed");
    expect(requests).toBe(1);
  });
});
