export type Guide={title:string;desc:string;intro:string;steps:string[];example:string;qa:[string,string][];related:string[]};
export const guides:Record<string,Guide>={
  "G01": {
    "title": "Random Pokémon Generator – Pick a Pokémon or Team",
    "desc": "Generate one to six unique Pokémon with generation, type and ability filters. Lock favorites, reroll slots, review team weaknesses and share a lineup. Real game data with demo mode.",
    "intro": "A random Pokémon picker draws a creature or a team from your chosen pool. Use it for casual challenges, inspiration or a random team, not for competitive team optimization.",
    "steps": [
      "Wait for the real catalog (1,025 default species and 326 alternate varieties) to load, or choose demo mode. If automatic loading is unavailable, use Load game data. The cached catalog is reused on subsequent visits.",
      "Choose 1–6 slots, generation and type. Expand advanced filters for name, second type, ability, stage, rarity, seed and distinct types.",
      "Generate, lock individual favorites, reroll a slot, review shared weaknesses and same-type offensive coverage, or share the resulting team link."
    ],
    "example": "For a three-member Water-type team, select Water and a team size of three. If distinct types is enabled, that combination is impossible because all members would share Water; turn it off or change the pool.",
    "qa": [
      [
        "Can I generate a team of six?",
        "Yes. Choose six slots and use a pool containing at least six eligible distinct records."
      ],
      [
        "Can I get a shiny or a starter?",
        "Choose Off, Force or Random shiny with your chosen simulated 1-in-N rate; shiny is a simulated flag, not an in-game encounter. Matching shiny reference artwork is shown when available; otherwise a stat profile is used. In loaded game data, Regional starter trios selects the 27 traditional Grass/Fire/Water starters from generations I–IX; special game-specific starters are outside this filter. Eligible sex uses species gender data. Random sex uses the source gender ratio; random nature and assigned abilities are simulated from the source rules and slots. Species debut region is grouped by generation, not a game roster."
      ],
      [
        "Does the seed reproduce a team?",
        "The seed determines the initial random order for the same catalog and filters. A team link also records exact member IDs; the receiving browser needs the matching catalog."
      ]
    ],
    "related": [
      "G04",
      "G02",
      "G06"
    ]
  },
  "G02": {
    "title": "Favorite Pokémon Picker – Shortlist and Rank Favorites",
    "desc": "Choose and rank favorites, take a quick preference test or pick favorites by generation and type. Export CSV and resume locally with real game data or demo mode.",
    "intro": "Find your favorite Pokémon by reviewing small groups and comparing the ones you like. This is a personal preference sorter, not a popularity poll or an official ranking. A quick preference test ranks a sample of up to 12 eligible creatures. The separate generation/type grid records one manually chosen default species per cell.",
    "steps": [
      "Once the real catalog is ready, choose a generation or type, and select Shortlist then rank, Rank all, or Quick preference test. Alternatively, choose Generation / type grid for independent manual picks.",
      "Keep any number of candidates in each group of eight; rank the remaining shortlist by choosing a preferred candidate, tying or skipping.",
      "Review the provisional or final ranking (quick test results only describe its sample). Export CSV or resume the saved session on this device."
    ],
    "example": "To find a favorite Fire Pokémon, filter Type to Fire and keep only the candidates you like. Equal preference creates a shared rank; skipped candidates stay unranked.",
    "qa": [
      [
        "Can I find a favorite Pokémon of each type?",
        "Yes. The ranked summary shows the highest ranked candidates by type, including ties. The independent generation/type grid lets you choose a default species for each type in each generation, with local save and CSV export."
      ],
      [
        "What happens when I choose tie?",
        "Both candidates occupy the same preference group. A tie at the top-N boundary can add extra rows."
      ],
      [
        "Does it save my progress?",
        "Yes, locally. Undo/redo covers recent decisions in the current session. Older incompatible saved formats are not migrated."
      ]
    ],
    "related": [
      "G01",
      "G11",
      "G07"
    ]
  },
  "G03": {
    "title": "Pokémon Name Generator – Random Nickname Ideas",
    "desc": "Create original Pokémon nickname ideas with seven themes, custom lengths and up to 60 results. Copy each name or the whole list.",
    "intro": "Use the Pokémon nickname generator to brainstorm original names for a companion, party member or GO nickname. It combines authored word fragments rather than creating new official species.",
    "steps": [
      "Choose Cute, Cool, Nature, Funny, Space, Mystic or Classic, optionally with type inspiration from the original wordlist.",
      "Set minimum and maximum length and the number of nicknames; optionally enter a seed.",
      "Generate, copy or save the nicknames you like locally."
    ],
    "example": "For a nature-themed nickname, try short lengths and choose Nature. The available pool depends on the selected length range.",
    "qa": [
      [
        "Can I generate cool or cute Pokémon nicknames?",
        "Yes. Choose a matching theme; results are original suggestions."
      ],
      [
        "Are these official Pokémon names?",
        "No. They are nickname ideas, not a species database or an AI-generated creature maker."
      ],
      [
        "Why do some length settings fail?",
        "The requested number can exceed the unique combinations available within the chosen length range. Widen the range or request fewer."
      ]
    ],
    "related": [
      "G01",
      "G02",
      "G04"
    ]
  },
  "G04": {
    "title": "Pokémon Wheel – Spin a Custom Pokémon Picker",
    "desc": "Spin a custom Pokémon wheel with up to 100 entries, remove winners, undo spins or try an original six-stage adventure. No prizes or wagers.",
    "intro": "The Pokémon wheel selects one item at random from a custom list. Use it as a spin-the-wheel picker for Pokémon names or your own challenge rules.",
    "steps": [
      "Enter a name per line, up to 100 distinct custom entries, or choose Catalog pool and filter by generation and type. Use the real catalog for Pokémon entries.",
      "Choose wheel mode and optionally remove the selected item after each spin or use a seed. The pool resets when its source, filter results, mode or seed changes.",
      "Spin, reveal the winner, undo a spin or choose the original adventure mode."
    ],
    "example": "Enter Bulbasaur, Charmander and Squirtle on separate lines. Each has the same chance on the first spin. Remove the winner to draw without replacement.",
    "qa": [
      [
        "Can I put every Pokémon on the wheel?",
        "The custom list accepts up to 100 entries. Catalog pool supports the whole filtered catalog (default species or alternate varieties after loading game data). For large pools the wheel is decorative; the random draw still uses every eligible entry."
      ],
      [
        "Is this a roulette adventure?",
        "The original six-stage journey lets you recruit, explore or rest. Finish with energy, two companions and two challenge points to win. It does not reproduce another site's game rules."
      ],
      [
        "Is the wheel fair?",
        "The selection is uniform across distinct entries in the current pool; animation illustrates the already selected result."
      ]
    ],
    "related": [
      "G01",
      "G07",
      "G03"
    ]
  },
  "G05": {
    "title": "Guess the Pokémon – Picture, Silhouette & Text Quiz",
    "desc": "Guess Pokémon from pictures or silhouettes when images are available, or use text and visual stat clues. Play ten questions, timed or unlimited rounds.",
    "intro": "Test your Pokémon knowledge with picture, silhouette, text or visual stat clues. The hosted preview defaults to pictures when the real catalog is loaded. In builds without reference images, use text clues or select local media you have permission to use.",
    "steps": [
      "Wait for the real catalog or choose demo mode. Select a quiz mode, generation, type and difficulty.",
      "Choose the available clue style: Picture, Silhouette, Text clues or Visual stats. Sound requires matching permitted local or reviewed audio files. Demo mode uses text clues.",
      "Choose an answer or type a guess; punctuation and accent variants of the English name or source identifier are accepted. Reveal the answer and review your score."
    ],
    "example": "In a picture round, identify the displayed Pokémon; a silhouette round hides image colors and details. Text and visual stat clues show factual attributes, with a record ID when needed to distinguish identical clues.",
    "qa": [
      [
        "Can I play a picture or silhouette quiz?",
        "Yes, when matching images are available. The hosted preview uses pinned PokéAPI artwork references; other builds can use reviewed site media or files you select locally. Sound needs matching permitted audio files. Missing images fall back to stat clues."
      ],
      [
        "Can I play a timed quiz?",
        "Yes. Select the 60-second mode; answer count and score are shown."
      ],
      [
        "Can I type the answer instead of choosing?",
        "Yes. Hard difficulty uses typed answers, and the interface also offers typed guesses in the other mode."
      ]
    ],
    "related": [
      "G13",
      "G01",
      "G02"
    ]
  },
  "G06": {
    "title": "Pokémon Type Calculator – Weakness Chart and Coverage",
    "desc": "Calculate type effectiveness, weaknesses, resistances and team coverage across historical generations. Explore inverse battles, defensive Tera and selected abilities.",
    "intro": "A Pokémon type calculator multiplies each attacking-versus-defending type factor. Use Defense for weaknesses, Offense for the best of selected attack types, or Team coverage to review up to six members.",
    "steps": [
      "Choose Gen I, II–V, VI–VIII, IX or Gen VI inverse.",
      "Select defense or offense and one or two distinct types. Gen IX Defense also supports selected hypothetical ability and Tera scenarios.",
      "Use Team coverage for a type-only team analysis, or Full chart for the whole matchup table."
    ],
    "example": "A Water/Flying defender takes 4× damage from an ordinary Electric attack. Defensive Ground Tera makes that attack immune, assuming no exceptional moves or effects.",
    "qa": [
      [
        "Why do some matchups change between generations?",
        "The type chart changed across games: Steel resisted Ghost and Dark through Gen V, and Fairy arrived in Gen VI."
      ],
      [
        "How does an inverse battle work?",
        "Each type matchup is inverted before multiplication; ordinary immunity becomes a 2× weakness."
      ],
      [
        "Is team coverage a full damage calculation?",
        "No. It uses types only, not actual moves, stats, STAB, held items, weather or battle effects."
      ]
    ],
    "related": [
      "G07",
      "G11",
      "G10"
    ]
  },
  "G07": {
    "title": "Random Pokémon Type Generator – Picker and Type Wheel",
    "desc": "Pick one or two random Pokémon types or spin a type wheel using an editable pool of 18 modern types. Optional reproducible seed.",
    "intro": "This random Pokémon type picker and spinner chooses types, not species. Use the picker for one or two distinct types, or spin the wheel for a single type challenge.",
    "steps": [
      "Choose the types allowed in your pool.",
      "Choose Picker for one or two types, or Wheel for one type; optionally enter a seed.",
      "Generate a distinct type selection. Use the type calculator to check weaknesses."
    ],
    "example": "If your pool is Fire, Water and Grass, a two-type draw returns two different entries. An order-independent pair has a 1-in-3 chance when drawing uniformly.",
    "qa": [
      [
        "Can a dual type repeat the same type?",
        "No. Two types are drawn without replacement."
      ],
      [
        "Can I pick from all 18 modern types?",
        "Yes. Select the full pool or restrict it to your preferred types."
      ],
      [
        "Is this a type wheel?",
        "Yes. Wheel mode spins the selected type pool and reveals one uniformly selected type. The animation illustrates the preselected result; Picker mode still supports two distinct types."
      ]
    ],
    "related": [
      "G06",
      "G01",
      "G04"
    ]
  },
  "G08": {
    "title": "Pokémon Breeding Calculator – IV, Nature and Shiny Odds",
    "desc": "Check egg groups, offspring, historical and modern IV inheritance, nature, Hidden Ability, hatch and shiny egg probability references.",
    "intro": "Plan breeding with compatibility and offspring checks, historical and modern IV models, and separate nature, Hidden Ability, shiny and hatch references. Results are conditional on compatible parents and the selected rules.",
    "steps": [
      "Choose the IV inheritance rule group. Enter each parent's six IVs, true nature and held item.",
      "Set exact desired IVs (leave irrelevant stats blank), desired nature, Masuda language setting, Shiny Charm and egg count.",
      "Calculate IV, nature and shiny odds separately, and the chance of at least one success in a batch. Use the historical rule panel for Hidden Ability transmission and game-specific shiny odds."
    ],
    "example": "With two 6IV parents and Destiny Knot, five stats are inherited and the remaining IV is uniform from 0 to 31. The chance of all six perfect IVs is 1/32, or 3.125%.",
    "qa": [
      [
        "What does Destiny Knot change?",
        "It raises the number of inherited distinct IV stats from three to five. A Power item can fix one inherited stat."
      ],
      [
        "Does Everstone pass the nature from a mint?",
        "No. It passes the original nature, not the stat effect of a mint."
      ],
      [
        "Does this cover Emerald breeding or hatch steps?",
        "The IV probability planner supports four rule groups from Gen III onward, including Emerald/DPPt overwrite mechanics. Nature and shiny results in that planner retain the Sword/Shield and Scarlet/Violet assumptions. The separate historical panel covers Hidden Ability rules from Gen III–IX and standard egg shiny rolls from Gen III–VII, Sword/Shield and Scarlet/Violet. Generation II DV-linked shininess is excluded. With loaded species data, select a generation to estimate offspring species, including nine incense families, Nidoran and Volbeat/Illumise counterparts, and Manaphy/Phione with Ditto. The twelve documented Gen VIII egg-group additions are reversed for earlier generations; individual game rosters are not verified. The single-egg walking reference covers eight ordinary cycle rule groups from Gen II through IX and supports appropriate ability acceleration. Enter a counter verified for your selected game. An advanced rule reference provides historical nature odds and ordinary regional-form inheritance for user-confirmed native and qualifying parent forms. Species-specific form legality, game availability, other exceptions, temporary powers, special dates, exact timing and egg moves remain outside the model. Rule source: Bulbapedia, Egg cycle."
      ]
    ],
    "related": [
      "G09",
      "G10",
      "G11"
    ]
  },
  "G09": {
    "title": "Pokémon Nature Chart – All 25 Natures and Stat Effects",
    "desc": "Search the 25 Pokémon natures by name, increased stat or decreased stat. Find Bold, Jolly, Adamant and neutral natures.",
    "intro": "A Pokémon nature chart shows which non-HP stat a nature increases and which it decreases. Standard main-series non-neutral natures use 1.1× and 0.9× stat modifiers, before the game's rounding; neutral natures leave stats unchanged.",
    "steps": [
      "Search for a nature by name or select the desired boosted stat.",
      "Choose a decreased stat if you want to narrow the result.",
      "Read the filtered chart or copy the table."
    ],
    "example": "Bold nature increases Defense and decreases Attack. Jolly increases Speed and decreases Special Attack.",
    "qa": [
      [
        "What does Bold nature do?",
        "Bold increases Defense by 10% and decreases Attack by 10% in the standard main-series stat calculation."
      ],
      [
        "Which natures are neutral?",
        "Hardy, Docile, Serious, Bashful and Quirky."
      ],
      [
        "Does a nature change HP?",
        "No. Nature modifiers apply to Attack, Defense, Special Attack, Special Defense and Speed. From Gen VIII in supported games, mints alter stat alignment without changing the original nature inherited by Everstone."
      ]
    ],
    "related": [
      "G10",
      "G08",
      "G11"
    ]
  },
  "G10": {
    "title": "Pokémon IV Calculator – Main-Series Stat Observations",
    "desc": "Find possible main-series IVs from one or more level, observed stat and EV inputs. Choose real species base stats after loading game data.",
    "intro": "An IV calculator reverses the standard main-series stat formula to find all individual values from 0 to 31 compatible with observations. This is not the Pokémon GO IV model.",
    "steps": [
      "Enter base stat manually or choose a variety and stat from the loaded catalog.",
      "Select the standard Gen III–V (0–255 EV) or Gen VI–IX (0–252 EV) formula, HP or non-HP, and nature multiplier. Enter each observation as level, stat, EV or ?.",
      "Calculate and inspect the highlighted possible IVs, or open the all-six-stat panel for shared nature and optional highest-IV characteristic constraints (Gen IV onward). Use fixed EV for unchanged training, or separate EV per observation when training differs. Nature multiplier stays shared. Use the base stat from your game; the loaded catalog is not a historical stat archive."
    ],
    "example": "At level 100, a neutral non-HP stat with base 49, EV 0 and observed value 134 gives IV 31: 2×49 + 31 + 5 = 134.",
    "qa": [
      [
        "Why are several IVs possible?",
        "Rounding, low levels and unknown EV or nature can allow multiple compatible values."
      ],
      [
        "Does this handle unknown EVs?",
        "Yes. Unknown EVs are enumerated under the selected generation limit; choose fixed EV or separate EV per observation. Hyper Training, Let’s Go and Legends stat systems are excluded. Rule source: Bulbapedia, Effort values and Individual values."
      ],
      [
        "Is this a GO IV calculator?",
        "No. Pokémon GO uses separate 0–15 IVs and CP multipliers. Use the GO evolution calculator for CP ranges."
      ]
    ],
    "related": [
      "G09",
      "G08",
      "G12"
    ]
  },
  "G11": {
    "title": "Compare Pokémon – Base Stats, Types and Weaknesses",
    "desc": "Compare two to six Pokémon side by side with six base-stat bars, stat totals, types and weaknesses. Search varieties with real game data or demo mode.",
    "intro": "Compare Pokémon stats side by side to understand base-stat differences. This comparison tool shows species or variety base stats, not trained stats, win rates or battle outcomes.",
    "steps": [
      "Use the loaded catalog for real species and alternate varieties, or choose demo mode.",
      "Search by name and select two to six creatures; selected entries remain available while searching.",
      "Calculate to compare six stats, total base stats, typing and ordinary type weaknesses."
    ],
    "example": "Compare Bulbasaur and Pikachu after loading the catalog to see how their base Speed and defensive attributes differ. The result does not account for EV, IV, level or nature. Copy the comparison link to reopen the same selection in the matching data mode.",
    "qa": [
      [
        "Can I compare more than two Pokémon?",
        "Yes, up to six at once."
      ],
      [
        "Do alternate forms have separate stats?",
        "The catalog includes default and alternate variety records with source-provided stats; purely cosmetic forms may not be separate records."
      ],
      [
        "Does this predict which Pokémon wins a battle?",
        "No. Moves, levels, trained stats and battle conditions matter."
      ]
    ],
    "related": [
      "G06",
      "G10",
      "G02"
    ]
  },
  "G12": {
    "title": "Pokémon GO Evolution Calculator – Predict Evolved CP",
    "desc": "Estimate Pokémon GO evolution CP from a selected GO form, current CP, optional HP, level and IVs. Load community data and see exact or possible CP ranges.",
    "intro": "A Pokémon GO evolution calculator estimates combat power after evolution using GO-specific base Attack, Defense, Stamina and a level multiplier. It does not use main-series base stats.",
    "steps": [
      "Select Load GO data, then search a current form and choose its matched evolution branch.",
      "Enter known level and IVs, or enter current CP and optional HP to constrain unknown values.",
      "Calculate the compatible evolved CP range; manual stats and multiplier input is also available."
    ],
    "example": "If level and all three IVs are known, the standard CP calculation gives one result. If current CP is the only constraint, several level/IV combinations can produce different evolved CP values.",
    "qa": [
      [
        "Does evolution change IVs or level?",
        "The calculator assumes the same IVs and level before and after standard evolution."
      ],
      [
        "Why is the result a range?",
        "A single current CP can match several level and IV combinations. The range and combination median are not probability-weighted predictions."
      ],
      [
        "Does it guarantee an evolution is available?",
        "No. Candy and source conditions are displayed when available, but the community dataset may lag and omit special requirements."
      ]
    ],
    "related": [
      "G10",
      "G11",
      "G08"
    ]
  },
  "G13": {
    "title": "Daily Pokémon Guess – Daily Text Clue Challenge",
    "desc": "Play a daily Pokémon guessing challenge using text clues and a reproducible UTC seed, or try a fresh practice game. This is not a Wordle clone.",
    "intro": "Solve an original daily Pokémon clue challenge. Each daily target uses a UTC-date seed and the active catalog. Demo and loaded game data can have different targets.",
    "steps": [
      "Use the real catalog if available, or continue in demo mode.",
      "Choose the daily UTC challenge and read the text clues.",
      "Type an answer, request a hint or reveal; use practice mode for another target. Copy a spoiler-free score after finishing."
    ],
    "example": "A player using the same catalog version and UTC date gets the same target from default species in game-data mode. The date changes at midnight UTC, not necessarily your local midnight.",
    "qa": [
      [
        "Is this Pokémon Wordle?",
        "No. This is a text-clue game, not a letter-grid word game."
      ],
      [
        "When does the daily target change?",
        "At midnight UTC."
      ],
      [
        "Does it use real Pokémon images?",
        "No. It uses text clues and optional locally loaded factual game records."
      ]
    ],
    "related": [
      "G05",
      "G01",
      "G02"
    ]
  }
};
