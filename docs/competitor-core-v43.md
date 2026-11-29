# Competitor core V43
Scope: existing 13 tools only. No new external runtime services or official visual/audio assets.

- G01: BST limits in the same pool used by generation, rerolls and share validation; local saved teams and Showdown-style roster text with simulated traits. Roster export is not a complete competitive team or a legality validator; form name compatibility still requires Showdown import verification.
- G02: configurable shortlist groups (2–24), bounded ranking/grid links, original text-card PNG export. Generation/type choices remain manual and independent of preference rankings.
- G04: share wheel configuration with source, filters, seed and removal option. Does not serialize a completed spin history.
- G05/G13: optional six-guess feedback (generation, type, stage, rarity, BST), duplicate/unknown guess handling, UTC daily result tracking and streak; replay does not overwrite a completed daily score.
- G06: search species or variety, populate current Gen IX types and supported ability scenario, or append typing to team coverage. Historical typing remains manual.
- G07: actual recorded unordered dual-type combinations, filtered by allowed types.
- G08: species-level compatible partner recommendations and selection, conditioned on selected generation and sex; not a title roster or egg-move legality guarantee.
- G11: compare additional factual attributes and highlight maximum stats.
- G12: compare matched GO evolution branches under the same CP/HP/level/IV constraints.

Remaining data-dependent work: game-title Pokédex membership, historical stat snapshots, title-specific egg-move availability, cross-verification of missing abilities, authorized images/silhouettes/cries/shiny palettes. No invented game-version coverage. Public real-data distribution and commercial approval are separate release gates. All changes require CI before merge.

## Pinned data verification follow-up
The pinned PokéAPI source has 35 dex definitions, 8,010 species/dex links, 45 dex/version links, 32 version groups and 235 historical stat rows. Normalization validates source row counts and references, exposes main-series regional dex membership for default species only and reconstructs Gen III–IX historical default-species stats from the recorded end-generation boundaries (source semantics: https://pokeapi.co/docs/v2). A version filter does not represent every transferable, obtainable or legal form. Pinned Pikachu Defense is 30 through Gen V. The 9 missing-ability IDs (10301, 10311, 10312, 10317, 10318, 10319, 10322, 10323, 10324) each have a corresponding Showdown data/pokedex.ts entry, Git blob 3a20a7b24bc3ccd6af51a063fd90041db2bfcb0d. The references are labeled separately and do not alter the original dataset or simulator/calculator inputs. Actual game-specific egg moves and official asset rights remain unresolved. Reference material: https://pokemonlab.co/credits/ ; https://www.poketools.com/copyright ; https://github.com/smogon/pokemon-showdown/blob/master/sim/TEAMS.md ; https://support.pokemon.com/hc/en-us/articles/360000634094-Can-I-use-Pok%C3%A9mon-images-or-materials . Competitor fair-use assertions do not establish our commercial permission.
