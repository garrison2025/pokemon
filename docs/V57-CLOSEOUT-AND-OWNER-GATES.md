# V57 closeout and owner-only release gates (2026-11-30)

## Evidence and scope
- V56 main a38e327bf567fc711b79072851b56660eb013bdf, PR #56, all PR checks succeeded; actual Pages HTTPS deployment verifier run 46353543183 passed. V55 previous successful deployment bf4787df-1133-41c6-914f-4c4afe6ad1fc (commit 208ae39), V56 deployment 257a4a00-8550-4ecb-9998-7bdef43ee3cd.
- V57 adds a Generation II DV relatedness check inside G08 (no route added): matching Defense plus equal or eight-apart Special DVs prohibit eggs. The independent residue-class test enumerates 65,536 inputs. This is not a full Gen II shiny or inheritance predictor. Source: https://bulbapedia.bulbagarden.net/wiki/Pok%C3%A9mon_breeding. Fix mixed catalog/manual future-species validation and add browser tests.
- Keep existing 13 routes, data and keyword ledgers. Do not change domain, mailbox, advertising, or indexing.

## Rights decision (not a legal clearance)
- https://support.pokemon.com/hc/en-us/articles/360000634094-Can-I-use-Pok%C3%A9mon-images-or-materials (2026-01-30) explicitly discourages project use.
- https://press.pokemon.com/en/Assets-Use-Terms grants limited informational/editorial use under stated conditions; does not establish permission to redistribute an entire sprite library or license it for this product.
- https://github.com/PokeAPI/sprites/blob/master/LICENCE.txt identifies the underlying image copyright. https://github.com/PokeAPI/pokeapi/blob/master/LICENSE.md covers project software subject to its terms, not a blanket grant for underlying IP.
- https://www.poketools.com/copyright and https://www.poketools.com/credits describe their attribution and fair-use position. https://www.randompokemon.co/disclaimer and https://pokemonrandom.com/dmca/ likewise state their own rationale; the latter describes noncommercial use. None is evidence of a transferable commercial license.
- Preserve source attribution, local opt-in mode, independent factual calculations and approved-media pipeline. A public factual-only release is a separate narrower approval decision; do not silently enable it or infer approval from competitor practice. No official sprites/cries added.

## Owner controls and actual rollback drill
GitHub branch protection read returned 403; rulesets list empty in V56 review. Verify owner settings at https://github.com/garrison2025/pokemon/settings/branches. Require PR, verify, browser, cross-browser checks; block force pushes and deletion. Do not require verify-live as a pre-merge check (it runs after main deployment); do not treat live-base-evidence as a strict gate (diagnostic only). Avoid review quorum impossible for solo owner.
Cloudflare Pages https://dash.cloudflare.com/ — project pokemon, production branch main; verify automatic production deploy, restricted preview access, build commands/env, no ad flags. Noindex is not access control.
Actual rollback: follow https://developers.cloudflare.com/pages/configuration/rollbacks/ . Confirm the currently active verified release and previous successful safe deployment ID in dashboard; roll back to prior verified V55 (only if appropriate and no newer security fix is lost), validate /build-info.json plus all 13 routes, then restore current verified release and repeat. Do not claim actual rollback from local data snapshot test. No Cloudflare admin credential available to this session.
Squash merge with a clean explicit title and message, never propagate CI skip tokens from temporary commits. Verify Cloudflare check and public build-info SHA after merge (see V55 recovery).

## External validation
Physical iOS/Android QA is not browser emulation. US exact SERP ranks require geo-specific export; public search samples and keyword ledger are not a substitute. Keep scope closed, no artificial traffic or invented ranks.
