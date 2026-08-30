# Poslyt SEO Operations Runbook

## Launch

1. Deploy the backend migration before the website so inquiry attribution can be stored safely.
2. Deploy PoslytAdmin and confirm the inquiry detail shows market, landing path, referrer, and campaign.
3. Deploy the website and verify the canonical host remains `https://www.poslyt.online`.
4. Create DNS-verified Google Search Console and Bing Webmaster Tools properties for `poslyt.online`.
5. Submit `https://www.poslyt.online/sitemap.xml` to both services.
6. Inspect `/`, `/pos`, `/in/restaurant-pos`, `/ae/restaurant-pos`, and `/resources` after deployment.

DNS verification values must come from the account being connected. Do not commit provider verification tokens or create a Google Business Profile without a qualifying public office.

## Monthly Review

Record one complete 28-day period before setting traffic growth targets. Review:

- Non-branded impressions and clicks by page, query, and country.
- Index coverage, canonical selection, crawl failures, and Core Web Vitals.
- Organic demo inquiries by `attribution.market` and `attribution.landing_path`.
- Regional landing-page engagement in Cloudflare Web Analytics.
- Pages with impressions but low click-through rates, then test clearer titles and descriptions.
- Queries ranking between positions 8 and 30, then improve the matching page rather than creating a duplicate.

Never send inquiry names, phone numbers, email addresses, restaurant names, cities, or messages to analytics.

## Content Maintenance

- Review product claims against the current PoslytMob, PoslytBackend, and PoslytAdmin implementation before publishing.
- Update the visible review date and sitemap `lastmod` only when the page receives a meaningful content change.
- Keep screenshots synthetic and free of merchant or customer data.
- Add comparison content only when every feature statement has a dated source.
- Do not publish GST, FTA, VAT-compliant, ZATCA, uptime, speed, support, or customer-count claims without verification and owner approval.

## Authority Work

- Create accurate product profiles only on reputable restaurant-technology and software directories.
- Request links from genuine printer, terminal, implementation, and restaurant-technology partners.
- Publish customer case studies only with written permission and evidence for every metric.
- Reject virtual-address listings, paid link networks, duplicated directory pages, and fabricated reviews.

## GCC Expansion Gates

Add Qatar, Oman, Kuwait, and Bahrain pages only after sales and support availability, local configuration, and unique market content have been verified. Add Arabic or Saudi pages only after professional Arabic product/support readiness and independently verified ZATCA implementation.
