# V66 operating closeout — 2026-11-30
## Verified V65 deployment
- PR 70 merged as b6b0a5a484e6c5409e56331fd1931ea5b1bdbe8c; CI 46388390465 completed successfully.
- Live checks in run 46388446005 verified both origins, all 13 routes, 1351 records, 375/1440px browser checks and zero external artwork requests on critterslate.com. The final scan failed on a large raw API form diff, not a live-site failure.
- Three exact upstream examples (650, 1000, 10326) showed only sprites changed between c0b639fa76e4a17054cacbac47f2e6b3ca0e9505 and c3b15c68073036838383cdf47db7832f9683fc0e. This is a sample, not a full audit. The revised scan must classify every changed form before any pin is promoted.
- Monthly schedule: 1st at 01:23 UTC (09:23 Taipei); GitHub only. No additional automation service. The first real scheduled execution is still unverified.
## Remaining owner-side steps (no fabricated evidence)
1. Cloudflare DNS + redirect: use https://developers.cloudflare.com/pages/how-to/www-redirect/ ; www -> https://critterslate.com, 301, preserve path and query. Verify a deep link and query using a real HTTP request.
2. Mail: test message CS-V65-20261130 sent; verify actual routed destination receipt independently, not the Sent folder or MX record.
3. Search Console: add Domain property critterslate.com, use the exact Google-issued DNS verification record (https://support.google.com/webmasters/answer/9008080), verify property. Import into Bing Webmaster Tools via https://www2.bing.com/webmasters/help/add-and-verify-site-12184f8b . Only submit sitemap after public release is approved and verified.
4. Keep pending rights and indexing flags unchanged; no official art/cry rights or blanket game-data commercial permissions are asserted. Follow docs/RELEASE.md and rights register. Separate index/ads gates.
5. Preserve old Pages origin local history; no blanket redirect until users can export relevant records and both deployment workflows are adapted. Existing preview artwork is an unresolved rights risk. Retire it in a separately tested change; do not represent noindex as authorization.
6. AdSense: apply only after public site and rights/privacy scope are verified. Never invent publisher ID or enable ads before approval.
