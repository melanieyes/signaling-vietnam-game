# Signals of Compute Power

An interactive explorable explanation about how AI chip policy works as a costly signal between great powers, and what that means for the middle powers caught in between.

![Signals of Compute Power](assets/cover2.png)

Built in the spirit of Nicky Case's ["The Evolution of Trust"](https://ncase.me/trust/): play first, name the idea after, one idea per screen, and chips as the one thing everyone counts. Pixel art, a cast of animals, and no country named until the very end.

## Play it

Live: https://melanieyes.github.io/signaling-vietnam-game/

## What you play

The Eagle (a great power that owns the best chips) threatens to cut off the Panda (a great power that wants them). Is the Eagle serious, or bluffing? The story runs in 14 short screens:

1. **Talk.** You are the Panda, guessing which of five Eagles is serious. You learn that words are free, and that a signal convinces only if a bluffer would not pay for it.
2. **Cost.** You are the Eagle, with a secret. You choose between burning chips, a pledge on TV, and a war chest, then the Panda says no and you find out when each bill arrives. Finally you sort the four kinds of cost into one grid.
3. **The table.** You become the Bamboo, a small neighbour that needs both giants, and sit down with six animals who each play one simple rule (tap a seat to read it). Five rounds: side with the Eagle, stay in the middle, or open the door to the Panda. The best move depends on what the Eagle just paid.
4. **Checking.** The Eagle gets a flashlight (chip tracking, audits), and a new move appears: let them check.
5. **The long run.** Bet on who gets richest on average, then turn three dials and watch the winner change.
6. **The reveal.** Find out who you really were, which neighbour you played most like, and who every neighbour really was, with dated, sourced evidence from 2023 to 2026.

![Your seat at the table: the Eagle burns chips, the meter says 86% serious, and seven players reveal their moves at once.](assets/table.png)

After the story come the theory, the argument, the credits, and an optional **hard mode**: the original three level sandbox with a belief threshold, a downstream shock, and a five round table.

## The ideas behind it

* **Fearon (1997):** a signal is believed when a bluffer could not afford to send it. Sinking costs and tying hands are two ways to make it costly.
* **Quek (2021):** costly signals come in four shapes, sorted by two questions. When do you pay: now (ex ante) or later (ex post)? And does giving up change the bill (contingent) or not?

| | Giving up changes the bill | Same bill whatever you do |
|---|---|---|
| **Pay now (ex ante)** | Reducible cost: the war chest | Sunk cost: the furnace |
| **Pay later (ex post)** | Tied hands: the pledge | Installment cost: the meter |

* **Credible is not the same as control:** a threat that is too believable can push the Panda to build its own chips.
* **Looking beats guessing:** checking can stand in for costly signals, and it changes who wins at the table.

It is a toy model for building intuition, not a forecast. The neighbours' rules are cartoons of real moves, not predictions.

<details>
<summary>Spoiler: the last reveal</summary>

Your own seat at the table is the Bamboo. At the end it turns out to be Vietnam, whose foreign policy is known as "bamboo diplomacy": strong roots, solid stems and flexible branches. The game compares your moves with Vietnam's real mix and shows ten dated events, each checked against a second source. The sources are in `research_notes/Vietnam bamboo evidence.md`.

</details>

## Run it locally

This is **vanilla JavaScript with no build step, no framework, and no package manager**. You only need a static file server, because some content loads over `fetch()`, which fails on `file://`.

```bash
git clone https://github.com/melanieyes/signaling-vietnam-game.git
cd signaling-vietnam-game
python3 -m http.server 8731
```

Then open http://localhost:8731. Pick a fresh port if 8731 is busy, and hard refresh (Ctrl+Shift+R) after pulling changes.

There is nothing to compile: edit a file and reload the browser. The only check in use is a syntax pass on any JS file you edit:

```bash
node --check js/sims/TrustStory.js
```

## Project layout

```
index.html        loads everything in order (lib, core, sims, slides, main)
words.html        text copy for the older text slides, keyed by id
css/              slides.css (engine), pixel.css (the pixel skin), story.css (the story screens)
js/lib/           helpers.js (the pub/sub engine) and sound.js
js/core/          components: Slideshow, Button, TextBox, Background, Critters (the pixel cast)
js/sims/          TrustTable.js (the chip economy), TrustStory.js (the 14 story screens),
                  SignalingState.js and Level1..3 (hard mode)
js/slides/        one file per section, each pushing its slides onto the SLIDES array
research_notes/   sources behind the roster and the reveal
reports/          the research report on middle powers and compute signaling
signals_of_compute_power_copilot_spec_v2.json   the original model spec
```

Scripts load in a strict order and everything is global, so a new file needs its `<script>` tag placed in the right band of `index.html`. `TrustTable.js` also runs in Node, so you can balance test the payoffs before changing them.

## Credits

Created by Melanie ([github](https://github.com/melanieyes)).

Interface, sound, and explorable style adapted from Nicky Case's ["The Evolution of Trust"](https://ncase.me/trust/). The signaling model builds on [Fearon (1997)](https://www.jstor.org/stable/174551) and [Quek (2021)](https://doi.org/10.1017/S0003055420001094).
