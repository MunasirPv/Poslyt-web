const { test, expect } = require("@playwright/test");

const pages = ["index.html", "pos.html", "admin.html", "demo.html", "privacy-policy.html", "terms.html"];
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
  await expect(page.getByRole("link", { name: "Point of sale" }).first()).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
});

test.describe("demo form", () => {
  test.beforeEach(async ({ page }) => {
    await page.route("https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit", (route) => route.fulfill({ contentType: "application/javascript", body: "window.turnstile={render:function(el,o){o.callback('test-token');return 1},reset:function(){}};" }));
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
    await page.locator("#name").fill("Taylor Reed");
    await page.locator("#phone").fill("+971 50 000 0000");
    await page.getByRole("button", { name: "Request my demo" }).click();
    await expect(page.locator("[data-form-status]")).toContainText("confirmed");
    await expect(page.locator("#name")).toHaveValue("");
    expect(requests).toBe(1);
  });

  test("preserves fields when the API rejects the request", async ({ page }) => {
    await page.route("**/api/v1/public/inquiries", (route) => route.fulfill({ status: 429, contentType: "application/json", body: JSON.stringify({ success: false, code: "rate_limited", message: "Try later" }) }));
    await page.goto("/demo.html");
    await page.locator("#name").fill("Taylor Reed");
    await page.locator("#phone").fill("+971 50 000 0000");
    await page.getByRole("button", { name: "Request my demo" }).click();
    await expect(page.locator("[data-form-status]")).toContainText("Too many requests");
    await expect(page.locator("#name")).toHaveValue("Taylor Reed");
  });
});
