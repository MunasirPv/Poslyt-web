# Poslyt Website

Static public website for the connected Poslyt restaurant operations platform.

## Pages

- `index.html` - platform overview
- `pos.html` - PoslytMob point of sale
- `admin.html` - PoslytAdmin merchant workspace
- `demo.html` - protected demo inquiry form
- `privacy-policy.html` and `terms.html` - legal pages

Production uses Vercel clean URLs and the canonical origin `https://www.poslyt.online`.

## Local preview

```bash
npm install
npm run serve
```

Open `http://127.0.0.1:4173`. The demo form targets the local backend at `http://localhost:8080`; other hosts target `https://api.poslyt.online`.

## Production configuration

1. Create a Cloudflare Turnstile widget for `www.poslyt.online`.
2. Replace `REPLACE_WITH_PRODUCTION_SITE_KEY` in `demo.html` with the public site key.
3. Set `TURNSTILE_SECRET_KEY` on PoslytBackend.
4. Include `https://www.poslyt.online` and `https://poslyt.online` in backend `ALLOWED_ORIGINS`.
5. Enable Cloudflare Web Analytics at zone level. No contact-form fields are sent to analytics.

## Verification

```bash
npm run lint
npm run test:links
npm test
```

The shipped site has no JavaScript application runtime. Node dependencies are development-only validation and browser-testing tools.
