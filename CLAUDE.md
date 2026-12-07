# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

"Signals of Compute Power" — an interactive explorable explanation (Nicky Case "Evolution of Trust" style) teaching a U.S.→China→Vietnam compute-governance signaling model. It is **vanilla JavaScript with no build system, no framework, and no package manager**. Despite the spec mentioning "React state," the project is plain JS — keep it that way.

The model: U.S. is the sender, China the receiver (with adaptation threshold μ*), Vietnam the downstream audience; based on Fearon + Quek costly-signaling theory. `signals_of_compute_power_copilot_spec_v2.json` is the source-of-truth spec the game logic mirrors (likelihoods E/T/K, Bayes belief, threshold μ* = (q+l)/(g+d+l), outcome classifier, Vietnam implications).

## Running and checking

- **Run:** `python3 -m http.server <port>` from the repo root, then open `http://localhost:<port>`. **Must be served over http://** — `words.html` and the JSON spec load via `fetch()` and fail on `file://`. Pick a fresh port: an unrelated app may have left a service worker on `:8000` that hijacks it.
- **No tests, no linter, no build.** The only validation in use is a syntax check: `node --check js/sims/SignalingScenario.js` (extend to any JS file you edit). There is nothing to "build" — edit files and reload the browser.

## Load order (critical)

`index.html` loads scripts in a strict order and **everything is global** — there are no modules/imports. Order: `js/lib/*` → `js/core/*` → `js/sims/*` → `js/slides/*` → `js/main.js` **last**. `main.js` fetches `words.html` into `Words`, then calls `Slideshow.init(window.SLIDES)`. If you add a file, insert its `<script>` tag in the correct band of `index.html` or it won't exist at runtime.

Note: `index.html` still references `js/sims/PD.js` and `js/sims/Tournament.js`, which have been **deleted** — those 404 harmlessly, but clean up the stale tags if you touch that section. `js/core/Loader.js` and `js/lib/howler.js` are empty placeholders; the sound toggle is cosmetic (no audio engine bundled).

## Architecture

**Two layers, authored differently:**

1. **The engine** (`js/lib/helpers.js`, `js/core/*`) — the explorable framework. `helpers.js` is self-contained plumbing: the global `SLIDES` array plus a pub/sub system (`listen(self, channel, fn)`, `publish(channel, argsArray)`, `unlisten(self)`) and stage helpers (`_add`/`_remove` append/remove `self.dom` to `#slideshow`). The other `js/lib/*` files (q, pegasus, pixi, howler, tweenjs) are mostly unused placeholders — helpers.js does not depend on them.

2. **The sims + model** (`js/sims/Signaling.js`, `SignalingScenario.js`, `SignalingWorld.js`) — the actual game logic and teaching content.

**Slideshow flow:** Each `SLIDES` entry is `{ id, onstart(ctrl), onend(ctrl) }`. The controller exposes `ctrl.add(config)` → instantiates `new window[config.type](config)`, appends it, returns it; and `ctrl.clear()` → removes everything added this slide. Navigation is driven by published channels: `slideshow/next`, `slideshow/previous`, `slideshow/goto` (payload is a slide **id string OR numeric index**), `slideshow/jump` (alias), `slideshow/scratch` (currently just advances — no wipe effect). Emits `slideshow/changed`. `SlideSelect.js` renders the footer nav dots.

**Content split:** Text-slide and credits copy live in `words.html`, keyed by id and read via `Words.get(id)`. Sims build their own UI copy in JS. `js/slides/1_Slides_Signaling.js` defines the slide order: intro → game → typology → role_choice → signal_choice → role_game → governance_ending → advanced → credits.

**Cross-slide state** passes through globals (set on one slide, read on another): `window.signalingRole`, `window.signalingSelectedSignal`, `window.signalingLastState`.

**Equilibrium Lab layer:** `js/sims/SignalingWorld.js` (loaded before `SignalingScenario.js`) is a singleton `window.SignalingWorld` holding all editable teaching data (`COST_ENVIRONMENTS` cheap/medium/costly, `EQUILIBRIA` separating/pooling/semi text, `DOWNSTREAM_METERS`) plus pure helpers: `classifyEquilibrium(belief, thr, likH, likL)`, `randomize()`, `downstreamMeters(run, leverCount)`, `commitRun`/`setLastRun`, `lastRunSentence()`. `state.vietnamLevers` is shared **by reference** with the Vietnam screen so "room to move" persists across slides. The `SignalingRoleGame` scene folds `costKey` into `likelihoods()` (scaling the H/L gap flips separating↔pooling).

