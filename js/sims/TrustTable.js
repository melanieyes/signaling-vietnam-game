/*
  TrustTable.js: the chip economy behind the Trust-style story (TrustStory.js).

  Pure logic, no DOM, so node can run it (see the balance sim in the scratchpad).

  Each round:
    1. The Eagle is secretly SERIOUS or BLUFFING, rolled fresh every round
       (stick 0 by default), so the meter's P(serious | signal) is honest.
    2. It sends one signal: WORDS (free), PLEDGE (tied hands) or FURNACE (sunk).
       Serious Eagles pay for loud signals more often than bluffers do.
    3. Every seat picks at once:
         E  side with the Eagle   share of the Eagle's pile (PAY.eagleSerious if
                                  serious, 0 if bluffing), split among everyone
                                  who sided; -1 because the Panda snubs you
         H  stay in the middle    +2, safe
         O  open the door         share of the Panda's pile (PAY.panda), split
                                  among the open doors; -PAY.cut if the Eagle
                                  meant it (or, with a flashlight, if caught)
         V  let them check        flashlight only: checkers share the Eagle's pile
                                  with its side (no snub), +1 if it was bluffing
    4. Flip: the Eagle's type is revealed and chips move.
*/
var TrustTable = (function(){

  // the payoffs (tuned with the node balance sim)
  // Dec 2026 playtest: Eagle used to tie Middle (round(10/3) - 1 = 2) and
  // Check (+3 always) beat everything, so nothing was a real decision.
  var PAY = { eagleSerious: 15, eagleBluff: 0, panda: 8, cut: 10, middle: 2, check: 3, checkBluff: 1 };

  var CHOICES = {
    E: { key: "E", label: "Side with the Eagle", short: "Eagle",  icon: "▲" },
    H: { key: "H", label: "Stay in the middle",  short: "Middle", icon: "◆" },
    O: { key: "O", label: "Open the door",       short: "Open",   icon: "▼" },
    V: { key: "V", label: "Let them check",      short: "Check",  icon: "✓" }
  };

  var SIGNALS = {
    words:   { key: "words",   label: "Words",   tool: "just talk" },
    pledge:  { key: "pledge",  label: "Pledge",  tool: "a public oath" },
    furnace: { key: "furnace", label: "Furnace", tool: "burns its own chips" }
  };

  // how often each kind of Eagle sends each signal; `loudCost` moves bluffers
  // between words and the furnace (cheap furnace = bluffers copy it)
  function signalOdds(serious, loudCost){
    if(serious) return { furnace: .60, pledge: .25, words: .15 };
    var f = { low: .45, mid: .10, high: .02 }[loudCost || "mid"];
    // bluffers rarely pledge: a broken pledge costs them (TSRefund teaches this)
    return { furnace: f, pledge: .06, words: 1 - f - .06 };
  }

  // what the table believes after a signal: P(serious | signal)
  function belief(sig, prior, loudCost){
    var s = signalOdds(true, loudCost)[sig], b = signalOdds(false, loudCost)[sig];
    return (prior * s) / (prior * s + (1 - prior) * b);
  }

  function pick(odds, rnd){
    var r = rnd(), acc = 0;
    for(var k in odds){ acc += odds[k]; if(r < acc) return k; }
    return k;
  }

  // ---- the six neighbours: one rule each ----------------------------------
  // `ctx` = { round, signal, belief, flashlight, last }, where last is the
  // previous round's result (or null).
  var RULES = {
    oryx:    { name: "Oryx",    title: "The Loyalist",  rule: "Always sides with the Eagle. Lets inspectors in, once there are any.",
               voice: "Pick a side. I picked.",
               play: function(c){ return c.flashlight ? "V" : "E"; } },
    komodo:  { name: "Komodo",  title: "The Open Door", rule: "Sells to anyone. Always.",
               voice: "Business is business.",
               play: function(){ return "O"; } },
    lion:    { name: "Lion",    title: "The Late Copier", rule: "Copies whatever earned the most last round.",
               voice: "Whatever worked, I'll do.",
               play: function(c){
                 if(!c.last) return "H";
                 var best = c.last.picks.slice().sort(function(a, b){ return b.gain - a.gain; })[0].choice;
                 return best === "V" && !c.flashlight ? "E" : best;
               } },
    camel:   { name: "Camel",   title: "The Wall-Builder", rule: "Stays in the middle. Opens the door when the Eagle only talks.",
               voice: "Talk is cheap. Walls aren't.",
               play: function(c){ return c.signal === "words" && !c.flashlight ? "O" : "H"; } },
    peacock: { name: "Peacock", title: "The Reader",    rule: "Watches what the Eagle pays, not what it says.",
               voice: "Show me the bill.",
               play: function(c){
                 if(c.flashlight) return "V";
                 if(c.belief > .6) return "E";
                 if(c.belief < .12) return "O";
                 return "H";
               } },
    tiger:   { name: "Tiger",   title: "The Referee",   rule: "Stays in the middle. Lets inspectors in, once there are any.",
               voice: "My house, my rules.",
               play: function(c){ return c.flashlight ? "V" : "H"; } }
  };
  var ORDER = ["oryx", "komodo", "lion", "camel", "peacock", "tiger"];

  function newGame(opts){
    opts = opts || {};
    var g = {
      rnd: opts.rnd || Math.random,
      prior: opts.prior != null ? opts.prior : .5,    // share of serious Eagles
      stick: opts.stick != null ? opts.stick : 0,
      loudCost: opts.loudCost || "mid",
      flashlight: opts.flashlight || 0,               // catch chance, 0 = off
      seats: (opts.seats || ORDER).slice(),
      chips: {}, round: 0, serious: null, history: [], last: null
    };
    g.seats.forEach(function(s){ g.chips[s] = opts.start != null ? opts.start : 10; });
    return g;
  }

  // start a round: roll the Eagle and its signal
  function deal(g){
    g.round++;
    if(g.serious === null || g.rnd() > g.stick) g.serious = g.rnd() < g.prior;
    g.signal = pick(signalOdds(g.serious, g.loudCost), g.rnd);
    g.belief = belief(g.signal, g.prior, g.loudCost);
    return { round: g.round, signal: g.signal, belief: g.belief };
  }

  function botChoice(g, seat){
    return RULES[seat].play({ round: g.round, signal: g.signal, belief: g.belief, flashlight: g.flashlight > 0, last: g.last });
  }

  // resolve with every seat's choice: picks = { seat: "E"|"H"|"O"|"V" }
  function signed(n){ return (n > 0 ? "+" : n < 0 ? "−" : "±") + Math.abs(n); }
  function resolve(g, picks){
    var nE = 0, nO = 0, nV = 0, s;
    for(s in picks){ if(picks[s] === "E") nE++; if(picks[s] === "O") nO++; if(picks[s] === "V") nV++; }
    var nSide = nE + nV;   // under the flashlight, checkers count as the Eagle's side
    var eaglePile = g.serious ? PAY.eagleSerious : PAY.eagleBluff, pandaPile = PAY.panda;
    var out = { round: g.round, serious: g.serious, signal: g.signal, belief: g.belief, picks: [], eaglePile: eaglePile, pandaPile: pandaPile };
    g.seats.forEach(function(seat){
      var c = picks[seat], gain = 0, why = "", caught = false;
      if(c === "E"){ gain = Math.round(eaglePile / nSide) - 1; why = !eaglePile ? "a bluffing Eagle pays nobody, and the Panda stops trading with you (−1)" : nSide > 1 ? "split the Eagle's " + eaglePile + " " + nSide + " ways, minus 1 because the Panda stops trading with you" : "the Eagle's " + eaglePile + ", all yours, minus 1"; }
      else if(c === "H"){ gain = PAY.middle; why = "nobody can punish you"; }
      else if(c === "V"){ gain = g.serious ? Math.round(eaglePile / nSide) : PAY.checkBluff; why = g.serious ? "checked and trusted: the Eagle's " + eaglePile + " split " + nSide + " ways" : "checked; a bluffing Eagle pays just 1"; }
      else if(c === "O"){
        gain = Math.round(pandaPile / nO);
        caught = g.flashlight ? g.rnd() < g.flashlight : g.serious;
        why = nO > 1 ? "split the Panda's " + pandaPile + " " + nO + " ways" : "the Panda's " + pandaPile + ", all yours";
        if(caught){ why += " (" + signed(gain) + ")"; gain -= PAY.cut; why += g.flashlight ? ", but the flashlight caught you (−10)" : ", but the Eagle meant it: cut off (−10)"; }
      }
      g.chips[seat] = (g.chips[seat] || 0) + gain;
      out.picks.push({ seat: seat, choice: c, gain: gain, why: why, caught: caught });
    });
    g.last = out;
    g.history.push(out);
    return out;
  }

  // a whole bots-only round (for bets and the playground)
  function autoRound(g){
    deal(g);
    var picks = {};
    g.seats.forEach(function(s){ picks[s] = botChoice(g, s); });
    return resolve(g, picks);
  }

  // who the player's choices resemble: style mixes over E/H/O/V
  var STYLE = {
    // close to what each rule actually plays over 5 table + 3 flashlight rounds
    oryx:    { E: .63, V: .37, H: 0, O: 0 },
    lion:    { E: .35, H: .25, O: .20, V: .20 },
    tiger:   { H: .63, V: .37, E: 0, O: 0 },
    komodo:  { O: 1, H: 0, E: 0, V: 0 },
    camel:   { H: .75, O: .25, E: 0, V: 0 },
    peacock: { E: .35, H: .28, O: 0, V: .37 }
  };
  function match(choices){
    var mix = { E: 0, H: 0, O: 0, V: 0 };
    choices.forEach(function(c){ mix[c] = (mix[c] || 0) + 1; });
    var n = choices.length || 1;
    for(var k in mix) mix[k] /= n;
    var ranked = ORDER.map(function(a){
      var p = STYLE[a], dot = 0, na = 0, nb = 0;
      for(var k in mix){ dot += mix[k] * (p[k] || 0); na += mix[k] * mix[k]; nb += (p[k] || 0) * (p[k] || 0); }
      return { seat: a, score: na && nb ? dot / Math.sqrt(na * nb) : 0 };
    }).sort(function(x, y){ return y.score - x.score; });
    return { mix: mix, ranked: ranked, best: ranked[0].seat };
  }

  return {
    PAY: PAY, CHOICES: CHOICES, SIGNALS: SIGNALS, RULES: RULES, ORDER: ORDER, STYLE: STYLE,
    signalOdds: signalOdds, belief: belief, newGame: newGame, deal: deal,
    botChoice: botChoice, resolve: resolve, autoRound: autoRound, match: match
  };
})();

if(typeof window !== "undefined") window.TrustTable = TrustTable;
if(typeof module !== "undefined") module.exports = TrustTable;
