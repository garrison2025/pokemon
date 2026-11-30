export const routes = [
  {
    "id": "G01",
    "slug": "",
    "title": "Random Pokémon Generator",
    "description": "Generate one creature or a team with filters, simulated traits, unique picks and a reproducible seed.",
    "group": "Explore",
    "guide": "Choose a pool, set quantity and generate. Wait for the real catalog or choose demo mode."
  },
  {
    "id": "G02",
    "slug": "favorite-pokemon-picker",
    "title": "Favorite Pokémon Picker",
    "description": "Rank favorites through comparisons and export your shortlist.",
    "group": "Explore",
    "guide": "Shortlist groups of eight or rank all candidates; pairwise preferences allow ties and unranked skips. Results reflect your preferences."
  },
  {
    "id": "G03",
    "slug": "pokemon-name-generator",
    "title": "Pokémon Name Generator",
    "description": "Generate original nickname ideas by theme and type; save favorites locally.",
    "group": "Create",
    "guide": "Choose a theme, optional type inspiration, length and quantity. Names are original combinations, not official species."
  },
  {
    "id": "G04",
    "slug": "pokemon-wheel",
    "title": "Pokémon Wheel",
    "description": "Spin a custom pool or play an original six-stage adventure.",
    "group": "Explore",
    "guide": "Enter names and spin, or recruit, explore and rest in a six-stage journey. No wagering or prizes."
  },
  {
    "id": "G05",
    "slug": "guess-the-pokemon",
    "title": "Guess the Pokémon",
    "description": "Guess Pokémon using text and visual stat clues. Optional picture or sound rounds require matching permitted media.",
    "group": "Play",
    "guide": "Choose available clue styles, answer, skip or reveal. Picture and silhouette require matching images; sound requires matching permitted audio."
  },
  {
    "id": "G06",
    "slug": "pokemon-type-calculator",
    "title": "Pokémon Type Calculator",
    "description": "Calculate historical and modern weaknesses, resistances, inverse battles, defensive Tera typing and team coverage.",
    "group": "Calculate",
    "guide": "Choose a ruleset and view. Defense supports Gen IX Tera and selected ability scenarios for ordinary damaging moves. Team coverage is type-only, not a moveset or damage simulation. Stellar attacks, special moves, field effects and species legality are not modeled."
  },
  {
    "id": "G07",
    "slug": "random-pokemon-type-generator",
    "title": "Random Pokémon Type Generator",
    "description": "Pick one or two distinct types, or spin a one-type wheel from an editable pool.",
    "group": "Create",
    "guide": "Select the allowed types. Picker draws without replacement; Wheel selects one type uniformly."
  },
  {
    "id": "G08",
    "slug": "pokemon-breeding-calculator",
    "title": "Pokémon Breeding Calculator",
    "description": "Check breeding compatibility and calculate IV, nature and shiny egg probabilities.",
    "group": "Calculate",
    "guide": "Choose the IV rule group and use separate nature, shiny and Hidden Ability references. Check egg groups and sexes separately; loaded species data enables selected historical offspring and incense rules. Results assume a compatible pair and do not certify game-specific availability."
  },
  {
    "id": "G09",
    "slug": "pokemon-nature-chart",
    "title": "Pokémon Nature Chart",
    "description": "Search and filter all 25 main-series natures.",
    "group": "Calculate",
    "guide": "Filter by boosted and reduced stat. Neutral natures change neither stat."
  },
  {
    "id": "G10",
    "slug": "pokemon-iv-calculator",
    "title": "Pokémon IV Calculator",
    "description": "Find possible IVs from observations or all six stats together.",
    "group": "Calculate",
    "guide": "Enter base stat and observations; each line is level, observed stat, EV or ?. Unknown nature considers all three multipliers; the six-stat panel checks a shared nature and optional characteristic."
  },
  {
    "id": "G11",
    "slug": "compare-pokemon",
    "title": "Compare Pokémon",
    "description": "Compare two to six Pokémon by base stats, types, weaknesses and recorded moves.",
    "group": "Calculate",
    "guide": "Select at least two creatures. Demo values are illustrative; use the loaded real catalog for game data."
  },
  {
    "id": "G12",
    "slug": "pokemon-go-evolution-calculator",
    "title": "Pokémon GO Evolution Calculator",
    "description": "Estimate evolution CP using GO-specific stats, branching evolutions, level and IV ranges, with a combination median.",
    "group": "Calculate",
    "guide": "Load the independent GO community dataset to choose an evolution, or use the manual base-stat and multiplier calculator below. Results depend on source coverage."
  },
  {
    "id": "G13",
    "slug": "daily-pokemon-guess",
    "title": "Daily Pokémon Guess",
    "description": "Solve a reproducible UTC daily clue challenge.",
    "group": "Play",
    "guide": "Guess a creature from its attributes. Daily seed uses UTC, unlimited mode uses a fresh seed."
  }
] as const;
export type Tool = typeof routes[number];
export const url=(slug:string)=>slug?'/'+slug+'/':'/';