## Conventions / gotchas

- **TextBox uses `.object`, not `.textbox`** as its class — deliberately, to dodge the `.textbox > div { position: absolute }` CSS rule. Don't "fix" this.
- Component classes follow a uniform shape: a constructor taking a `config` object, plus `.add()` / `.remove()` methods (that's the contract `ctrl.add`/`ctrl.clear` rely on).
- Scenario scenes emit `.role-*` / `.signal-choice-*` / `.ending-*` CSS classes styled in `css/signaling-scenarios.css`.
- New interactive component → put it in `js/core/`; new scene/screen → `js/sims/`; both must be added to `index.html` in load order and instantiated via a slide's `ctrl.add({ type: "ClassName", ... })`.

## Pixel skin + animal cast (Dec 2026)

- `css/pixel.css` loads LAST and reskins everything (VT323 from `assets/fonts/`, square corners, hard shadows). Its selectors start with `#slideshow` so they outrank the styles `SignalingState.injectStyles()` adds at runtime.
- `js/core/Critters.js` draws the cast as 32×32 procedural pixel sprites: `Critters.make(kind, {mood,size})`, `Critters.setMood(canvas, mood)`, `Critters.figure(...)`. Kinds: eagle (US), panda (China), lion (Netherlands), oryx (UAE), tiger (Malaysia), komodo (Indonesia), buffalo (Vietnam), peacock (India). Moods: neutral/happy/worried/angry/shocked.
- Countries are never named during play; each middle power is its national animal, and the real country appears only on the Level 3 postcard.
- `SignalingState.ROSTER` (keyed by animal) maps each player to an archetype (`arch`: chokepoint/cloud/adapter, which picks gauges + the 4 shared cards), a signature card, a start tweak, an `alignBias` for the neighbours mechanic, and a dated `postcard`. Use `S.archOf(id)` wherever an archetype table is indexed. `menuFor`/`cardFor` merge shared cards with the signature card; `CARD_TRAITS` gives tilt/hedge/divert.
- Level 3 mechanics: after the first move the other five players publicly line up (`peerMoves`); a hedge card then costs −8 room if ≥3 aligned, +4 otherwise. `divert` cards roll a diversion draw (`DIVERT_ODDS`).
- `Background.js` is now a low-res pixel sky (clouds, hills, terraces), not the triangle field.
- Research behind the roster: `reports/Middle powers compute signaling.md` (notes in `research_notes/`).

## The Table (Level 3 long game, Dec 2026)
- Level 3 is now a 5-round, 6-seat simultaneous game: `startLongGame` → per round `startRound` (giants move via `giantMoves`, reading the whole table's last plays, with targets) → `playRound` (5 bots pick via `botChoose`, all cards revealed) → `nextRound`. After round 5, `matchStrategy` (cosine similarity of style mix vs `PROFILES`) picks the country; the reveal shows `EVIDENCE` and the real sources behind every `GIANT_MOVES` entry seen (`L3.newsLog`).
- Card styles: eagle / panda / hedge / own / verify. Mechanics: repeats decay (except verify, which builds a streak = installment), third repeat costs room ("stale"), walking back an Eagle pledge costs Eagle gauges (tied hands), hedging alone when ≥3 lean Eagle is costly, the Eagle's offer is split among its targets.
- Level 1 has a 4th signal, Verify & Track (installment: its l shrinks with each prior renewal). Memory counts PRIOR sends only; mu* = 0.55, strict `>`.
- Roster: lion=Netherlands, oryx=UAE, tiger=Malaysia, komodo=Indonesia, camel=Saudi Arabia, peacock=India. No country names before the reveal. The Vietnam slides are retired (commented out in index.html).
- Balance check: a Node sim over all seats lives outside the repo; no single card should win most runs, every seat should have a winnable mix.

## The Story (main game, Trust-style, Dec 2026)
- The game now opens with 14 short screens modelled on Nicky Case's "The Evolution of Trust": play first, name it after, one idea per screen, and chips as the one thing everyone counts.
- `js/sims/TrustTable.js` holds the pure chip economy: the Eagle's type, signals, the six neighbours' one-line rules, payoffs `PAY`, and `match()`. It runs in node, so balance-sim it before changing `PAY` or the rules.
- `js/sims/TrustStory.js` holds the screens: a `Scene` base class plus TSTitle … TSRecap. Props are 16×16 pixel sprites drawn on canvas, because VT323 has no emoji. State lives in `window.TS.state`.
- `js/slides/9_Slides_Story.js` registers the slide ids `ts_*`. `css/story.css` holds the styles.
- Slide order (index.html load order) is: story → theory → synthesis → credits → hard mode (signaling_level1–3, an optional bonus reached from TSRecap). 0/1/2/4_Slides are no longer loaded.
- Quek's four costs, as the story teaches them (Dec 2026 audit): after `ts_fearon` come `ts_refund` (TSRefund: the Panda refuses, play the bill as serious and as a bluffer) and `ts_map` (TSMap: sort furnace / war chest / pledge / meter into the 2x2). Grid: ex ante + contingent = reducible, ex ante + non contingent = sunk, ex post + contingent = tied hands, ex post + non contingent = installment. Reducible means paid now, refunded only if the sender FOLLOWS THROUGH (the story's "war chest"); it is the most credible, not a refund for quitting. Quek's term is "reducible costs", not "reducing power".
- The player is **the Bamboo** (`Critters` kind `bamboo`): introduced by an overlay when the first table opens (`TSTable.meet`), never named as Vietnam there. `ts_reveal` is no longer in the slide list: `ts_bamboo` (TSBamboo) is the single reveal. It reveals the Bamboo as Vietnam ("bamboo diplomacy"), compares the player's move mix with `VIETNAM.style`, and lists dated evidence. Never name Vietnam before `ts_bamboo`. Sources: `research_notes/Vietnam bamboo evidence.md`.
- Table balance (Dec 2026 playtest): `PAY.eagleSerious` 15, the Eagle's type is rerolled every round (`stick` 0) so the meter is honest, and under the flashlight checkers share the Eagle's pile with no snub (+1 if it bluffs). Goal checked by node sim: the best move depends on the signal (words: middle; pledge: about even; furnace: Eagle; flashlight: check on loud signals), and the Reader wins on default dials while each dial changes the winner.
- Playtest round 2 (Dec 2026): one everyday name per cost everywhere (Words, Furnace, Pledge, Meter, War chest); textbook terms only on the sorting grid and theory. Plain verbs: "give up", never "back down". A serious Eagle is resolved: carrying out costs 0, giving up costs it 2 face (`CUT`/`FACE` in TSRefund). Bluffers pledge only 6% at the table. Under the flashlight the player's moves are Check / Middle / Open (Check replaces siding, which it dominated). Each seat keeps its round gain badge; the playground caption explains the dial last turned. Vietnam evidence tags: E/H/V or `B` ("builds own"); no evidence item may be another country's action.
- Wave 3 (Dec 2026): 14 screens. `ts_fearon`, `ts_neighbours`, `ts_bets` are out of the slide list (classes kept): the Fearon lesson is one line in TSRefund ("Burn, pledge, or lock?"), each table seat shows its rule title and pops its rule on tap, and TSPlayground opens with a bet (dials locked until you pick a bar).
- Playtest round 3 (Dec 2026): TSRefund notes are keyed by type, button and signal (`REFUND_NOTE[type][how][sig]`); the war chest locks 7 (same price as the burn, refunded to the follower through), jar odds 9/1, so it is the most credible. Giving up costs a serious Eagle 2 for "the cut-off you wanted" (resolve, not face). Table seats show a "?" and pop rules below the seat; any tap or a pick closes them; before the flashlight only the first sentence of a rule shows. Loss lines show the maths. TSPlayground shows its next button only after a dial is turned. Vietnam bars are counted from the tagged evidence (builds own counts as middle): E .125, H .75, V .125, O 0.
