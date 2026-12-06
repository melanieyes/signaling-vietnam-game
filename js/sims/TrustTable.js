/*
  TrustTable.js: the chip economy behind the Trust-style story (TrustStory.js).

  Pure logic, no DOM, so node can run it (see the balance sim in the scratchpad).

  Each round:
    1. The Eagle is secretly SERIOUS or BLUFFING (the type is sticky: it stays
       the same with probability `stick`, so reading the last round is useful).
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
         V  let them check        +3, safe (only when the flashlight is on)
    4. Flip: the Eagle's type is revealed and chips move.
*/
var TrustTable = (function(){

  // the payoffs (tuned with the node balance sim)
  var PAY = { eagleSerious: 10, eagleBluff: 0, panda: 8, cut: 10, middle: 2, check: 3 };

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
    return { furnace: f, pledge: .15, words: 1 - f - .15 };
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
    oryx:    { name: "Oryx",    title: "The Loyalist",  rule: "Always sides with the Eagle.",
               voice: "Pick a side. I picked.",
               play: function(c){ return c.flashlight ? "V" : "E"; } },
    komodo:  { name: "Komodo",  title: "The Open Door", rule: "Sells to anyone. Always.",
               voice: "Business is business.",
               play: function(){ return "O"; } },
    lion:    { name: "Lion",    title: "The Late Copier", rule: "Does what most of the table did last round.",
               voice: "I'll write my own rule. Later.",
               play: function(c){
                 if(!c.last) return "H";
                 var n = {}, best = "E";
                 c.last.picks.forEach(function(p){ n[p.choice] = (n[p.choice] || 0) + 1; });
                 for(var k in n){ if(n[k] > (n[best] || 0)) best = k; }
                 return best === "V" && !c.flashlight ? "E" : best;
               } },
    camel:   { name: "Camel",   title: "The Wall-Builder", rule: "Always stays in the middle.",
               voice: "Walls between everything.",
               play: function(){ return "H"; } },
    peacock: { name: "Peacock", title: "The Reader",    rule: "Watches what the Eagle pays, not what it says.",
               voice: "Show me the bill.",
               play: function(c){
                 if(c.flashlight) return "V";
                 if(c.belief > .6) return "E";
                 if(c.belief < .3) return "O";
                 return "H";
               } },
    tiger:   { name: "Tiger",   title: "The Referee",   rule: "Stays in the middle. Lets checkers in when there are any.",
               voice: "My house, my rules.",
               play: function(c){ return c.flashlight ? "V" : "H"; } }
  };
  var ORDER = ["oryx", "komodo", "lion", "camel", "peacock", "tiger"];

  function newGame(opts){
    opts = opts || {};
    var g = {
      rnd: opts.rnd || Math.random,
      prior: opts.prior != null ? opts.prior : .5,    // share of serious Eagles
      stick: opts.stick != null ? opts.stick : .7,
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
  function resolve(g, picks){
    var nE = 0, nO = 0, s;
    for(s in picks){ if(picks[s] === "E") nE++; if(picks[s] === "O") nO++; }
    var eaglePile = g.serious ? PAY.eagleSerious : PAY.eagleBluff, pandaPile = PAY.panda;
    var out = { round: g.round, serious: g.serious, signal: g.signal, belief: g.belief, picks: [], eaglePile: eaglePile, pandaPile: pandaPile };
    g.seats.forEach(function(seat){
      var c = picks[seat], gain = 0, why = "", caught = false;
      if(c === "E"){ gain = Math.round(eaglePile / nE) - 1; why = !eaglePile ? "a bluffing Eagle pays nobody" : nE > 1 ? "split the Eagle's " + eaglePile + " " + nE + " ways" : "the Eagle's " + eaglePile + ", all yours"; }
      else if(c === "H"){ gain = PAY.middle; why = "safe in the middle"; }
      else if(c === "V"){ gain = PAY.check; why = "checked and trusted"; }
      else if(c === "O"){
        gain = Math.round(pandaPile / nO);
        caught = g.flashlight ? g.rnd() < g.flashlight : g.serious;
        if(caught){ gain -= PAY.cut; why = g.flashlight ? "the flashlight caught you" : "the Eagle meant it: cut off"; }
        else why = nO > 1 ? "split the Panda's " + pandaPile + " " + nO + " ways" : "the Panda's " + pandaPile + ", all yours";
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
    oryx:    { E: .55, V: .35, H: .10, O: 0 },
    lion:    { E: .50, V: .20, H: .25, O: .05 },
    tiger:   { H: .45, V: .35, E: .10, O: .10 },
    komodo:  { O: .50, H: .40, E: .10, V: 0 },
    camel:   { H: .55, E: .20, V: .10, O: .15 },
    peacock: { H: .40, E: .30, O: .25, V: .05 }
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
