/*
  SignalingState.js: the engine for the 3-level "Signals of Compute Power" game.

  ONE place holds everything that is not DOM:
    - window.signalingGameState   the live state tree (level1.history survives replays)
    - all tuning tables           GAUGE_BASELINES, ACTION_DELTAS, LIKELIHOODS, thresholds
    - all narrative copy          NARRATIVE (Level 1 beats, the 9-cell matrix, Level 3 debriefs)
    - pure math                   updateBelief, classifyEquilibrium, startingGauges, classifyEnding
    - transitions                 sendSignal, commitCountry, applyAction, maybeWhiplash, replay/rewrite
    - tiny shared DOM helpers      el, btn, barRow, setBar, typewriter

  The three Level components stay thin: they read window.signalingGameState, call these
  transitions, and animate. No framework, no build step. Load this BEFORE the Level files.
*/
(function(){

  function clamp(v, lo, hi){ return Math.max(lo, Math.min(hi, v)); }

  // ---------------------------------------------------------------------------
  // LEVEL 1 MATH  (Bayes update with credibility memory)
  // ---------------------------------------------------------------------------

  // P(signal | type). The gap between h and l is how "separating" a signal is.
  var LIKELIHOODS = {
    costly: { h: 0.85, l: 0.15 }, // honest, hard to fake
    cheap:  { h: 0.55, l: 0.50 }, // uninformative
    slow:   { h: 0.70, l: 0.35 }, // partially separating
    verify: { h: 0.72, l: 0.28 }  // monitoring: credibility builds each time it is renewed
  };

  // mu* = (q + l) / (g + d + l). Defaults give mu* = 0.5.
  var THRESHOLD_PARAMS = { q: 0.25, l: 0.3, g: 0.4, d: 0.3 };  // mu* = 0.55
  function adaptationThreshold(p){
    p = p || THRESHOLD_PARAMS;
    return (p.q + p.l) / (p.g + p.d + p.l);
  }

  // Memory is the whole point: each prior cheap signal erodes how much Beijing
  // believes the next cheap one. Each prior costly signal earns lasting trust.
  function effectiveLikelihood(signal, history){
    var base = LIKELIHOODS[signal];
    // `history` already holds the signal being sent now: memory is about PRIOR sends
    history = history.slice(0, -1);
    var cheapCount  = history.filter(function(s){ return s === "cheap"; }).length;
    var costlyCount = history.filter(function(s){ return s === "costly"; }).length;
    var h = base.h;
    if(signal === "cheap") h = Math.max(0.50, base.h - 0.08 * cheapCount);
    var l = base.l;
    // installment logic: bluffers drop out of a cost paid every month, so each
    // renewal of Verify & Track makes a low-resolve sender less likely to keep it up
    if(signal === "verify") l = base.l * Math.pow(0.75, history.filter(function(s){ return s === "verify"; }).length);
    h = Math.min(0.95, h + 0.03 * costlyCount);
    return { h: h, l: l };
  }

  function updateBelief(prior, signal, history){
    var e = effectiveLikelihood(signal, history);
    var posterior = (prior * e.h) / (prior * e.h + (1 - prior) * e.l);
    return { posterior: posterior, h: e.h, l: e.l };
  }

  function classifyEquilibrium(posterior, thr, h, l){
    var gap = h - l;
    if(gap < 0.15) return "pooling";
    if(gap > 0.40 && posterior > thr) return "separating";
    return "semi";
  }

  // Global Spillover (0..100): shockwave intensity that bleeds into Level 3.
  function computeSpillover(outcome, history){
    var base = { separating: 60, pooling: 35, semi: 45 }[outcome];
    var cheapCount = history.filter(function(s){ return s === "cheap"; }).length;
    return Math.min(100, base + 5 * cheapCount);
  }

  // China's visible reaction intensity for the Level 1 meters (0..1).
  var CHINA_REACTION = {
    costly: { intensity: 0.85, label: "The Panda races to build its own" },
    cheap:  { intensity: 0.80, label: "The Panda slips through the loophole" },
    slow:   { intensity: 0.50, label: "The Panda hedges and waits" },
    verify: { intensity: 0.55, label: "The Panda hunts for blind spots" }
  };

  // ---------------------------------------------------------------------------
  // LEVEL 3 MATH  (gauges, deltas, classifier)
  // ---------------------------------------------------------------------------

  var GAUGE_BASELINES = {
    chokepoint: {
      separating: { roomToMove: 38, usStanding: 45, chinaMarket: 46 },
      pooling:    { roomToMove: 60, usStanding: 60, chinaMarket: 75 },
      semi:       { roomToMove: 50, usStanding: 50, chinaMarket: 55 }
    },
    cloud: {
      separating: { roomToMove: 55, trust: 35, profit: 75 },
      pooling:    { roomToMove: 60, trust: 55, profit: 70 },
      semi:       { roomToMove: 50, trust: 50, profit: 55 }
    },
    adapter: {
      separating: { roomToMove: 60, investment: 75, lockin: 55 },
      pooling:    { roomToMove: 50, investment: 45, lockin: 45 },
      semi:       { roomToMove: 52, investment: 50, lockin: 45 }
    }
  };

  var ACTION_DELTAS = {
    chokepoint: {
      fullEnforcement:     { usStanding: +28, chinaMarket: -32, roomToMove: -15 },
      calibratedCarveouts: { usStanding:  +4, chinaMarket:  +6, roomToMove: +12 },
      diversifyCustomers:  { usStanding:  +6, chinaMarket:  -8, roomToMove: +18 },
      friendShore:         { usStanding: +18, chinaMarket:  -5, roomToMove:  -8 }
    },
    cloud: {
      strictKyc:           { trust: +28, profit: -18, roomToMove:  +5 },
      techNeutralOpenDoor: { trust: -28, profit: +25, roomToMove: -12 },
      sovereignCompliance: { trust: +10, profit:  -6, roomToMove: +10 },
      verticalize:         { trust:  +3, profit: -10, roomToMove: +12 }
    },
    adapter: {
      friendShoreHard:     { investment: +30, lockin: +25, roomToMove: -15 },
      modularStandards:    { investment:  +4, lockin: -16, roomToMove: +10 },
      multiAlignment:      { investment:  +2, lockin:  -5, roomToMove: +12 },
      digitalSovereignty:  { investment: -10, lockin: -12, roomToMove: +15 }
    }
  };

  // Spillover folds into the inherited budget: a noisier Level 1 hands every
  // middle power a worse starting hand.
  function startingGauges(who, outcome, spillover){
    var country = archOf(who);
    var base = {};
    // Level 1 may not have been played yet (e.g. jumped here from the footer dots)
    if(!GAUGE_BASELINES[country][outcome]) outcome = "semi";
    if(typeof spillover !== "number" || isNaN(spillover)) spillover = 50;
    var src = GAUGE_BASELINES[country][outcome];
    for(var k in src) base[k] = src[k];
    var tweak = (ROSTER[who] && ROSTER[who].tweak) || {};
    for(var tk in tweak) base[tk] = clamp(base[tk] + tweak[tk], 0, 100);
    var t = Math.round((spillover - 50) / 5); // tension delta, negative when calm

    base.roomToMove = clamp(base.roomToMove - t, 0, 100);
    if(country === "chokepoint") base.chinaMarket = clamp(base.chinaMarket - t, 0, 100);
    if(country === "cloud")      base.trust       = clamp(base.trust - t, 0, 100);
    if(country === "adapter")    base.lockin      = clamp(base.lockin + t, 0, 100);
    return base;
  }

  // Read the FINAL gauge state. Failure modes first, then win, then survive.
  function classifyEnding(who, g){
    var country = archOf(who);
    if(country === "chokepoint"){
      if(g.chinaMarket < 25 || g.roomToMove < 18) return "captured";
      if(g.usStanding < 32) return "cutOff";
      if(g.roomToMove >= 55 && g.usStanding >= 45 && g.chinaMarket >= 40) return "indispensable";
      return "squeezed";
    }
    if(country === "cloud"){
      if(g.trust  < 30) return "slammedShut";
      if(g.profit < 30) return "hollowedOut";
      if(g.roomToMove >= 60 && g.trust >= 55 && g.profit >= 45) return "trustedNeutral";
      return "tolerated";
    }
    if(country === "adapter"){
      if(g.lockin     >= 70) return "vassal";
      if(g.investment <  40) return "passedOver";
      if(g.roomToMove >= 60 && g.lockin <= 45 && g.investment >= 55) return "sovereignAdapter";
      return "growingButTethered";
    }
  }

  // Optional juice: Washington reverses course on a player who coasted in a
  // leaky (pooling) world after a single move. Returns the gauge hit, or null.
  function maybeWhiplash(state){
    var L1 = state.level1, L3 = state.level3;
    if(!(L1.outcome === "pooling" && L3.actionsTaken.length === 1)) return null;
    var hit = {
      chokepoint: { usStanding: -22, chinaMarket: -10 },
      cloud:      { trust: -25 },
      adapter:    { lockin: +20 }
    }[archOf(L3.country)];
    for(var k in hit) L3.gauges[k] = clamp(L3.gauges[k] + hit[k], 0, 100);
    return hit;
  }

  // ---------------------------------------------------------------------------
  // STATIC META  (which gauges each country shows, ending kinds)
  // ---------------------------------------------------------------------------

  var COUNTRY_META = {
    chokepoint: {
      key: "chokepoint", name: "The Choke-point Holder", example: "",
      role: "Controls the machines no one else can build.",
      gauges: [
        { key: "usStanding",  label: "Eagle standing", good: true },
        { key: "chinaMarket", label: "Panda market",  good: true }
      ],
      winThreshold: 55
    },
    cloud: {
      key: "cloud", name: "The Cloud / AI Hub", example: "",
      role: "Rents the compute everyone else needs.",
      gauges: [
        { key: "trust",  label: "Eagle trust", good: true },
        { key: "profit", label: "Profit",     good: true }
      ],
      winThreshold: 60
    },
    adapter: {
      key: "adapter", name: "The Infrastructure Adapter", example: "",
      role: "Absorbs the supply chain fleeing the split.",
      gauges: [
        { key: "investment", label: "Investment",    good: true  },
        { key: "lockin",     label: "Lock-in risk",  good: false }
      ],
      winThreshold: 60
    }
  };
  var COUNTRY_ORDER = ["chokepoint", "cloud", "adapter"];

  // ---------------------------------------------------------------------------
  // THE ROSTER: six middle powers, each drawn as its national animal. Players
  // never see a country name until the postcard at the end of the round.
  // `arch` picks the gauge set + shared cards above; `signature` is the one move
  // only this player has; `postcard` is the real, dated event the play echoes
  // (from reports/Middle powers compute signaling.md).
  // tilt: +1 leans to the Eagle, -1 to the Panda, 0 neither.
  // hedge: card keeps both doors open (its payoff depends on the neighbours).
  // divert: card risks a "diversion draw" (the Eagle may trace the chips).
  // ---------------------------------------------------------------------------
  var ROSTER = {
    lion: {
      arch: "chokepoint", strategy: "Specialise", alignBias: 0.70,
      tweak: {},
      blurb: "Holds a machine nobody else can build.",
      signature: { key: "ownTermsControls", label: "Controls on Our Own Terms",
        blurb: "Copy the Eagle's rule a few months later, in your own law.",
        delta: { usStanding: +14, chinaMarket: -10, roomToMove: +6 }, tilt: +1,
        line: "You published your own rule, months after the Eagle's. Same substance, your letterhead. The Panda reads the substance, and starts counting the parts it could stop sending you." },
      postcard: {
        country: "the Netherlands", date: "30 Sep → 19 Nov 2025",
        event: "The Dutch government took control of chipmaker Nexperia. China banned exports of Nexperia chips packaged in China, and seven weeks later The Hague suspended its order.",
        mechanism: "Installment costs (ASML's lost China sales), and a hand-tying move that bent under a counter-squeeze.",
        lesson: "A choke-point protects you only while you can absorb the other side's counter-choke.",
        source: "https://www.aljazeera.com/economy/2025/11/20/the-netherlands-suspends-takeover-of-nexperia-easing-tensions-with-china"
      }
    },
    oryx: {
      arch: "cloud", strategy: "Anchor", alignBias: 0.90,
      tweak: { trust: +6 },
      blurb: "Has the money and the power plants. Wants the Eagle's best chips.",
      signature: { key: "ripOutRivalKit", label: "Rip Out the Rival Kit",
        blurb: "Tear out the Panda's hardware first, then ask the Eagle for chips.",
        delta: { trust: +30, profit: -6, roomToMove: -10 }, tilt: +1,
        line: "You paid before anyone promised anything. The Eagle sends chips... in small batches, with an inspector on site, and an expiry date." },
      postcard: {
        country: "the UAE", date: "16 Apr 2024 → Jul 2026",
        event: "Microsoft took a $1.5bn stake in G42 after G42 quietly agreed with Washington to divest from China and phase out Huawei gear. Even so, US chips came in capped batches, with a 2027 deadline unless G42 moves its headquarters to the US.",
        mechanism: "A sunk cost paid up front, then contracts that tie its hands. The US answered in installments.",
        lesson: "Even a sunk cost did not end the doubt. The Eagle kept checking.",
        source: "https://www.bloomberg.com/news/articles/2024-04-16/g42-made-secret-pact-with-us-to-divest-from-china-before-microsoft-deal"
      }
    },
    tiger: {
      arch: "cloud", strategy: "Broker (own law)", alignBias: 0.60,
      tweak: { profit: +5 },
      blurb: "Hosts the data centres. Polices them in its own name.",
      signature: { key: "ownLawPermit", label: "Permit Under Our Own Law",
        blurb: "Deliver the Eagle's result with your own trade law, so the Panda has no foreign rule to blame.",
        delta: { trust: +16, profit: -4, roomToMove: +10 }, tilt: 0,
        line: "Your own ministry now stamps every chip that leaves. The Eagle gets the result it wanted; the Panda gets no foreign law to be angry at." },
      postcard: {
        country: "Malaysia", date: "14 Jul 2025 → 19 Nov 2026",
        event: "Malaysia made exports of US AI chips need a permit under its own Strategic Trade Act. In November 2026 a new US rule named Malaysia among five countries needing US licences anyway.",
        mechanism: "Weak hand-tying under its own law: a ministerial, interim permit.",
        lesson: "Enforcing in your own name works only while the Eagle treats your law as good as its own.",
        source: "https://www.therakyatpost.com/news/malaysia/2026/11/26/no-permit-no-chips-u-s-trade-rule-puts-malaysias-data-centres-on-ice/"
      }
    },
    komodo: {
      arch: "cloud", strategy: "Open Door", alignBias: 0.25,
      tweak: { profit: +6, trust: -8 },
      blurb: "Big, fast-growing, and welcoming to everyone.",
      signature: { key: "joinEveryClub", label: "Join Every Club",
        blurb: "Sign up for the Panda's club and welcome the Eagle's chips in the same week.",
        delta: { trust: -12, profit: +18, roomToMove: +8 }, tilt: -1, hedge: true, divert: true,
        line: "A Panda-club badge on one side, an Eagle-chip campus on the other. Everyone is welcome, as long as nobody checks where the chips end up." },
      postcard: {
        country: "Indonesia", date: "6 Jan 2025 → 19 Nov 2026",
        event: "Indonesia joined BRICS as a full member while courting Nvidia data centres. After a US probe into chips rented to a Chinese firm, the November 2026 US rule required licences for advanced chips going to Indonesia.",
        mechanism: "Hand-tying toward China (club membership); the ambiguity was later priced by the US.",
        lesson: "An open door is cheap until the diversion becomes visible.",
        source: "https://www.aljazeera.com/news/2025/1/7/indonesia-joins-brics-group-of-emerging-economies"
      }
    },
    camel: {
      arch: "adapter", strategy: "Compartmentalise", alignBias: 0.45,
      tweak: { investment: +4 },
      blurb: "Money to spend. Builds walls between the Eagle's room and the Panda's.",
      signature: { key: "ringFence", label: "Ring-Fence the Chips",
        blurb: "Eagle chips behind one wall, Panda models and cloud welcome outside it.",
        delta: { investment: +12, lockin: -10, roomToMove: +12 }, tilt: 0, hedge: true,
        line: "The Eagle's chips sit behind a wall it can inspect. Outside the wall, the Panda's models and cloud are welcome. Each giant sees the room it likes, for now." },
      postcard: {
        country: "Saudi Arabia", date: "28 Oct 2025",
        event: "The head of Saudi AI champion Humain vowed never to use Huawei chips while seeking US chips. Around that ring-fenced US core, Humain commissioned an Arabic model from China's MiniMax and Tencent Cloud won a Saudi licence.",
        mechanism: "A narrow hand-tying pledge to the US; cheap, open moves toward China outside the fence.",
        lesson: "Compartments work until the Eagle stretches its rules over the wall.",
        source: "https://www.bloomberg.com/news/articles/2025-10-28/saudi-ai-chief-vows-not-to-use-huawei-tech-in-bid-for-us-chips"
      }
    },
    peacock: {
      arch: "adapter", strategy: "Multi-align", alignBias: 0.50,
      tweak: { investment: +5, roomToMove: +5 },
      blurb: "A huge market everyone courts. Promises nobody anything.",
      signature: { key: "payQuietly", label: "Pay Quietly, Pledge Nothing",
        blurb: "Do what the Eagle wants, but never say so out loud.",
        delta: { investment: +16, lockin: -4, roomToMove: +8 }, tilt: 0, hedge: true,
        line: "Your firms quietly do what the Eagle asked. Your ministry says only that 'energy security is the supreme priority', and confirms nothing." },
      postcard: {
        country: "India", date: "Feb 2026",
        event: "The White House said India had committed to stop importing Russian oil. India's foreign ministry refused to confirm it, while Indian refiners cut Russian purchases to a two-year low. Its national AI compute (about 38,000 GPUs) runs almost entirely on US chips.",
        mechanism: "Pays a real cost, but refuses to tie its hands in public.",
        lesson: "Costly action plus no promise keeps both doors ajar, and both giants guessing.",
        source: "https://m.thewire.in/article/diplomacy/mea-russian-oil-venezuelan-purchase-trump-india-us-trade-deal"
      }
    }
  };
  var ROSTER_ORDER = ["lion", "oryx", "tiger", "komodo", "camel", "peacock"];

  // How the shared archetype cards lean (see the ROSTER note above).
  var CARD_TRAITS = {
    fullEnforcement:     { tilt: +1 },
    calibratedCarveouts: { tilt:  0, hedge: true },
    diversifyCustomers:  { tilt:  0, hedge: true },
    friendShore:         { tilt: +1 },
    strictKyc:           { tilt: +1 },
    techNeutralOpenDoor: { tilt: -1, hedge: true, divert: true },
    sovereignCompliance: { tilt:  0 },
    verticalize:         { tilt:  0 },
    friendShoreHard:     { tilt: +1 },
    modularStandards:    { tilt:  0, hedge: true },
    multiAlignment:      { tilt:  0, hedge: true },
    digitalSovereignty:  { tilt:  0 }
  };

  function archOf(country){ return ROSTER[country] ? ROSTER[country].arch : country; }

  // The four shared cards for the archetype, plus this player's signature move.
  function menuFor(country){
    var arch = archOf(country);
    var menu = ACTION_MENU[arch].map(function(m){
      var t = CARD_TRAITS[m.key] || {};
      return { key: m.key, label: m.label, blurb: m.blurb, tilt: t.tilt || 0, hedge: !!t.hedge, divert: !!t.divert };
    });
    var sig = ROSTER[country] && ROSTER[country].signature;
    if(sig) menu.push({ key: sig.key, label: sig.label, blurb: sig.blurb, tilt: sig.tilt || 0,
      hedge: !!sig.hedge, divert: !!sig.divert, signature: true });
    return menu;
  }
  function cardFor(country, key){
    var m = menuFor(country);
    for(var i = 0; i < m.length; i++) if(m[i].key === key) return m[i];
    return null;
  }

  // The neighbours move too. Each other middle power publicly leans to the
  // Eagle or keeps hedging; a world where the Eagle's signal was believed
  // (separating) pulls more of them in. Deterministic, so replaying a
  // different signal visibly changes who lines up.
  var WORLD_PULL = { separating: +0.2, semi: 0, pooling: -0.2 };
  function peerMoves(country, outcome){
    var pull = WORLD_PULL[outcome] || 0;
    return ROSTER_ORDER.filter(function(k){ return k !== country; }).map(function(k){
      return { kind: k, aligned: ROSTER[k].alignBias + pull >= 0.55 };
    });
  }

  // Chance the Eagle traces diverted chips (Tran's "opacity" made into a dice roll).
  var DIVERT_ODDS = { separating: 0.6, semi: 0.45, pooling: 0.3 };

  // ===========================================================================
  // THE LONG GAME (Level 3): five rounds. Each round the Eagle and the Panda
  // move first (reacting to what you did last round), then you play a card,
  // then the neighbours line up. At the end the game tells you which real
  // country your play resembled, with dated evidence.
  // ===========================================================================
  var ROUNDS = 5;

  // Every card has a style; the style mix is what gets matched to a country.
  //   eagle  - leans to the Eagle        panda - leans to the Panda
  //   hedge  - keeps both doors open     own   - builds its own path
  //   verify - makes its behaviour checkable (the 2025-26 shift: KYC for cloud
  //            renters, chip-location checks, on-site auditors, trusted DCs)
  var STYLE_LABEL = { eagle: "leans Eagle", panda: "leans Panda", hedge: "hedge", own: "own path", verify: "verify" };
  function styleOf(card){
    if(card.style) return card.style;
    if(card.tilt > 0) return "eagle";
    if(card.tilt < 0) return "panda";
    return card.hedge ? "hedge" : "own";
  }

  // The verification card each archetype gets (new compute-governance tools).
  var VERIFY_CARDS = {
    chokepoint: { key: "remoteServiceLogs", label: "Log Every Remote Update",
      blurb: "What-if: let the Eagle audit every software update your machines get abroad. Keep selling older tools.",
      delta: { usStanding: +10, chinaMarket: -6, roomToMove: +5 }, style: "verify",
      line: "Every remote update to your machines now leaves a log the Eagle can read. You kept the old customers, and gave the Eagle a way to check instead of guess." },
    cloud: { key: "trustedDataCentre", label: "Trusted Data-Centre Standard",
      blurb: "Know every renter, check where every chip sits, host an auditor on site.",
      delta: { trust: +18, profit: -6, roomToMove: +8 }, style: "verify",
      line: "Renters show ID, chips report where they are, and an auditor has a desk in your lobby. Slower sales, but the Eagle can finally check instead of suspect." },
    adapter: { key: "ownAuditors", label: "Train Your Own Auditors",
      blurb: "What-if: a national compute registry and inspectors, so nobody has to take your word for it.",
      delta: { investment: -2, lockin: -6, roomToMove: +8 }, style: "verify",
      line: "You built the people and the registry to check your own compute. Both giants still have opinions, but now you have receipts." }
  };

  // Signature cards carry the style of the strategy they come from.
  var SIGNATURE_STYLE = { lion: "own", oryx: "eagle", tiger: "own", komodo: "panda", camel: "hedge", peacock: "own" };
  // shared cards whose style is not what their tilt alone suggests
  var STYLE_OVERRIDE = { sovereignCompliance: "hedge" };

  // What each real strategy looks like as a style mix (sums to 1).
  var PROFILES = {
    oryx:    { eagle: .60, verify: .30, own: .10 },
    lion:    { eagle: .40, own: .30, verify: .20, hedge: .10 },
    tiger:   { own: .50, eagle: .25, verify: .15, hedge: .10 },
    komodo:  { panda: .40, hedge: .40, own: .10, eagle: .10 },
    camel:   { hedge: .45, eagle: .25, verify: .15, panda: .10, own: .05 },
    peacock: { eagle: .35, own: .35, hedge: .25, verify: .05 }
  };

  // Dated evidence for the reveal (from reports/Middle powers compute signaling.md).
  var EVIDENCE = {
    oryx: [
      { date: "Dec 2023", text: "G42's CEO told the FT \"We cannot work with both sides\" and began phasing out Huawei hardware.", src: "https://fortune.com/2023/12/07/emirati-ai-company-picks-side-against-china-g24-us-sanctions/" },
      { date: "16 Apr 2024", text: "Microsoft took a $1.5bn stake in G42, after G42's secret pact with Washington to divest from China.", src: "https://www.bloomberg.com/news/articles/2024-04-16/g42-made-secret-pact-with-us-to-divest-from-china-before-microsoft-deal" },
      { date: "Jul 2026", text: "The UAE moved to a trusted US country group, but G42's licence-free chips expire on 6 Apr 2027 unless it becomes US-headquartered.", src: "https://www.govinfo.gov/content/pkg/FR-2026-07-14/html/2026-14132.htm" }
    ],
    lion: [
      { date: "Jun 2023", text: "The Netherlands issued its own national rules on ASML chip tools, months after Washington's.", src: "https://www.asml.com/en/news/press-releases/2023/statement-regarding-export-control-regulations-dutch-government" },
      { date: "30 Sep → 19 Nov 2025", text: "The Dutch took control of Nexperia; China banned Nexperia chip exports; seven weeks later the order was suspended.", src: "https://www.aljazeera.com/economy/2025/11/20/the-netherlands-suspends-takeover-of-nexperia-easing-tensions-with-china" },
      { date: "1 Dec 2026", text: "The Dutch parliament called the US MATCH Act \"unacceptable between transatlantic partners\".", src: "https://www.vlsi.kr/en/match-act-dutch-parliament-letter-en/" }
    ],
    tiger: [
      { date: "May 2024", text: "Anwar pitched Malaysia as \"the most neutral and non-aligned location for semiconductor production\".", src: "https://fortune.com/asia/2024/05/29/malaysia-prime-minister-anwar-ibrahim-touts-country-neutral-nonaligned-home-chip-companies-semiconductors-us-china" },
      { date: "May 2025", text: "Malaysia retracted a sovereign-AI plan built on Huawei Ascend chips within days of US guidance on Ascend.", src: "https://www.datacenterdynamics.com/en/news/malaysian-govt-retracts-launch-of-huawei-powered-sovereign-ai/" },
      { date: "14 Jul 2025", text: "Malaysia required permits for US AI chip exports under its own Strategic Trade Act. In Nov 2026 a US rule named it anyway.", src: "https://www.thestar.com.my/business/business-news/2025/07/14/miti-imposes-permit-requirement-on-us-origin-ai-chip-exports-to-close-regulatory-gaps" }
    ],
    komodo: [
      { date: "6 Jan 2025", text: "Indonesia joined BRICS; its foreign minister called it \"an embodiment of free-and-active policy\".", src: "https://www.aljazeera.com/news/2025/1/7/indonesia-joins-brics-group-of-emerging-economies" },
      { date: "Dec 2025", text: "Huawei Cloud planned a fourth Jakarta zone while an Nvidia AI campus was planned in Batam.", src: "https://www.thejakartapost.com/business/2025/12/03/huawei-cloud-to-expand-data-centers-in-indonesia-next-year" },
      { date: "Nov 2026", text: "A Chinese AI firm was reported renting ~2,300 Blackwell GPUs from an Indonesian provider; a later US rule named Indonesia among five countries needing licences.", src: "https://www.kirkland.com/publications/kirkland-alert/2026/11/bis-closes-the-remote-access-gap" }
    ],
    camel: [
      { date: "Jun 2023", text: "Saudi Arabia's foreign minister told the US that ties with China are not a \"zero-sum game\".", src: "https://www.scmp.com/news/world/middle-east/article/3223458/saudi-arabia-says-us-china-ties-not-zero-sum-game" },
      { date: "28 Oct 2025", text: "Humain's CEO said of Huawei chips \"I will never do that\", in a bid for US chips.", src: "https://www.bloomberg.com/news/articles/2025-10-28/saudi-ai-chief-vows-not-to-use-huawei-tech-in-bid-for-us-chips" },
      { date: "Sep 2026", text: "Around the US-chip core, Humain commissioned an Arabic model from China's MiniMax and Tencent Cloud won a Saudi licence.", src: "https://www.semafor.com/article/09/04/2026/chinese-tech-firms-deepen-ties-in-saudi-arabia" }
    ],
    peacock: [
      { date: "Feb 2026", text: "India's national AI mission empanelled about 38,000 GPUs from Nvidia, AMD, Intel, AWS and Google, with no Chinese accelerators listed.", src: "https://www.digitalindia.gov.in/press_release/india-to-add-20000-gpus-beyond-existing-38000-to-strengthen-national-ai-infrastructure-announces-meity-minister-shri-ashwini-vaishnaw-at-day-two-of-india-ai-impact-summit-2026/" },
      { date: "31 Aug 2025", text: "Modi and Xi called India and China \"development partners, not rivals\" at Tianjin.", src: "https://theprint.in/diplomacy/development-partners-not-rivals-say-modi-xi-at-meet-pm-underlines-peace-at-borders-key-to-growth-of-ties/2732795" },
      { date: "Feb 2026", text: "The White House said India would stop buying Russian oil; India's foreign ministry refused to confirm, while refiners quietly cut purchases.", src: "https://m.thewire.in/article/diplomacy/mea-russian-oil-venezuelan-purchase-trump-india-us-trade-deal" }
    ]
  };

  // The giants' moves. `like` is the real event each move echoes.
  // gauge: which gauge family it touches (econ = the archetype's money gauge,
  // west = Eagle standing/trust, panda = Panda market / lock-in pressure).
  var GIANT_MOVES = {
    eagle: {
      offer:    { title: "A trusted-partner chip batch", text: "The Eagle offers a capped batch of top chips to players it trusts.",
                  like: "19 Nov 2025: capped chip batches for G42 and Humain", src: "https://commerce.gov/news/press-releases/2025/11/statement-uae-and-saudi-chip-exports",
                  mood: "happy", pull: +0.10, mod: { eagle: 1.4 } },
      threaten: { title: "A licence rule names suspected hubs", text: "The Eagle names countries it thinks leak chips. Licences required.",
                  like: "19 Nov 2026: licence rule naming five countries", src: "https://www.kirkland.com/publications/kirkland-alert/2026/11/bis-closes-the-remote-access-gap",
                  mood: "angry", pull: +0.10, divertBoost: 0.2, hit: { roomToMove: -6 } },
      verify:   { title: "Chip-location checks + cloud KYC", text: "The Eagle wants to know where every chip sits and who rents it remotely.",
                  like: "Nov 2026: remote-access licence trigger for China-HQ cloud customers; chip-location checks proposed in Congress", src: "https://www.hklaw.com/en/insights/publications/2026/11/controls-in-the-cloud-bis-extends-export-controls",
                  mood: "neutral", pull: +0.05, divertBoost: 0.15, mod: { verify: 1.5, hedge: 0.7 } },
      trade:    { title: "The Eagle sells the Panda chips, for a cut", text: "The Eagle lets some chips go to the Panda in exchange for a 25% cut. Its own threats look cheaper now.",
                  like: "13 Jan 2026: H200 exports to China with a 25% cut", src: "https://bis.gov/press-release/department-commerce-revises-license-review-policy-semiconductors-exported-china",
                  mood: "happy", pull: -0.15, mod: { eagle: 0.6, hedge: 1.3 } },
      match:    { title: "Match our controls in 150 days", text: "The Eagle tells allies to copy its rules, or its rules will reach their machines anyway.",
                  like: "Apr 2026: the MATCH Act cleared committee (a bill, not law as of Dec 2026)", src: "https://www.govinfo.gov/content/pkg/BILLS-119hr8170ih/html/BILLS-119hr8170ih.htm",
                  mood: "angry", pull: +0.05, hit: { roomToMove: -5 }, mod: { own: 1.3, hedge: 0.7 } }
    },
    panda: {
      coerce:   { title: "A counter-squeeze", text: "The Panda cuts off parts and minerals to anyone who sided with the Eagle.",
                  like: "Oct 2025: China's Nexperia export ban; rare-earth curbs", src: "https://www.aljazeera.com/economy/2025/11/20/the-netherlands-suspends-takeover-of-nexperia-easing-tensions-with-china",
                  mood: "angry", pull: -0.05, hitEcon: -8 },
      court:    { title: "An invitation to the Panda's club", text: "Summit smiles and a free seat in a new AI cooperation club.",
                  like: "Jul 2026: WAICO launched with 29 signatories", src: "https://www.mfa.gov.cn/eng/xw/zyxw/202607/t20260717_11984766.html",
                  mood: "happy", pull: -0.10, mod: { panda: 1.4, hedge: 1.2 } },
      models:   { title: "Free open-weight models for everyone", text: "The Panda's best models are free to download. No chips required.",
                  like: "Oct 2026: DeepSeek and MiniMax allowed to keep selling abroad", src: "https://www.theregister.com/ai-and-ml/2026/10/26/after-threatening-ai-export-bans-china-allows-deepseek-to-keep-selling/5305267",
                  mood: "happy", pull: -0.05, econ: +4 },
      warn:     { title: "Helping the chip hunt breaks our law", text: "The Panda warns that firms enforcing the Eagle's curbs may face Panda lawsuits.",
                  like: "May 2025: China's commerce ministry warns firms about enforcing US curbs on Huawei chips", src: "https://en.people.cn/n3/2025/0521/c90000-20317729.html",
                  mood: "angry", pull: -0.05, mod: { verify: 0.7, eagle: 0.8 } }
    }
  };

  // The archetype's money gauge and its "how the Eagle sees you" gauge.
  var ECON_GAUGE = { chokepoint: "chinaMarket", cloud: "profit", adapter: "investment" };
  var WEST_GAUGE = { chokepoint: "usStanding", cloud: "trust", adapter: null };

  // The giants read the WHOLE TABLE's last round; round 1 follows the Level 1 signal.
  // Each move also picks targets: the Eagle threatens whoever leaned Panda,
  // hedged with an open door, or got caught; the Panda squeezes whoever leaned Eagle.
  var WESTISH = { eagle: 1, verify: 1 }, PANDAISH = { panda: 1 };
  function giantMoves(state){
    var L3 = state.level3, r = L3.round, arch = archOf(L3.country);
    var sig = state.level1.signal || "slow";
    var last = L3.lastPlays || [];
    var west = last.filter(function(pl){ return WESTISH[pl.style]; }).length;
    var east = last.filter(function(pl){ return PANDAISH[pl.style] || pl.caught; }).length;
    var hedgy = last.filter(function(pl){ return pl.style === "hedge"; }).length;
    var e, p;
    if(r === 1){
      e = { costly: "threaten", cheap: "trade", slow: "offer", verify: "verify" }[sig];
      p = { costly: "coerce", cheap: "court", slow: "models", verify: "warn" }[sig];
    } else {
      if(east >= 2) e = "threaten";
      else if(hedgy >= 3) e = "verify";
      else if(west >= 4) e = (r === 4 && arch === "chokepoint") ? "match" : "offer";
      else e = ["verify", "offer", "trade", arch === "chokepoint" ? "match" : "verify", "threaten"][r - 1];
      if(state.level1.outcome === "pooling" && e === "offer") e = "trade";
      if(west >= 3) p = (last.some(function(pl){ return pl.style === "verify"; }) && r % 2) ? "warn" : "coerce";
      else if(east >= 1 || hedgy >= 3) p = "court";
      else p = ["court", "models", "court", "coerce", "models"][r - 1];
    }
    // targets, from last round's plays
    var targets = { eagle: [], panda: [] };
    last.forEach(function(pl){
      if(e === "threaten" && (PANDAISH[pl.style] || pl.caught || (pl.style === "hedge" && pl.divert))) targets.eagle.push(pl.kind);
      if(e === "match" && pl.style === "hedge") targets.eagle.push(pl.kind);
      if(e === "offer" && WESTISH[pl.style]) targets.eagle.push(pl.kind);
      if(p === "coerce" && pl.style === "eagle") targets.panda.push(pl.kind);
      if(p === "warn" && pl.style === "verify") targets.panda.push(pl.kind);
      if(p === "court" && (pl.style === "hedge" || PANDAISH[pl.style])) targets.panda.push(pl.kind);
    });
    return { eagle: e, panda: p, targets: targets };
  }

  function lgClampAll(g){ for(var k in g) g[k] = clamp(Math.round(g[k]), 0, 100); }

  // Start a round: the giants move, and their news lands on whoever they target.
  function startRound(state){
    var L3 = state.level3, arch = archOf(L3.country), g = L3.gauges, me = L3.country;
    var mv = giantMoves(state);
    L3.news = mv;
    (L3.newsLog = L3.newsLog || []).push({ round: L3.round, eagle: mv.eagle, panda: mv.panda });
    var E = GIANT_MOVES.eagle[mv.eagle], P = GIANT_MOVES.panda[mv.panda];
    var hits = {};
    function add(k, v){ if(k && g[k] != null){ g[k] += v; hits[k] = (hits[k] || 0) + v; } }
    var eTarget = mv.targets.eagle.indexOf(me) >= 0, pTarget = mv.targets.panda.indexOf(me) >= 0;
    if(eTarget && E.hit) for(var hk in E.hit) add(hk, E.hit[hk]);
    // the Eagle's trusted batch is congestible: the fewer who leaned its way, the bigger each share
    if(eTarget && mv.eagle === "offer"){
      var share = Math.round(14 / Math.max(1, mv.targets.eagle.length));
      add(WEST_GAUGE[arch] || "investment", share); L3.offerShare = share;
    }
    if(pTarget && mv.panda === "warn") add(ECON_GAUGE[arch], -5);
    if(pTarget && P.hitEcon) add(ECON_GAUGE[arch], P.hitEcon);
    if(pTarget && mv.panda === "court") add(ECON_GAUGE[arch], +4);
    if(P.econ && arch !== "chokepoint") add(ECON_GAUGE[arch], P.econ);
    lgClampAll(g);
    L3.newsHits = hits;
    L3.plays = null;
    state.phase = "choose";
    return state;
  }

  // A bot picks its card: its real strategy's style mix, bent by the news,
  // by whether it is being targeted, and by how the table moved last round
  // (the cascade: once most players lean Eagle, the rest feel the pull).
  function botChoose(state, kind){
    var L3 = state.level3, menu = longMenu(kind);
    var E = L3.news.eagle, P = L3.news.panda;
    var last = L3.lastPlays || [];
    var westShare = last.length ? last.filter(function(pl){ return WESTISH[pl.style]; }).length / last.length : 0;
    var targetedE = L3.news.targets.eagle.indexOf(kind) >= 0 && E !== "offer";
    var targetedP = L3.news.targets.panda.indexOf(kind) >= 0 && P !== "court";
    var prev = last.filter(function(pl){ return pl.kind === kind; })[0];
    var weights = menu.map(function(card){
      var w = (PROFILES[kind][card.style] || 0.02) + 0.05;
      if(E === "verify" && card.style === "verify") w += 0.2;
      if(E === "trade" && card.style === "hedge") w += 0.15;
      if(E === "offer" && card.style === "eagle") w += 0.15;
      if(P === "court" && (card.style === "panda" || card.style === "hedge")) w += 0.12;
      if(P === "coerce" && card.style === "own") w += 0.12;
      if(targetedE && (card.style === "verify" || card.style === "eagle")) w += 0.3;
      if(targetedP && card.style === "own") w += 0.2;
      if(card.style === "eagle" || card.style === "verify") w += 0.25 * westShare;
      if(prev && prev.key === card.key) w *= 0.5;            // bots vary their play too
      return Math.max(0.01, w);
    });
    var total = weights.reduce(function(a, b){ return a + b; }, 0), roll = Math.random() * total;
    for(var i = 0; i < menu.length; i++){ roll -= weights[i]; if(roll <= 0) return menu[i]; }
    return menu[menu.length - 1];
  }

  // The full hand for the long game: 4 shared + 1 verification + 1 signature.
  function longMenu(country){
    var arch = archOf(country);
    var menu = menuFor(country).filter(function(m){ return !m.signature; });
    var v = VERIFY_CARDS[arch];
    menu.push({ key: v.key, label: v.label, blurb: v.blurb, tilt: 0, style: "verify", verify: true });
    var sig = ROSTER[country].signature;
    menu.push({ key: sig.key, label: sig.label, blurb: sig.blurb, tilt: sig.tilt || 0, hedge: !!sig.hedge,
      divert: !!sig.divert, signature: true, style: SIGNATURE_STYLE[country] });
    menu.forEach(function(m){ m.style = STYLE_OVERRIDE[m.key] || styleOf(m); });
    return menu;
  }

  // Play a card this round. Everyone at the table picks at the same time: the
  // five bots choose, then all six cards are revealed and scored together.
  // Effects are scaled for five rounds, shrink when you repeat a card, and are
  // bent by the giants' news and by what the rest of the table played.
  function playRound(state, key){
    var L3 = state.level3, who = L3.country, arch = archOf(who), g = L3.gauges;
    var card = null, menu = longMenu(who);
    for(var i = 0; i < menu.length; i++) if(menu[i].key === key) card = menu[i];
    if(!card || state.phase !== "choose") return state;

    // the bots pick simultaneously
    var plays = ROSTER_ORDER.filter(function(k){ return k !== who; }).map(function(k){
      var c = botChoose(state, k);
      return { kind: k, key: c.key, label: c.label, style: c.style, divert: !!c.divert, caught: false };
    });
    var E = GIANT_MOVES.eagle[L3.news.eagle], P = GIANT_MOVES.panda[L3.news.panda];
    var odds = (DIVERT_ODDS[state.level1.outcome] || 0.45) + (E.divertBoost || 0);
    plays.forEach(function(pl){ if(pl.divert && Math.random() < odds) pl.caught = true; });

    var src = card.signature ? ROSTER[who].signature.delta : card.verify ? VERIFY_CARDS[arch].delta : ACTION_DELTAS[arch][key];
    var used = L3.history.filter(function(h){ return h.key === key; }).length;
    // verification is an installment: renewing it does not wear out, it builds
    var scale = card.style === "verify" ? 0.6 : 0.6 * Math.pow(0.6, used);
    var mod = ((E.mod || {})[card.style] || 1) * ((P.mod || {})[card.style] || 1);

    var delta = {}, fx = { card: card, mod: mod, repeat: card.style === "verify" ? 0 : used, peerNote: null, caught: false, notes: [] };
    var prev = L3.history.length ? L3.history[L3.history.length - 1] : null;
    for(var d in src){
      var v = src[d] * scale;
      if(v > 0) v *= mod;          // the news amplifies or dampens the upside only
      delta[d] = v;
    }
    // the table: a hedge is lonely when most others leaned Eagle, safe in a crowd
    var westOthers = plays.filter(function(pl){ return WESTISH[pl.style]; }).length;
    var hedgeOthers = plays.filter(function(pl){ return pl.style === "hedge" || pl.style === "panda"; }).length;
    fx.westOthers = westOthers; fx.hedgeOthers = hedgeOthers;
    var money = ECON_GAUGE[arch], westG = WEST_GAUGE[arch];
    if(card.style === "hedge"){
      if(westOthers >= 3){
        delta.roomToMove = (delta.roomToMove || 0) - 4 * (westOthers - 1);
        delta[money] = (delta[money] || 0) - 3; fx.peerNote = "lonely";
      }
      else if(hedgeOthers >= 3){ delta.roomToMove = (delta.roomToMove || 0) + 4; fx.peerNote = "crowd"; }
    }
    // installment: each verify in a row adds a little more credibility
    if(card.style === "verify"){
      var streak = 0;
      for(var hi = L3.history.length - 1; hi >= 0 && L3.history[hi].style === "verify"; hi--) streak++;
      if(streak){
        if(westG) delta[westG] = (delta[westG] || 0) + 3 * streak;
        else delta.lockin = (delta.lockin || 0) - 3 * streak;
        fx.notes.push("streak");
      }
    }
    // tied hands: walking back a public pledge to the Eagle costs you with the Eagle
    if(prev && (prev.style === "eagle" || prev.style === "verify") && (card.style === "panda" || card.divert)){
      if(westG) delta[westG] = (delta[westG] || 0) - 10;
      else delta.roomToMove = (delta.roomToMove || 0) - 8;
      fx.notes.push("renege");
    }
    // predictability: the third time you play the same card, everyone has priced you in
    if(card.style !== "verify" && used >= 2){
      delta.roomToMove = (delta.roomToMove || 0) - 6;
      fx.notes.push("stale");
    }
    // leaning Eagle when almost nobody else does makes you the odd one out with the Panda
    if((card.style === "eagle") && westOthers <= 1){
      var eg = ECON_GAUGE[arch]; if(arch === "adapter") eg = "lockin";
      delta[eg] = (delta[eg] || 0) + (arch === "adapter" ? +4 : -4); fx.peerNote = "exposed";
    }
    if(card.divert && Math.random() < odds){
      var hitKey = WEST_GAUGE[arch] || "roomToMove";
      delta[hitKey] = (delta[hitKey] || 0) - 14;
      fx.caught = true;
    }
    for(var k in delta) if(g[k] != null) g[k] += delta[k];
    lgClampAll(g);
    fx.delta = delta;

    plays.push({ kind: who, key: key, label: card.label, style: card.style, divert: !!card.divert, caught: fx.caught, you: true });
    L3.plays = plays;
    L3.lastPlays = plays;
    L3.history.push({ round: L3.round, key: key, label: card.label, style: card.style, news: L3.news, caught: fx.caught });
    L3.lastStyle = card.style;
    L3.caughtLast = fx.caught;
    L3.lastEffects = fx;
    if(L3.round >= ROUNDS){
      L3.ending = classifyEnding(who, g);
      L3.match = matchStrategy(L3.history);
      state.phase = "reveal";
    } else {
      state.phase = "result";
    }
    return state;
  }

  function nextRound(state){
    state.level3.round += 1;
    return startRound(state);
  }

  // Which real country did you play like? Cosine similarity of your style mix.
  function matchStrategy(history){
    var mix = { eagle: 0, panda: 0, hedge: 0, own: 0, verify: 0 };
    history.forEach(function(h){ mix[h.style] += 1; });
    var keys = Object.keys(mix), n = history.length || 1;
    var mine = keys.map(function(k){ return mix[k] / n; });
    var scored = ROSTER_ORDER.map(function(c){
      var prof = keys.map(function(k){ return PROFILES[c][k] || 0; });
      var dot = 0, a = 0, b = 0;
      for(var i = 0; i < keys.length; i++){ dot += mine[i] * prof[i]; a += mine[i] * mine[i]; b += prof[i] * prof[i]; }
      return { country: c, score: (a && b) ? dot / Math.sqrt(a * b) : 0 };
    }).sort(function(x, y){ return y.score - x.score; });
    return { mix: mix, best: scored[0], runnerUp: scored[1], all: scored };
  }

  function startLongGame(state){
    var L3 = state.level3;
    L3.round = 1; L3.history = []; L3.lastStyle = null; L3.caughtLast = false; L3.lastPlays = null; L3.plays = null; L3.newsLog = [];
    L3.lastEffects = null; L3.ending = null; L3.match = null;
    return startRound(state);
  }

  var ENDING_META = {
    indispensable:      { kind: "win",     title: "Indispensable" },
    squeezed:           { kind: "survive", title: "Squeezed but standing" },
    captured:           { kind: "loss",    title: "Captured" },
    cutOff:             { kind: "loss",    title: "Cut off" },
    trustedNeutral:     { kind: "win",     title: "Trusted Neutral" },
    tolerated:          { kind: "survive", title: "Tolerated" },
    slammedShut:        { kind: "loss",    title: "Slammed Shut" },
    hollowedOut:        { kind: "loss",    title: "Hollowed Out" },
    sovereignAdapter:   { kind: "win",     title: "Sovereign Adapter" },
    growingButTethered: { kind: "survive", title: "Growing but Tethered" },
    vassal:             { kind: "loss",    title: "Vassal" },
    passedOver:         { kind: "loss",    title: "Passed Over" }
  };

  // Card menus per country (display order + label + one-line blurb).
  var ACTION_MENU = {
    chokepoint: [
      { key: "fullEnforcement",     label: "Full Enforcement",     blurb: "Block the frontier exports. Side with the Eagle, loudly." },
      { key: "calibratedCarveouts", label: "Calibrated Carve-outs", blurb: "Sell the old tools, lock up the newest." },
      { key: "diversifyCustomers",  label: "Diversify Customers",  blurb: "Pay now to need the Panda less tomorrow." },
      { key: "friendShore",         label: "Friend-shore Capacity", blurb: "Build fabs abroad under the Eagle's wing." }
    ],
    cloud: [
      { key: "strictKyc",           label: "Check IDs, Side with Eagle", blurb: "Divest Panda tech, sign the deal, unlock the good chips." },
      { key: "techNeutralOpenDoor", label: "Tech-Neutral Open Door",      blurb: "Take all comers. Maximize the inflow." },
      { key: "sovereignCompliance", label: "Sovereign Compliance Regime", blurb: "Become the credible referee both sides trust." },
      { key: "verticalize",         label: "Build Your Own",               blurb: "Stop being a hallway. Build rooms of your own." }
    ],
    adapter: [
      { key: "friendShoreHard",     label: "Friend-shore Hard",      blurb: "Take the windfall from one bloc, fast." },
      { key: "modularStandards",    label: "Modular, Open Standards", blurb: "Buy parts that fit anyone's plugs." },
      { key: "multiAlignment",      label: "Multi-Alignment",        blurb: "Let everyone court you, commit to no one." },
      { key: "digitalSovereignty",  label: "National Digital Sovereignty", blurb: "Own the data centres, cloud, and talent." }
    ]
  };

  // ---------------------------------------------------------------------------
  // NARRATIVE COPY  (all editable here, never in the components)
  // ---------------------------------------------------------------------------

  var NARRATIVE = {
    level1: {
      signals: {
        costly: {
          label: "Costly Move",
          sub: "Export controls with teeth. Expensive, hard to fake.",
          reaction: "You gave up real sales to prove you mean it. The Panda believes you. So the Panda stops importing and starts building.",
          resolved: "Your signal told the truth and the Panda could tell. (a Separating equilibrium)"
        },
        cheap: {
          label: "Cheap Promise",
          sub: "A voluntary commitment. Easy to say, easy to break.",
          reaction: "A press release? The Panda read it, smiled, and rerouted through a cloud provider three borders away.",
          resolved: "A bluffer would say the same thing, so the Panda learned nothing. (Pooling)"
        },
        slow: {
          label: "Slow Burn",
          sub: "Gradual tightening. Ambiguous, partially revealing.",
          reaction: "You tightened the screw slowly. Nobody panicked. Nobody folded. Everyone is now waiting.",
          resolved: "The signal moved belief, but not enough to settle it. (a Semi-separating equilibrium)"
        },
        verify: {
          label: "Verify & Track",
          sub: "Check where chips sit and who rents them remotely. Costs every month.",
          reaction: "You started checking where chips go and who rents them over the cloud. The Panda can't call it a bluff: you pay for it every month. So it hunts for the rooms your inspectors can't see.",
          resolved: "You pay for checking every month, and bluffers quit paying. So each renewal makes you more believable. (Installment costs: send it again and watch)"
        }
      },
      repeatCheapQuip: "Another empty promise. The Panda has stopped reading.",
      mathIntro: "The Panda believed you to the degree the posterior cleared the threshold."
    },

    level2: {
      nudge: "Sure? Peek at one more first. Same storm, different roof.",
      // dossier[country][outcome]
      dossier: {
        chokepoint: {
          separating: "The Eagle was believed, which means the Eagle now expects you to actually pull the trigger. Block the sale and you torch your biggest customer. Don't, and you are the leak in a regime everyone trusts. And the Panda is building its own machines anyway. You are squeezed from both ends of one vice.",
          pooling: "No real enforcement came. The market stays open, the money keeps flowing, everyone relaxes. Enjoy it. You are now quietly complicit in a regime full of holes, and regimes full of holes get patched. Violently. Someday.",
          semi: "The Eagle keeps tightening a quarter-turn at a time. Half-enforcement, mixed messages. You spend every morning recalculating how much to comply and how much to sell. It is a tightrope, and the wind keeps changing."
        },
        cloud: {
          separating: "The chips are locked in vaults now, so the Panda's labs do the obvious thing and rent yours. Capital floods your data centres overnight. You are suddenly the most important loophole on Earth, which is exactly why the Eagle just pointed its spotlight at you.",
          pooling: "Nobody is checking IDs at the door. The Panda's compute demand routes straight through you, and the profit is effortless. You are the path of least resistance in a leaky world. The spotlight is not on you. The word 'yet' is doing a lot of work in that sentence.",
          semi: "Some clients get flagged. Others sail through. The rule is 'we will know it when we see it,' so you guess where the line is on every deal. Profitable, nerve-wracking, one bad guess from a headline."
        },
        adapter: {
          separating: "The giants are decoupling and the supply chain has to land somewhere. It is landing on you. Factories, capital, contracts, all rerouting your way. The catch is in the fine print: whose standards, whose stack, whose leash?",
          pooling: "No clean break between the giants means no clean windfall for you. Some investment trickles in, but nothing decisively reroutes. You stand in fog: a little opportunity, no clear winner, lock-in creeping in where you cannot quite see it.",
          semi: "Ambiguity is your native language. While the giants hedge, you hedge better: modular infrastructure, partners on every side, no single dependency. The standards war is unsettled, which is fine. Unsettled means you still get a vote."
        }
      }
    },

    level3: {
      chokepoint: {
        goal: "Stay indispensable. Keep enough leverage that both sides still have to court you.",
        actions: {
          fullEnforcement: "You picked a side, and it is the loud one. The Eagle applauds. Your stock dives, and the Panda's domestic-fab timeline just jumped a year forward, with you as the reason.",
          calibratedCarveouts: "Threading the needle. Revenue keeps flowing on legacy machines while the crown jewels stay locked. Nobody is thrilled. Everybody can live with it. That is the job.",
          diversifyCustomers: "You are paying today to need the Panda less tomorrow. Painful quarter. Stronger spine.",
          friendShore: "You exported the crown jewels to safer soil. The Eagle loves it. Your home turf just got a little less indispensable, and indispensable was your whole shield."
        },
        whiplash: "The Eagle reverses course and demands real enforcement, now. The comfortable middle you were sitting in just vanished.",
        endings: {
          indispensable: "You held the gap. Still the irreplaceable supplier both capitals have to negotiate with. That is as close to winning the vice as it gets.",
          squeezed: "You kept the lights on, but you spent your leverage. You are a vendor now, not a kingmaker.",
          captured: "You over-enforced, lost the market, and accelerated your own obsolescence. The Panda routes around you. Nobody needs to court a choke-point that no longer chokes.",
          cutOff: "You leaned too far from the Eagle and got frozen out of the Eagle's tech ecosystem and the alliance umbrella. Independence is lonely."
        },
        debrief: "Your move looks like the real Netherlands and Taiwan, threading an impossible gap. ASML still services older machines in China while the Eagle fences off EUV. TSMC is pouring concrete in Arizona to make itself un-blackmailable, knowing every fab abroad thins the 'silicon shield' at home. You just felt why they hesitate: the choke-point only protects you while you are still the choke-point."
      },
      cloud: {
        goal: "Become the trusted neutral. Keep the Eagle's trust AND enough business to stay the hub.",
        actions: {
          strictKyc: "You knelt toward the Eagle and the vault of frontier chips swung open. A few big Panda clients quietly left. You traded volume for the good chips. Bet that is the right trade.",
          techNeutralOpenDoor: "You loosened the rules and Panda-lab money floods in. The numbers are gorgeous. The Eagle is giving you a long, cold stare and reaching for a list.",
          sovereignCompliance: "Instead of picking a master, you became the referee. Expensive and slow to stand up, but now both sides trust you to police the door yourself. That is worth more than either market.",
          verticalize: "You stopped being a hallway other people walk through and started building rooms of your own. Long game. Real game."
        },
        whiplash: "The Eagle tightens cloud-export rules overnight. Every client you waved through is suddenly a question you have to answer.",
        endings: {
          trustedNeutral: "High trust, healthy profit. You policed yourself credibly and got to keep the party. Both sides still want to deal with you.",
          tolerated: "You kept one partner fully and the other grudgingly. The hub survives, a little smaller, a little nervous.",
          slammedShut: "The loophole got sanctioned. Your chip and dollar access was cut, and the capital that funded everything evaporated overnight.",
          hollowedOut: "You over-complied with nothing credible to offer, and the capital fled to a friendlier jurisdiction. A hub with no tenants."
        },
        debrief: "Your move looks like Singapore and the UAE making opposite bets on the same problem. Singapore got named as a reroute for advanced chips and answered with tighter licensing and a 'we will credibly police this ourselves' posture. The UAE's G42 went the other way and all-in on the Eagle, divesting Panda hardware to unlock Eagle chips and a Microsoft partnership. Both are racing to be the trusted neutral before someone else is. The loophole that does not self-regulate is the loophole that gets closed."
      },
      adapter: {
        goal: "Maximize strategic autonomy. Swallow the windfall without swallowing someone else's leash.",
        actions: {
          friendShoreHard: "The factories and capital land tomorrow, not next decade. Feels incredible. Read the fine print: their chips, their cloud, their standards. You are growing inside someone else's box.",
          modularStandards: "Slower and pricier to build, but every component you bought can be swapped. You spent money to keep your future negotiable.",
          multiAlignment: "You let everyone court you and committed to no one. Each capital sweetens its offer to keep you in play. Push it too far and they all start to wonder if you are worth the trouble.",
          digitalSovereignty: "You spent now to own the stack later. The cheap path was renting someone else's. You bought the house."
        },
        whiplash: "The Eagle reweights its friend-shoring incentives. The deal you assumed was permanent now has conditions.",
        endings: {
          sovereignAdapter: "High investment, low lock-in. You took the money and kept the freedom to switch stacks, switch partners, set your own terms. The dream outcome.",
          growingButTethered: "Booming economy, narrowing options. A prosperous client state that someone else can throttle.",
          vassal: "You grabbed the windfall from one bloc and took the leash with it. Your standards, cloud, and chips are now theirs to revoke.",
          passedOver: "You hedged so hard that nobody trusted you, and the windfall flowed to a neighbor who committed."
        },
        debrief: "Your move looks like bamboo-style hedging in real time. It absorbed the supply chain fleeing the Eagle and Panda split, courted Nvidia and Eagle investment, and signed partnerships with every great power without marrying any of them. The whole strategy is to stay the adapter, never the dependency: take the windfall, keep the optionality. You just walked the tightrope they walk every quarter."
      }
    },

    // The final debrief reads the LEVEL 1 signal through the four costly-signaling
    // mechanisms (Sunk, Installment, Reducible, Tied-Hands). `text` is the full
    // analysis (typed out on the Vietnam scene); `kicker` is the one-line variant
    // for the governance-ending strip.
    vietnam: {
      mechanism: {
        costly: {
          title: "Installment + Tied-Hands",
          kicker: "The Eagle gave up real sales year after year and staked its word on it, so the signal could not be faked and decoupling turned concrete. The middle powers inherited a real supply-chain windfall under rigid, immediate lock-in risk.",
          text: "The Eagle kept paying in lost sales (Installment Costs) and put its reputation on the line (Tied-Hands). Because a bluffer would not keep paying, the signal was hard to fake, and it pushed the Panda to build its own chips faster. The middle powers inherited a real supply-chain windfall, with real lock-in risk."
        },
        slow: {
          title: "Installment Costs (paid in stages)",
          kicker: "The Eagle paid in small installments it could stop at any time, keeping the world fluid. The hedgers' native habitat: lock-in delayed, multi-alignment open, autonomy preserved while the giants hedged.",
          text: "The Eagle chose a gradual enforcement strategy, paying costs over time (Installment Costs) in steps small enough that it could stop at any point. This kept the global state fluid and ambiguous. For a hedging middle power, this modular environment is your native habitat: it delayed immediate lock-in, allowing you to deploy multi-alignment diplomacy and preserve your strategic autonomy while the giants hedged their bets."
        },
        cheap: {
          title: "A Weak Tied-Hand (no real cost)",
          kicker: "A cheap promise carried no sunk or audience costs, so the Panda simply bypassed it. The middle powers stand in a foggy, leaky equilibrium with structural whiplash always one reversal away.",
          text: "A cheap public promise carries zero upfront sunk costs and no real audience costs to bind hands. Because the signal was effortless to copy, the Panda easily bypassed it through regional cloud loops. The middle powers are left standing in a foggy, leaky equilibrium: investment is diffuse, rules are unpatched, and the threat of a violent structural whiplash from the Eagle continuously hangs over your digital infrastructure."
        },
        verify: {
          title: "Installment Costs (monitoring)",
          kicker: "The Eagle paid every month to check where chips go and who rents them, so a bluffer would have quit. The Panda hunted for blind spots, and the middle powers learned that being checkable is what the Eagle rewards.",
          text: "Verify & Track is a running cost: inspectors, licence checks on remote renters, chip-location checks. A low-resolve sender hates paying it month after month, so each renewal is more believable. It also changes what middle powers are asked for: not just picking a side, but letting their behaviour be checked."
        }
      },
      // Only shown when the player actually ran Level 3 as an adapter.
      verdict: {
        sovereignAdapter:   { kind: "win",     title: "Sovereign Adapter",     text: "You took the windfall and kept the keys. High investment, low lock-in: the rarest outcome on the board. You stayed the adapter and never became the dependency." },
        growingButTethered: { kind: "survive", title: "Growing but Tethered",  text: "The economy boomed, but your options narrowed. Prosperity you do not fully control is prosperity someone else can throttle." },
        vassal:             { kind: "loss",    title: "Vassal",                text: "You grabbed the windfall and took the leash with it. The standards, cloud, and chips you now run on belong to someone who can revoke them." },
        passedOver:         { kind: "loss",    title: "Passed Over",           text: "You hedged until nobody trusted you to commit, and the windfall flowed to a neighbor who did. Autonomy without investment is just isolation." }
      }
    }
  };

  // Theory-facing framing for the synthesis slide: how each Level 1 signal maps
  // onto Quek's cost types and why that produces separation / pooling.
  var MECHANISM_THEORY = {
    verify: {
      title: "Installment Costs (monitoring)",
      theory: "Verify & Track pays a running cost: inspectors, licence checks on remote cloud renters, chip-location checks. A bluffer can start it but hates paying it month after month, so each renewal makes the signal more believable. It also shrinks the receiver's blind spots, which is why recent compute rules lean more on checking where chips go, not only on bans."
    },
    costly: {
      title: "Installment + Tied-Hands",
      theory: "A Costly Move gives up real sales every year it stays in place (Installment Costs) and stakes reputation on follow-through (Tied-Hands). A bluffer would not keep paying, so only a genuinely resolved sender would pay it. That is why it separates the types: the Panda can read resolve straight off the price tag."
    },
    slow: {
      title: "Installment Costs (paid in stages)",
      theory: "A Slow Burn pays its cost in stages (Installment Costs). Each stage is small, so a bluffer can afford to copy the first few. Only a resolved sender keeps paying, so belief builds slowly, round by round, while options stay open.",
    },
    cheap: {
      title: "A Weak Tied-Hand",
      theory: "A Cheap Promise pays almost nothing up front and binds no real audience. Resolved and bluffing senders can both send it at the same low price, so it cannot tell them apart. The types pool, and the Panda learns little."
    }
  };

  // The full set, for the static fallback when the slide is reached unplayed.
  var MECHANISMS = [
    // laid out as Quek's 2x2 (rows: ex ante, ex post; columns: contingent, non contingent)
    { name: "Reducible Costs",   def: "Ex ante, contingent. Paid up front, but paid back if the sender follows through. A bluffer never collects, so it convinces whenever the amount locked is more than a bluffer could win." },
    { name: "Sunk Costs",        def: "Ex ante, non contingent. Paid up front and never recovered, whatever happens next. Only a sender who can absorb the loss pays it." },
    { name: "Tied-Hands Costs",  def: "Ex post, contingent. Paid only if the sender backs down: reputation and audience costs that make reneging expensive." },
    { name: "Installment Costs", def: "Ex post, non contingent. Paid over time as the signal continues. Resolve shows in sustained follow through, not one upfront act." }
  ];

  // ---------------------------------------------------------------------------
  // THE STATE TREE
  // ---------------------------------------------------------------------------

  function freshState(){
    return {
      level: 1,
      phase: "idle",
      level1: {
        prior: 0.5,
        threshold: adaptationThreshold(),
        signal: null,
        posterior: null,
        history: [],         // accumulated signals across replays (the credibility stock)
        outcome: null,
        spillover: 0,
        meters: null         // { belief, response, responseLabel, spillover, crossedThreshold }
      },
      level2: { inspected: [], selected: null },
      level3: {
        country: null,
        gauges: null,
        movesRemaining: 2,
        actionsTaken: [],
        whiplashHit: null,
        ending: null
      }
    };
  }

  // history is the ONLY thing that should survive a full reset across rounds.
  function resetGameState(keepMemory){
    var prevHistory = (keepMemory && window.signalingGameState)
      ? window.signalingGameState.level1.history.slice() : [];
    window.signalingGameState = freshState();
    window.signalingGameState.level1.history = prevHistory;
    return window.signalingGameState;
  }

  // ---------------------------------------------------------------------------
  // TRANSITIONS
  // ---------------------------------------------------------------------------

  function sendSignal(state, signal){
    var L1 = state.level1;
    L1.history.push(signal);                                   // accumulate the stock
    var b = updateBelief(L1.prior, signal, L1.history);
    L1.signal = signal;
    L1.posterior = b.posterior;
    L1.outcome = classifyEquilibrium(b.posterior, L1.threshold, b.h, b.l);
    L1.spillover = computeSpillover(L1.outcome, L1.history);
    L1.meters = {
      belief: b.posterior,
      response: CHINA_REACTION[signal].intensity,
      responseLabel: CHINA_REACTION[signal].label,
      spillover: L1.spillover / 100,
      crossedThreshold: b.posterior > L1.threshold
    };
    L1.lik = b; // exposed for the math panel

    // Bridge to the legacy ending/vietnam debrief, which reads window.signalingLastState
    // ({signal: E/T/K, chinaResponse: A/W}). Map our signals onto its vocabulary so the
    // "In your run..." strip reflects the real play instead of the generic fallback.
    var SIGNAL_MAP   = { costly: "E", slow: "K", cheap: "T", verify: "K" };
    var RESPONSE_MAP = { costly: "A", slow: "W", cheap: "X", verify: "W" }; // X -> "responded"
    window.signalingLastState = {
      signal: SIGNAL_MAP[signal],
      chinaResponse: RESPONSE_MAP[signal],
      outcomeType: L1.outcome
    };
    return state;
  }

  // "Try another signal": replay WITHOUT wiping memory.
  function replaySignal(state){
    state.level1.signal = null;
    state.level1.posterior = null;
    state.level1.meters = null;
    state.phase = "idle";
    return state;
  }

  function inspectCountry(state, country){
    if(state.level2.inspected.indexOf(country) < 0) state.level2.inspected.push(country);
    state.phase = "inspecting";
    return state;
  }

  function commitCountry(state, country){
    state.level2.selected = country;
    var L3 = state.level3;
    L3.country = country;
    L3.gauges = startingGauges(country, state.level1.outcome, state.level1.spillover);
    L3.movesRemaining = 2;
    L3.actionsTaken = [];
    L3.whiplashHit = null;
    L3.ending = null;
    L3.peers = null;
    L3.lastEffects = null;
    L3.arch = archOf(country);
    L3.round = 0; L3.news = null; L3.history = []; L3.match = null; L3.newsLog = [];
    state.level = 3;
    state.phase = "strategy";
    // expose for any legacy cross-slide readers
    window.signalingRole = country;
    return state;
  }

  function applyAction(state, actionKey){
    var L3 = state.level3;
    if(L3.movesRemaining <= 0 || L3.actionsTaken.indexOf(actionKey) >= 0) return state;
    var card = cardFor(L3.country, actionKey) || {};
    var src = card.signature ? ROSTER[L3.country].signature.delta : ACTION_DELTAS[archOf(L3.country)][actionKey];
    var delta = {};
    for(var d in src) delta[d] = src[d];
    var effects = { card: card, peerNote: null, caught: false };

    // the neighbours: once they have moved (after your first card), a hedge
    // gets lonely when most of them lined up with the Eagle, and safer in a crowd
    if(card.hedge && L3.peers){
      var aligned = L3.peers.filter(function(p){ return p.aligned; }).length;
      if(aligned >= 3){ delta.roomToMove = (delta.roomToMove || 0) - 8; effects.peerNote = "lonely"; }
      else            { delta.roomToMove = (delta.roomToMove || 0) + 4; effects.peerNote = "crowd"; }
    }
    // diversion draw: an open door may get traced
    if(card.divert && Math.random() < (DIVERT_ODDS[state.level1.outcome] || 0.45)){
      var hitKey = archOf(L3.country) === "cloud" ? "trust" : "roomToMove";
      delta[hitKey] = (delta[hitKey] || 0) - 15;
      effects.caught = true;
    }
    for(var k in delta) L3.gauges[k] = clamp(L3.gauges[k] + delta[k], 0, 100);
    L3.lastEffects = effects;
    L3.actionsTaken.push(actionKey);
    if(!L3.peers) L3.peers = peerMoves(L3.country, state.level1.outcome);
    L3.movesRemaining -= 1;
    if(L3.movesRemaining === 0){
      L3.ending = classifyEnding(L3.country, L3.gauges);
      state.phase = "resolution";
    }
    return state;
  }

  function replayAsAnotherPower(state){
    state.level = 2;
    state.phase = "mapOverview";
    state.level2.selected = null;
    state.level3 = freshState().level3;
    return state;
  }

  function rewriteTheWorld(state){
    // keep level1.history (memory) and re-enter Level 1
    var L1 = state.level1;
    L1.signal = null; L1.posterior = null; L1.meters = null;
    state.level = 1; state.phase = "idle";
    state.level2 = { inspected: [], selected: null };
    state.level3 = freshState().level3;
    return state;
  }

  // ---------------------------------------------------------------------------
  // SHARED DOM HELPERS  (so the three components stay thin)
  // ---------------------------------------------------------------------------

  function el(tag, className, text){
    var node = document.createElement(tag);
    if(className) node.className = className;
    if(text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  function btn(className, text, onClick){
    var node = el("button", className, text);
    node.type = "button";
    node.addEventListener("click", onClick);
    return node;
  }

  // A labelled bar. Returns { row, fill }. `good` colors the fill green/amber/red.
  function barRow(label, valuePct, good){
    var row = el("div", "sg-bar");
    row.appendChild(el("span", "sg-bar-label", label));
    var track = el("div", "sg-bar-track");
    var fill = el("div", "sg-bar-fill");
    track.appendChild(fill);
    row.appendChild(track);
    var val = el("span", "sg-bar-val", Math.round(valuePct) + "%");
    row.appendChild(val);
    row._fill = fill; row._val = val; row._good = good;
    return row;
  }

  // Animate a barRow to a new value. `markPct` optionally draws a goal/threshold line.
  function setBar(row, valuePct, good){
    var fill = row._fill;
    fill.style.transition = "width 800ms cubic-bezier(.2,.8,.2,1), background-color 400ms ease";
    // a short timeout (not requestAnimationFrame, which never fires in hidden or
    // headless tabs) so the transition still runs from the old width
    setTimeout(function(){
      fill.style.width = clamp(valuePct, 0, 100) + "%";
      var tone = good
        ? (valuePct >= 55 ? "good" : valuePct >= 40 ? "warn" : "bad")
        : (valuePct <= 40 ? "good" : valuePct <= 60 ? "warn" : "bad"); // risk gauge inverts
      fill.className = "sg-bar-fill " + tone;
    }, 20);
    if(row._val) row._val.textContent = Math.round(valuePct) + "%";
  }

  // ---------------------------------------------------------------------------
  // ONE-TIME STYLE INJECTION  (minimal, "digital garden" typography)
  // ---------------------------------------------------------------------------

  function injectStyles(){
    if(document.getElementById("sg-styles")) return;
    // Match the deck: FuturaHandwritten, teal #315f7c titles, rust #7a3f18
    // eyebrows, cream fills, hand-drawn 2px/#333 cards with an offset shadow.
    var css =
      ".sg-root{font-family:'FuturaHandwritten';color:#333;line-height:1.5;" +
        "max-width:760px;margin:0 auto;padding:34px 28px;box-sizing:border-box;position:relative}" +
      ".sg-root h2{font-size:30px;line-height:1.05;color:#315f7c;margin:0 0 6px}" +
      ".sg-root .sg-eyebrow{font-size:15px;letter-spacing:.05em;text-transform:uppercase;color:#7a3f18;margin:0 0 16px}" +
      ".sg-narrator{min-height:3.4em;font-size:19px;color:#3f3f3f;margin:16px 0;white-space:pre-wrap}" +
      ".sg-cards{display:flex;gap:14px;flex-wrap:wrap;margin:16px 0}" +
      ".sg-card{flex:1 1 180px;min-width:160px;border:2px solid #333;border-radius:9px;padding:13px 16px;" +
        "background:#fff;color:#222;cursor:pointer;text-align:left;box-shadow:0 3px 0 rgba(0,0,0,.12);" +
        "transition:transform .08s ease-out,box-shadow .08s ease-out,background .15s ease-out}" +
      ".sg-card:hover{transform:translateY(-1px);box-shadow:0 4px 0 rgba(0,0,0,.16)}" +
      ".sg-card.is-selected{background:#fff2c4;border-color:#315f7c}" +
      ".sg-card.is-spent{opacity:.4;pointer-events:none;box-shadow:none}" +
      ".sg-card .t{font-size:19px;line-height:1.05;color:#315f7c;margin:0 0 4px}" +
      ".sg-card .s{font-size:14px;line-height:1.2;color:#555;margin:0}" +
      ".sg-bar{display:flex;align-items:center;gap:11px;margin:10px 0}" +
      ".sg-bar-label{flex:0 0 138px;font-size:14px;color:#555}" +
      ".sg-bar-track{flex:1;height:11px;border-radius:7px;background:#ece4cd;position:relative;overflow:hidden;border:1px solid #d8bf92}" +
      ".sg-bar-fill{height:100%;width:0;border-radius:6px;background:#b08a52;transition:width .8s}" +
      ".sg-bar-fill.good{background:#5d8a4c}.sg-bar-fill.warn{background:#d98a3c}.sg-bar-fill.bad{background:#dd4040}" +
      ".sg-bar-val{flex:0 0 40px;text-align:right;font-size:14px;color:#8a6d1f}" +
      ".sg-bar-track.has-line:after{content:'';position:absolute;top:-2px;bottom:-2px;width:2px;background:#7a3f18;left:var(--mark,50%)}" +
      ".sg-actions{display:flex;gap:12px;flex-wrap:wrap;margin-top:24px}" +
      ".sg-btn{font-family:inherit;border:2px solid #333;background:#315f7c;color:#fff;border-radius:9px;padding:9px 22px;" +
        "font-size:17px;cursor:pointer;box-shadow:0 3px 0 rgba(0,0,0,.18);transition:transform .08s ease-out,box-shadow .08s ease-out}" +
      ".sg-btn:hover{transform:translateY(-1px);box-shadow:0 4px 0 rgba(0,0,0,.2)}" +
      ".sg-btn:active{transform:translateY(2px);box-shadow:0 1px 0 rgba(0,0,0,.18)}" +
      ".sg-btn.ghost{background:#fffdf6;color:#315f7c}" +
      ".sg-btn:disabled{opacity:.35;cursor:default;box-shadow:none;transform:none}" +
      ".sg-link{font-family:inherit;background:none;border:none;color:#315f7c;cursor:pointer;font-size:15px;padding:6px 0;text-decoration:underline}" +
      ".sg-moves{font-size:14px;color:#7a3f18;margin:10px 0 0}" +
      ".sg-math{border:2px solid #d8bf92;border-radius:9px;padding:15px 18px;margin-top:14px;background:#fffdf6;font-size:15px;color:#3f3f3f}" +
      ".sg-math code{font-size:15px;color:#315f7c}" +
      ".sg-nodes{display:flex;gap:14px;margin:22px 0}" +
      ".sg-node{flex:1;opacity:0;transform:translateY(8px);transition:opacity .5s ease,transform .5s ease;" +
        "border:2px solid #333;border-radius:9px;padding:15px;cursor:pointer;background:#fff;box-shadow:0 3px 0 rgba(0,0,0,.12)}" +
      ".sg-node.lit{opacity:1;transform:none}" +
      ".sg-node.is-open{background:#fff2c4;border-color:#315f7c}" +
      ".sg-node .t{font-size:19px;color:#315f7c;margin:0}" +
      ".sg-node .role{font-size:14px;color:#777;margin:6px 0 0}" +
      ".sg-tag{display:inline-block;font-size:12px;letter-spacing:.04em;text-transform:uppercase;color:#97591f;" +
        "background:#fbf0df;border:1px solid #c98a3c;border-radius:6px;padding:2px 8px;margin-top:8px}" +
      ".sg-verdict{font-size:15px;letter-spacing:.06em;text-transform:uppercase;font-weight:bold;margin:0 0 6px}" +
      ".sg-verdict.win{color:#2f6d3a}.sg-verdict.survive{color:#97591f}.sg-verdict.loss{color:#dd4040}" +
      ".sg-nudge{color:#dd4040;font-size:15px;margin:8px 0}" +
      // Level 2 dossier as a modal overlay layered over the cards (never overflows the stage)
      ".sg-overlay{position:absolute;inset:0;background:#fffdf6;border:2px solid #333;border-radius:9px;" +
        "box-shadow:0 6px 0 rgba(0,0,0,.14);padding:22px 26px;overflow:auto;z-index:6}" +
      ".sg-overlay h2{font-size:24px;color:#315f7c;margin:6px 0 2px}" +
      ".sg-overlay-role{color:#7a3f18;font-size:15px;margin:0 0 16px}" +
      ".sg-overlay-close{position:absolute;top:14px;right:16px;font-family:inherit;background:#fff;" +
        "border:2px solid #333;border-radius:9px;color:#7a3f18;font-size:14px;padding:5px 12px;cursor:pointer;" +
        "box-shadow:0 2px 0 rgba(0,0,0,.14)}" +
      ".sg-overlay-close:hover{background:#fff2c4}" +
      ".sg-overlay .sg-actions{margin-top:18px}" +
      // Level 3 resolution: one cohesive cream/gold debrief card
      ".sg-endcard{margin-top:20px;padding:20px 24px;border:2px solid #d8bf92;border-radius:9px;" +
        "background:#fffdf6;box-shadow:0 3px 0 rgba(0,0,0,.08)}" +
      ".sg-endcard-verdict{font-size:15px;letter-spacing:.08em;text-transform:uppercase;font-weight:bold;margin:0 0 8px}" +
      ".sg-endcard-verdict.win{color:#2f6d3a}.sg-endcard-verdict.survive{color:#97591f}.sg-endcard-verdict.loss{color:#dd4040}" +
      ".sg-endcard-sub{font-size:17px;line-height:1.5;color:#3f3f3f;margin:0 0 16px;min-height:1.4em}" +
      ".sg-endcard-head{font-size:13px;letter-spacing:.08em;text-transform:uppercase;color:#7a3f18;margin:0 0 6px}" +
      ".sg-endcard-body{font-size:15px;line-height:1.55;color:#3f3f3f;margin:0;min-height:4.5em}" +
      ".signaling-level3 .sg-actions{justify-content:center;margin-top:20px}" +
      // mechanism debrief injected into the legacy Vietnam scene 3 (inherits FuturaHandwritten)
      ".vc-mechanism{margin:18px 0;padding:15px 18px;border:2px solid #d8bf92;border-radius:9px;background:#fffdf6}" +
      ".vc-verdict{font-size:15px;letter-spacing:.05em;text-transform:uppercase;font-weight:bold;margin:0 0 6px}" +
      ".vc-verdict.vc-verdict-win{color:#2f6d3a}.vc-verdict.vc-verdict-survive{color:#97591f}.vc-verdict.vc-verdict-loss{color:#dd4040}" +
      ".vc-verdict-text{font-size:16px;color:#3f3f3f;margin:0 0 14px;min-height:1.4em}" +
      ".vc-mechanism-title{font-size:17px;color:#315f7c;margin:0 0 4px}" +
      ".vc-mechanism-text{font-size:15px;line-height:1.5;color:#3f3f3f;margin:0;min-height:4.5em;white-space:pre-wrap}" +
      // synthesis / theory-breakdown block (lives inside a FuturaHandwritten TextBox)
      ".mech-breakdown{max-width:640px;margin:16px auto 0;text-align:left}" +
      ".mech-bd-title{font-size:15px;letter-spacing:.05em;text-transform:uppercase;color:#7a3f18;margin:0 0 4px}" +
      ".mech-bd-sub{font-size:15px;color:#555;margin:0 0 12px}" +
      ".mech-bd-active{border:2px solid #d8bf92;border-left:4px solid #315f7c;border-radius:9px;padding:14px 18px;background:#fffdf6}" +
      ".mech-bd-name{font-size:18px;color:#315f7c;margin:0 0 4px}" +
      ".mech-bd-text{font-size:15px;line-height:1.5;color:#3f3f3f;margin:0}" +
      ".mech-bd-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}" +
      ".mech-bd-item{border:2px solid #d8bf92;border-radius:9px;padding:12px 15px;background:#fffdf6}" +
      ".mech-bd-grid .mech-bd-name{font-size:16px;margin:0 0 3px}" +
      ".mech-bd-grid .mech-bd-text{font-size:14px;line-height:1.45}" +
      // dedicated theory-breakdown slide: full canvas, generous whitespace
      ".theory-page{padding:38px 24px 0;color:#333}" +
      ".theory-page .mech-breakdown{max-width:680px;margin-top:24px}" +
      ".theory-page .mech-bd-sub{font-size:16px;margin-bottom:18px}" +
      ".theory-page .mech-bd-active{padding:20px 24px}" +
      ".theory-page .mech-bd-active .mech-bd-text{font-size:16px;line-height:1.6}" +
      ".theory-page .mech-bd-grid{gap:14px}" +
      ".theory-page .mech-bd-item{padding:14px 16px}";
    var style = el("style");
    style.id = "sg-styles";
    style.textContent = css;
    document.head.appendChild(style);
  }

  // ---------------------------------------------------------------------------
  // FINAL-DEBRIEF READER  (consumed by the legacy Vietnam / ending slides)
  // ---------------------------------------------------------------------------

  // Returns the mechanism analysis for the Level 1 signal, plus the Vietnam
  // verdict if Level 3 was actually played AS the adapter. Returns null when the
  // player has not signalled yet, so the legacy slides keep their generic copy.
  function vietnamDebrief(){
    var st = window.signalingGameState;
    if(!st || !st.level1 || !st.level1.signal) return null;
    var mech = NARRATIVE.vietnam.mechanism[st.level1.signal];
    if(!mech) return null;
    var verdict = null;
    if(st.level3 && st.level3.country === "camel" && st.level3.ending){
      verdict = NARRATIVE.vietnam.verdict[st.level3.ending] || null;
    }
    return { signal: st.level1.signal, outcome: st.level1.outcome, mechanism: mech, verdict: verdict };
  }

  // HTML for the synthesis slide's "Theoretical Mechanism Breakdown". If the
  // player has signalled, it spotlights the active signal's cost framework;
  // otherwise it falls back to a clean summary of all four mechanisms.
  function mechanismBreakdownHTML(){
    var st = window.signalingGameState;
    var played = st && st.level1 && st.level1.signal;
    if(played){
      var sig = st.level1.signal;
      var label = NARRATIVE.level1.signals[sig].label;
      var th = MECHANISM_THEORY[sig];
      var outMap = {
        separating: "the Eagle's types <b>separated</b>",
        pooling: "the Eagle's types <b>pooled</b>",
        semi: "a <b>semi-separating</b> result"
      };
      return "<div class='mech-breakdown'>" +
          "<p class='mech-bd-title'>Theoretical Mechanism Breakdown</p>" +
          "<p class='mech-bd-sub'>Your signal was a <b>" + label + "</b>, which produced " +
            (outMap[st.level1.outcome] || "an outcome") + ".</p>" +
          "<div class='mech-bd-active'>" +
            "<p class='mech-bd-name'>" + th.title + "</p>" +
            "<p class='mech-bd-text'>" + th.theory + "</p>" +
          "</div>" +
        "</div>";
    }
    var items = "";
    for(var i = 0; i < MECHANISMS.length; i++){
      items += "<div class='mech-bd-item'><p class='mech-bd-name'>" + MECHANISMS[i].name +
        "</p><p class='mech-bd-text'>" + MECHANISMS[i].def + "</p></div>";
    }
    return "<div class='mech-breakdown'>" +
        "<p class='mech-bd-title'>The Four Costly-Signaling Mechanisms</p>" +
        "<p class='mech-bd-sub'>You sorted these four bills in the story: pay now or later (ex ante or ex post), and does backing down change the bill (contingent or not). Play hard mode and your Eagle signal will light up the ones it used.</p>" +
        "<div class='mech-bd-grid'>" + items + "</div>" +
      "</div>";
  }

  // Character-by-character typing. Returns the interval id so the caller can
  // track it and clear it on teardown (the legacy components own their cleanup).
  function typeInto(node, text, speed){
    node.textContent = "";
    var i = 0; speed = speed || 16;
    var id = setInterval(function(){
      node.textContent = text.slice(0, ++i);
      if(i >= text.length) clearInterval(id);
    }, speed);
    return id;
  }

  // ---------------------------------------------------------------------------
  // EXPORT
  // ---------------------------------------------------------------------------

  resetGameState(false); // seeds window.signalingGameState

  window.SignalingState = {
    // tuning + copy
    LIKELIHOODS: LIKELIHOODS, GAUGE_BASELINES: GAUGE_BASELINES, ACTION_DELTAS: ACTION_DELTAS,
    ACTION_MENU: ACTION_MENU, COUNTRY_META: COUNTRY_META, COUNTRY_ORDER: COUNTRY_ORDER,
    ENDING_META: ENDING_META, NARRATIVE: NARRATIVE,
    ROSTER: ROSTER, ROSTER_ORDER: ROSTER_ORDER, archOf: archOf, menuFor: menuFor, cardFor: cardFor,
    peerMoves: peerMoves,
    ROUNDS: ROUNDS, STYLE_LABEL: STYLE_LABEL, VERIFY_CARDS: VERIFY_CARDS, PROFILES: PROFILES, EVIDENCE: EVIDENCE,
    GIANT_MOVES: GIANT_MOVES, longMenu: longMenu, startLongGame: startLongGame, playRound: playRound,
    nextRound: nextRound, matchStrategy: matchStrategy,
    SLIDE_IDS: { level1: "signaling_level1", level2: "signaling_level2", level3: "signaling_level3" },
    // math
    clamp: clamp, adaptationThreshold: adaptationThreshold, effectiveLikelihood: effectiveLikelihood,
    updateBelief: updateBelief, classifyEquilibrium: classifyEquilibrium, computeSpillover: computeSpillover,
    startingGauges: startingGauges, classifyEnding: classifyEnding, maybeWhiplash: maybeWhiplash,
    // transitions
    resetGameState: resetGameState, sendSignal: sendSignal, replaySignal: replaySignal,
    inspectCountry: inspectCountry, commitCountry: commitCountry, applyAction: applyAction,
    replayAsAnotherPower: replayAsAnotherPower, rewriteTheWorld: rewriteTheWorld,
    // dom helpers
    el: el, btn: btn, barRow: barRow, setBar: setBar, injectStyles: injectStyles,
    // final-debrief integration for the legacy slides
    vietnamDebrief: vietnamDebrief, typeInto: typeInto,
    mechanismBreakdownHTML: mechanismBreakdownHTML
  };

})();
