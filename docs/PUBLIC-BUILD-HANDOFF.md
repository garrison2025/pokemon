# Public build handoff (V39)

V38 merged at 70f373828a2dafccb801d9c6aaaa756ed1f6233c after workflow 46236935008 passed. Real static catalog: 1,351 records, gzip 73,516 bytes; evolution: 702 rules, gzip 13,335 bytes. Evidence is isolated browser review, not approval to redistribute.

## Ordinary preview
Keep Cloudflare Pages build command `npm run build`, output `dist`, Node 22. No production data or advertising is enabled by V39. Restrict access to private previews using hosting controls; noindex alone is not private.

## Explicit public build
1. Confirm the independent production domain and working rights-notice mailbox. Record the actual confirmation in the route manifest's productionOrigin, rightsContactEmail and rightsContactEvidence fields.
2. Review the necessary factual data, descriptive naming, original content, dependency notices and GO sources as groups in ASSET_RIGHTS_REGISTER.csv. Record actual public-use basis, evidence, reviewer, territory and any expiry. Images and cries stay blocked. Record route approvals and the public release decision in the manifest. Set indexing only for approved tools. No commercial approval is inferred.
3. Run `npm ci` and `npm run release:check`. The command reports blockers rather than inventing approval.
4. Only after approval, run `npm run build:public`. It generates a separate dist-public directory from the validated build and versioned static snapshots, updates canonical/OG URLs, robots, sitemap and privacy/contact disclosures, and retains security headers. No advertising or analytics. Unapproved decisions prevent output; incomplete staging is removed. This command builds a candidate; it does not deploy.
5. Review candidate and run live smoke tests on a controlled hosting deployment. After approval set the intended production Pages project to `npm run build:public` and output `dist-public`, bind the actual custom domain, verify DNS/TLS, 301 redirects, 404, canonical, sitemap and cache. Verify actual commit and data digests. Keep branch previews on the ordinary build or protected by hosting access controls. Verify a real rollback using the hosting deployment history.
6. Commercial/ad changes remain a separate approval and PR.

The repository currently contains pending decisions and no confirmed domain/contact. No fake approval, default domain, advertiser ID or third-party art is supplied. Synthetic tests use example.test only. A successful preflight reflects the recorded decisions, not a legal opinion. The actual approved production build and deployment still need end-to-end testing once those inputs exist.

## V40 engineering closeout
V39 passed 73/73 unit tests and all four CI jobs (run 46237493057), then merged at b522c86b9e639cd7cadaefb9934ad07ebe4c1e37. V40 uses shared production assembly in isolated browser QA with synthetic approval records and example.test, testing 13 pages, selective sitemap, checksums, headers, contact/privacy and catalog/evolution. Actual release preflight rejects reserved domains and placeholder evidence. No real approvals or publication settings changed. Real production DNS/TLS, hosting rollback and physical device tests remain external. V31/V34 SERP samples are unverified research leads; geo-specific US verification remains outstanding. No scope expansion.

## V41 final live acceptance
V40 merged at 39b01aed0e5dfdb3efcf4c956c18b1e6af2e568f after all four jobs passed (run 46242046647). The pinned upstream pokemon.csv and pokemon_abilities.csv confirm nine missing alternate form ability records: 10301, 10311, 10312, 10317, 10318, 10319, 10322, 10323, 10324. All default species are covered. These gaps are disclosed in Credits and provenance, not filled with invented values. V41 provides `npm run release:verify-public -- <full deployed commit SHA>` for the real approved domain; it verifies deployed metadata, canonical, robots, CSP, immutable data and actual SHA-256, sitemap, contact, 404 and optional AdSense verification. It can also be used after a rollback to check the expected historical SHA (with the corresponding release decisions and data version). CI exercises the same verifier against a temporary loopback candidate and rejects a wrong commit. No live domain, rollback or actual third-party release approval is represented by this test. No new tools, official art or ad scripts.
