# V38: static main-series data and release boundary

## Competitor sources checked 2026-11-29

- https://www.poketools.com/about — states pre-fetched PokéAPI data, browser-only tools, static export and Cloudflare CDN.
- https://www.poketools.com/copyright — states independent fan project, source attribution, self-asserted fair-use basis and rights-notice contact. This is evidence of their stated practice, not a license for Creature Atlas.
- https://pokemonlab.co/credits/ — search excerpt describes precompiled PokéAPI CSV as static JSON; full page retrieval failed, so this is supporting context only.
- https://support.pokemon.com/hc/en-us/articles/360000634094-Can-I-use-Pok%C3%A9mon-images-or-materials — updated Jan 30 2026; official policy asks projects not to use its IP and states ordinary requests cannot be reviewed. Do not infer permission from other sites.

## Implemented change

V37 was merged at 225a9e60765fcd444a059cec5fffdbe51140135e after workflow 46235589149 passed. Its isolated snapshot contains 1,351 records (1,025 species, 326 varieties); 641,029 bytes raw / 73,516 bytes gzip. The browser test verified automatic same-origin load, shared teams, cache, demo switching and corruption rejection. V36 live base verification passed. This is isolated review evidence, not public or commercial permission.

V38 extends the same pinned data pipeline to 702 evolution-condition records. Source checksums and version provenance are stored in the private manifest. Evolution is lazy-loaded from one checksum-addressed same-origin file instead of eight upstream CSV requests; ordinary preview remains opt-in and unchanged. Browser tests cover actual Ivysaur level condition, repeated use, and absence of external main-series data requests. GO remains separately on demand. No official sprites, audio or flavor text.

## Production handoff

Use one grouped review for necessary factual fields and descriptive naming; separately evaluate GO data, original content and third-party notices. Do not require individual permission for every numeric value or assume a competitor's disclaimer establishes rights. Review the actual basis and scope of use and record the decision in the existing asset register and route manifest. Public build, domain, working rights-notice address, privacy assessment and commercial ad approval are separate. Do not enable ads or index the review. Until the necessary decisions are documented, the private static files stay outside dist and public; CI deletes them. Noindex is not access control. The existing publicly reachable pages.dev preview is not a private deployment.
