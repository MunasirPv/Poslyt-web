# Poslyt Website

Static public website for the Poslyt restaurant POS billing product and its PoslytAdmin management companion.

## Pages

- `index.html` - POS-first product overview
- `pos.html` - complete PoslytMob billing workflow
- `admin.html` - PoslytAdmin merchant workspace
- `demo.html` - protected demo inquiry form
- `in/` and `ae/` - India and UAE restaurant POS landing pages
- `features/` - focused operational POS workflows
- `resources/` - searchable guide and checklist library
- `privacy-policy.html` and `terms.html` - legal pages

Production uses Vercel clean URLs and the canonical origin `https://www.poslyt.online`.

The supplied official logo source is preserved at `brand-source/poslyt-logo-original.png`. Navigation and favicon placements use the transparent compact mark in `assets/icons/poslyt-cart-mark.png` and `assets/icons/poslyt-cart-favicon.png` so the cart remains legible at small sizes.

## Local preview

```bash
npm install
npm run serve
```

Open `http://127.0.0.1:4173`. The demo form uses Cloudflare's always-pass test widget and targets the local backend at `http://localhost:8080`. Configure that backend with Cloudflare's matching test secret; test tokens are never sent to production.

## Production configuration

1. Create a managed Cloudflare Turnstile widget restricted to `www.poslyt.online` and `poslyt.online`.
2. Add its public site key to Vercel as `TURNSTILE_SITE_KEY`. `npm run build` injects it into `dist/assets/js/config.js` and rejects missing, placeholder, or Cloudflare test keys.
3. Set the matching secret only on PoslytBackend as `TURNSTILE_SECRET_KEY`.
4. Deploy the backend with `APP_ENV=production`, `TURNSTILE_ALLOWED_HOSTNAMES=www.poslyt.online,poslyt.online`, `TURNSTILE_EXPECTED_ACTION=book_demo`, and both website origins in `ALLOWED_ORIGINS`.
5. Deploy the backend first, verify `/health` and `/ready`, then deploy the website.
6. Enable Cloudflare Web Analytics at zone level. No contact-form fields are sent to analytics.

## Verification

```bash
npm run lint
npm run test:links
npm run test:seo
npm test
```

Run `npm run build` with a real `TURNSTILE_SITE_KEY` to perform the same production configuration check used by Vercel.

The shipped site has no JavaScript application runtime. Node dependencies are development-only validation and browser-testing tools.

Search Console, Bing, monthly reporting, content review, and authority work are documented in [docs/SEO_RUNBOOK.md](docs/SEO_RUNBOOK.md).
