// Project-authored methodology summaries: visible, static, and deliberately limited to implemented behavior.
export type SeoMethod={input:string;method:string;output:string;limit:string;module:string;catalog:boolean;rule?:[string,string]};
export const seoMethods:Record<string,SeoMethod>={
  "G01": {
    "input": "Pool filters, quantity (1–6), optional seed and simulated trait settings.",
    "method": "Filter eligible records first, then sample without replacement using a partial Fisher–Yates shuffle. A seed reproduces the initial draw for the same pool and catalog; lock/reroll changes the lineup.",
    "output": "Selected names and IDs, traits, shared weaknesses and a shareable team.",
    "limit": "No claim of competitive legality, encounter odds or official character artwork.",
    "module": "engine.ts",
    "catalog": true
  },
  "G02": {
    "input": "Eligible generation/type pool, shortlist, pairwise choices, ties and skips.",
    "method": "Keep chosen entries from each group, then rank by recorded preferences. Quick preference test uses at most 12 candidates. The separate generation/type grid stores explicit choices.",
    "output": "Personal ranks or unranked entries, type summaries and CSV export.",
    "limit": "Results depend on your choices and sample; no popularity score or personality classification.",
    "module": "favorite-ranking.ts",
    "catalog": true
  },
  "G03": {
    "input": "Theme, optional type, minimum and maximum length, quantity (1–60), seed.",
    "method": "Combine project-authored roots and suffixes, filter length and disallowed terms, deduplicate and sample from the remaining pool.",
    "output": "Original nickname suggestions, with copy and local favorites.",
    "limit": "Not a new species designer or a database of official names; narrow length filters may exhaust the pool.",
    "module": "engine.ts",
    "catalog": false
  },
  "G04": {
    "input": "Up to 100 distinct custom entries, or a filtered catalog pool; optional seed and remove-winner mode.",
    "method": "Choose uniformly among distinct eligible entries before animating the wheel. With removal enabled, subsequent spins exclude the winner.",
    "output": "Winner, remaining pool, local history and undo; separate original six-stage adventure.",
    "limit": "Large pools use a decorative wheel; no wager, prize or replica of another adventure game.",
    "module": "engine.ts",
    "catalog": true
  },
  "G05": {
    "input": "Generation, type, difficulty, round mode and clue style.",
    "method": "Select eligible species and construct factual text or visual stat clues. Picture, silhouette and sound rounds require matching permitted media.",
    "output": "Typed or multiple-choice answers, feedback and local score.",
    "limit": "Default play does not use official pictures or cries; text/stat clues are not image recognition.",
    "module": "tool-gaps.ts",
    "catalog": true
  },
  "G06": {
    "input": "Attacking type(s), one or two defending types, generation ruleset and optional supported scenario.",
    "method": "Multiply the ordinary type effectiveness factors for the selected defender types. Offense chooses the best selected attacking factor; team coverage aggregates type-only results.",
    "output": "Weaknesses, resistances, immunities, matchup chart and type coverage.",
    "limit": "Not a full damage simulator; special moves, held items, field effects and competitive legality are outside scope.",
    "module": "type-rules.ts",
    "catalog": true,
    "rule": [
      "Historical type chart",
      "https://bulbapedia.bulbagarden.net/wiki/Type/Type_chart"
    ]
  },
  "G07": {
    "input": "Subset of the 18 modern types, one or two draws, optional seed.",
    "method": "Uniformly sample without replacement from the chosen distinct types. Wheel mode selects one type before animation.",
    "output": "One type or an unordered pair of different types.",
    "limit": "Does not create species, moves or battle teams.",
    "module": "engine.ts",
    "catalog": false
  },
  "G08": {
    "input": "Selected generation or rule group, parent IVs and original natures, held items, target traits and egg count.",
    "method": "Enumerate inheritance outcomes for the selected IV rules. Nature, shiny, Hidden Ability, compatibility and hatch estimates use separately labeled models.",
    "output": "Conditional IV, nature and shiny probabilities, batch success and available offspring or hatch references.",
    "limit": "Does not certify every species/form legality, inheritance chain, game roster or special breeding exception.",
    "module": "breeding.ts",
    "catalog": true,
    "rule": [
      "Egg cycle reference",
      "https://bulbapedia.bulbagarden.net/wiki/Egg_cycle"
    ]
  },
  "G09": {
    "input": "Nature name, increased stat or decreased stat.",
    "method": "Use the fixed 25-entry main-series nature chart. Non-neutral natures multiply one non-HP stat by 1.1 and another by 0.9; neutral natures leave stats unchanged.",
    "output": "Matching natures and their increased/decreased stats.",
    "limit": "Mints change stat effects in supported games, not the original nature; HP is not nature-modified.",
    "module": "engine.ts",
    "catalog": false,
    "rule": [
      "Mint mechanics",
      "https://bulbapedia.bulbagarden.net/wiki/Mint"
    ]
  },
  "G10": {
    "input": "Base stat, level, observed stat, EV (known or unknown), nature multiplier and supported generation.",
    "method": "Enumerate IVs 0–31 against the integer-rounded main-series stat formula. For ordinary non-HP stats: floor((floor((2×base + IV + floor(EV/4)) × level/100) + 5) × nature).",
    "output": "All compatible IV values; six-stat panel also checks shared nature and optional characteristic constraints.",
    "limit": "Gen III–IX standard formulas only, subject to game-specific exclusions; not Pokémon GO appraisal. Select the game-appropriate base stat.",
    "module": "engine.ts",
    "catalog": true,
    "rule": [
      "Individual values reference",
      "https://bulbapedia.bulbagarden.net/wiki/Individual_values"
    ]
  },
  "G11": {
    "input": "Two to six exact species or variety IDs; optional move-version filter.",
    "method": "Compare the six source base stats and their sum, ordinary typing factors and source-recorded abilities. Load version-specific recorded learnsets or egg moves on request.",
    "output": "Side-by-side base stats, total stats, weaknesses and recorded moves where available.",
    "limit": "No trained stat, legality, transfer availability or battle-outcome prediction.",
    "module": "egg-move-source.ts",
    "catalog": true
  },
  "G12": {
    "input": "Current and evolved GO-form base Attack, Defense and Stamina; known level/CP multiplier, IVs or current CP and optional HP.",
    "method": "CP = max(10, floor((Attack+AtkIV) × sqrt(Defense+DefIV) × sqrt(Stamina+StaIV) × CPM² / 10)). Search compatible level/IV combinations when values are unknown.",
    "output": "Exact evolved CP or compatible minimum, maximum and combination median.",
    "limit": "The median is not a probability-weighted prediction; special evolution eligibility and live availability are not guaranteed.",
    "module": "go-engine.ts",
    "catalog": false,
    "rule": [
      "Official evolution help",
      "https://niantic.helpshift.com/hc/en/6-pokemon-go/faq/100-evolving-your-pokemon/"
    ]
  },
  "G13": {
    "input": "UTC daily date or fresh practice round, active catalog and guess.",
    "method": "Derive the daily seed from the UTC date and select from the active catalog. Generate factual attribute clues; practice uses a fresh seed.",
    "output": "Clues, answers, attempts and spoiler-free score.",
    "limit": "Demo and real catalogs can give different targets; not a letter-grid Wordle clone.",
    "module": "tool-gaps.ts",
    "catalog": true
  }
};
