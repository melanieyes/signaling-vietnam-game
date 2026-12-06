/*
  Level1CoreSignal.js: the US -> China signaling heartbeat.

  One click, then a hands-off cascade of timed beats:
    idle -> signal_sent -> belief_updating -> china_reacts -> resolved
  Meters animate themselves (read-only). Narrator types out. The Bayes panel is
  optional and live-linked to the run the player just watched.

  Contract: constructor(config) + .add() + .remove(). Instantiated via
  new window["Level1CoreSignal"](config) by the slideshow controller, so it is
  assigned onto window explicitly (a bare `class` declaration would not attach).
*/
window.Level1CoreSignal = class Level1CoreSignal {

  constructor(config){
    config = config || {};
    var S = window.SignalingState;
    S.injectStyles();

    this.S = S;
    this.id = config.id || "signaling_level1";
    this._timers = [];      // every setTimeout / setInterval id, cleared on remove
    this.mathOpen = false;

    this.dom = document.createElement("div");
    this.dom.className = "object sg-root signaling-level1";
    if(config.x != null) this.dom.style.left = config.x + "px";
    if(config.y != null) this.dom.style.top = config.y + "px";

    this.buildSkeleton();
  }

  // ----- small lifecycle-tracked timer helpers -----
  after(ms, fn){ var id = setTimeout(fn, ms); this._timers.push(id); return id; }
  track(id){ this._timers.push(id); return id; }
  clearTimers(){
    for(var i = 0; i < this._timers.length; i++){
      clearTimeout(this._timers[i]); clearInterval(this._timers[i]);
    }
    this._timers = [];
  }

  sfx(name, opts){ if(window.Sound) Sound.play(name, opts); }

  // a great power says something and changes face
  say(who, mood, text){
    var fig = who === "eagle" ? this.eagle : this.panda;
    var bubble = who === "eagle" ? this.elEagleSay : this.elPandaSay;
    if(fig && window.Critters) Critters.setMood(fig.critter, mood);
    if(bubble) bubble.textContent = text || "";
  }

  // Character-by-character typing into `node`. Tracked so remove() can stop it.
  type(node, text, speed, done){
    node.textContent = "";
    var i = 0;
    speed = speed || 18;
    var id = setInterval(function(){
      node.textContent = text.slice(0, ++i);
      if(i >= text.length){ clearInterval(id); if(done) done(); }
    }, speed);
    this.track(id);
  }

  // ---------------------------------------------------------------------------
  buildSkeleton(){
    var S = this.S;
    this.dom.innerHTML =
      "<p class='sg-eyebrow'>Level 1 / The Core Signal</p>" +
      "<h2>The Eagle signals. The Panda decides.</h2>" +
      "<div class='l1-stage'>" +
        "<div class='l1-side' data-role='eagleSide'><div class='critter-say' data-role='eagleSay'></div></div>" +
        "<div class='l1-center'>" +
          "<div class='l1-letter' data-role='letter'></div>" +
          "<div class='sg-cards' data-role='cards'></div>" +
        "</div>" +
        "<div class='l1-side' data-role='pandaSide'><div class='critter-say' data-role='pandaSay'></div></div>" +
      "</div>" +
      "<div class='sg-narrator' data-role='narrator'></div>" +
      "<div data-role='meters'></div>" +
      "<button class='sg-link' data-role='mathToggle'>show the math</button>" +
      "<div data-role='math'></div>" +
      "<div class='sg-actions' data-role='actions'></div>";

    this.elCards    = this.dom.querySelector("[data-role=cards]");
    this.elNarrator = this.dom.querySelector("[data-role=narrator]");
    this.elMeters   = this.dom.querySelector("[data-role=meters]");
    this.elMathTog  = this.dom.querySelector("[data-role=mathToggle]");
    this.elMath     = this.dom.querySelector("[data-role=math]");
    this.elActions  = this.dom.querySelector("[data-role=actions]");

    var self = this;
    this.elMathTog.addEventListener("click", function(){ self.toggleMath(); });

    // the two great powers, on stage
    this.elLetter   = this.dom.querySelector("[data-role=letter]");
    this.elEagleSay = this.dom.querySelector("[data-role=eagleSay]");
    this.elPandaSay = this.dom.querySelector("[data-role=pandaSay]");
    if(window.Critters){
      this.eagle = Critters.figure("eagle", { size: 88, label: "the Eagle" });
      this.panda = Critters.figure("panda", { size: 88, label: "the Panda" });
      this.dom.querySelector("[data-role=eagleSide]").appendChild(this.eagle);
      this.dom.querySelector("[data-role=pandaSide]").appendChild(this.panda);
    }

    this.renderCards();
    this.renderMeters(true);
    this.enterIdle();
  }

  renderCards(){
    var S = this.S, self = this;
    var signals = S.NARRATIVE.level1.signals;
    this.elCards.innerHTML = "";
    ["costly", "cheap", "slow", "verify"].forEach(function(key){
      var copy = signals[key];
      var card = S.el("button", "sg-card");
      card.type = "button";
      card.innerHTML = "<p class='t'>" + copy.label + "</p><p class='s'>" + copy.sub + "</p>";
      card.dataset.signal = key;
      card.addEventListener("click", function(){ self.onPick(key); });
      self.elCards.appendChild(card);
    });
  }

  renderMeters(reset){
    var S = this.S;
    if(reset || !this._meterRows){
      this.elMeters.innerHTML = "";
      var belief = S.barRow("Panda's belief", 50, true);
      // draw the mu* threshold line on the belief track
      var thr = window.signalingGameState.level1.threshold;
      belief.querySelector(".sg-bar-track").classList.add("has-line");
      belief.querySelector(".sg-bar-track").style.setProperty("--mark", Math.round(thr * 100) + "%");
      var response = S.barRow("Panda's response", 0, false);
      var spill = S.barRow("Global spillover", 0, false);
      this._meterRows = { belief: belief, response: response, spill: spill };
      this.elMeters.appendChild(belief);
      this.elMeters.appendChild(response);
      this.elMeters.appendChild(spill);
    }
  }

  // ---------------------------------------------------------------------------
  // BEAT MACHINE
  // ---------------------------------------------------------------------------
  enterIdle(){
    var st = window.signalingGameState;
    st.phase = "idle";
    this.setCardsEnabled(true);
    this.elActions.innerHTML = "";
    this.elNarrator.textContent = "Pick a signal for the Eagle. Then watch what the Panda makes of it.";
    this.say("eagle", "neutral", "Which signal should I send?");
    this.say("panda", "neutral", "I'm watching...");
    this.elLetter.className = "l1-letter";
  }

  onPick(signal){
    var st = window.signalingGameState;
    if(st.phase !== "idle") return;
    this.clearTimers();

    // BEAT 1 -- signal_sent: lock input, highlight the chosen card (~600ms)
    st.phase = "signal_sent";
    this.setCardsEnabled(false);
    this.highlightCard(signal);
    this.elActions.innerHTML = "";
    this.S.sendSignal(st, signal);          // math resolves now; UI reveals it across beats
    this.elNarrator.textContent = "";
    var lines = { costly: "Chips locked. I mean it!", cheap: "We promise to be strict!", slow: "A little tighter every month...", verify: "Show me where every chip is." };
    this.say("eagle", signal === "cheap" ? "happy" : "angry", lines[signal]);
    this.say("panda", "neutral", "");
    // the letter flies from the Eagle to the Panda
    this.elLetter.className = "l1-letter";
    void this.elLetter.offsetWidth;
    this.elLetter.className = "l1-letter flying l1-letter-" + signal;
    var letter = this.elLetter;
    this.after(1200, function(){ letter.className = "l1-letter"; });

    var self = this;
    this.after(600, function(){ self.beatBeliefUpdating(); });
  }

  // BEAT 2 -- belief_updating: animate the meters (~900ms)
  beatBeliefUpdating(){
    var st = window.signalingGameState;
    st.phase = "belief_updating";
    var m = st.level1.meters, S = this.S;
    this.say("panda", "shocked", "!?");
    S.setBar(this._meterRows.belief, m.belief * 100, true);
    var self = this;
    this.after(250, function(){ S.setBar(self._meterRows.response, m.response * 100, false); });
    this.after(500, function(){ S.setBar(self._meterRows.spill, m.spillover * 100, false); });
    this.after(900, function(){ self.beatChinaReacts(); });
  }

  // BEAT 3 -- china_reacts: typewriter the active reaction
  beatChinaReacts(){
    var st = window.signalingGameState;
    st.phase = "china_reacts";
    // China's active reaction has its own voice: build / sneak / shrug
    var stings = { costly: ["machine_start", 0.45], cheap: ["squeak", 0.45], slow: ["bonk", 0.4], verify: ["coin_insert", 0.45] };
    var s = stings[st.level1.signal];
    if(s) this.sfx(s[0], { volume: s[1] });
    var copy = this.S.NARRATIVE.level1.signals[st.level1.signal];
    var pandaReact = {
      costly: ["angry",   "Fine. We'll build our own chips."],
      cheap:  ["happy",   "Hehe. We'll rent the cloud next door."],
      slow:   ["worried", "Hmm. Let's wait and see."],
      verify: ["worried", "Rent through a friend, then."]
    }[st.level1.signal];
    this.say("panda", pandaReact[0], pandaReact[1]);
    var cheapCount = st.level1.history.filter(function(s){ return s === "cheap"; }).length;
    var line = copy.reaction;
    if(st.level1.signal === "cheap" && cheapCount >= 3){
      line = this.S.NARRATIVE.level1.repeatCheapQuip + " " + line;
    }
    var self = this;
    this.type(this.elNarrator, line, 16, function(){ self.beatResolved(); });
  }

  // BEAT 4 -- resolved: stamp the equilibrium, offer replay / advance
  beatResolved(){
    var st = window.signalingGameState;
    st.phase = "resolved";
    // reward the belief crossing mu*, bonk when it falls short
    this.sfx(st.level1.meters && st.level1.meters.crossedThreshold ? "coin_get" : "bonk",
      { volume: st.level1.meters && st.level1.meters.crossedThreshold ? 0.5 : 0.4 });
    var copy = this.S.NARRATIVE.level1.signals[st.level1.signal];
    // the twist: being believed is not the same as getting your way
    var eagleAfter = {
      costly: ["worried", "They believed me... and started building."],
      cheap:  ["shocked", "Wait, they didn't believe me?"],
      slow:   ["neutral", "Nobody blinked. Yet."],
      verify: ["happy", "Checking works. Keep paying for it."]
    }[st.level1.signal];
    this.say("eagle", eagleAfter[0], eagleAfter[1]);
    var resolvedNode = this.S.el("p", "s");
    resolvedNode.style.marginTop = "10px";
    resolvedNode.style.color = "#56565c";
    resolvedNode.textContent = copy.resolved;
    this.elNarrator.appendChild(resolvedNode);

    if(this.mathOpen) this.renderMath();
    this.renderResolvedActions();
  }

  renderResolvedActions(){
    var S = this.S, self = this;
    this.elActions.innerHTML = "";
    this.elActions.appendChild(S.btn("sg-btn ghost", "try another signal", function(){
      S.replaySignal(window.signalingGameState);
      self.clearTimers();
      self.clearHighlights();
      self.enterIdle();
      // meters stay where they are until the next signal animates them
    }));
    this.elActions.appendChild(S.btn("sg-btn", "see the shockwave →", function(){
      window.signalingGameState.level = 2;
      window.signalingGameState.phase = "mapOverview";
      publish("slideshow/goto", [S.SLIDE_IDS.level2]);
    }));
  }

  // ---------------------------------------------------------------------------
  // CARD STATE
  // ---------------------------------------------------------------------------
  setCardsEnabled(on){
    var cards = this.elCards.querySelectorAll(".sg-card");
    for(var i = 0; i < cards.length; i++){
      cards[i].classList.toggle("is-spent", !on && !cards[i].classList.contains("is-selected"));
      cards[i].disabled = !on;
    }
  }
  highlightCard(signal){
    this.clearHighlights();
    var card = this.elCards.querySelector("[data-signal='" + signal + "']");
    if(card) card.classList.add("is-selected");
  }
  clearHighlights(){
    var cards = this.elCards.querySelectorAll(".sg-card");
    for(var i = 0; i < cards.length; i++){
      cards[i].classList.remove("is-selected", "is-spent");
      cards[i].disabled = false;
    }
  }

  // ---------------------------------------------------------------------------
  // OPTIONAL BAYES PANEL (live-linked to the last run)
  // ---------------------------------------------------------------------------
  toggleMath(){
    this.mathOpen = !this.mathOpen;
    this.elMathTog.textContent = this.mathOpen ? "hide the math" : "show the math";
    if(this.mathOpen) this.renderMath(); else this.elMath.innerHTML = "";
  }
  renderMath(){
    var st = window.signalingGameState, L1 = st.level1;
    if(!L1.lik){
      this.elMath.innerHTML = "<div class='sg-math'>Send a signal first, then the numbers fill in here.</div>";
      return;
    }
    var f = function(x){ return (x).toFixed(2); };
    var fp = function(x){ return Math.round(x * 100) + "%"; };
    var crossed = L1.posterior >= L1.threshold;
    this.elMath.innerHTML =
      "<div class='sg-math'>" +
        "<div>Prior P(resolved) = <code>" + fp(L1.prior) + "</code></div>" +
        "<div>Likelihoods after memory: P(s|H) = <code>" + f(L1.lik.h) +
          "</code>, P(s|L) = <code>" + f(L1.lik.l) + "</code></div>" +
        "<div>Posterior = (prior × P(s|H)) / total = <code>" + fp(L1.posterior) + "</code></div>" +
        "<div>Threshold &mu;* = (q+l)/(g+d+l) = <code>" + fp(L1.threshold) + "</code></div>" +
        "<div style='margin-top:8px;color:#2b2b30'>" +
          (crossed
            ? "The Panda believed you: the posterior " + fp(L1.posterior) + " cleared the threshold " + fp(L1.threshold) + "."
            : "The Panda stayed skeptical: the posterior " + fp(L1.posterior) + " fell short of the threshold " + fp(L1.threshold) + ".") +
        "</div>" +
      "</div>";
  }

  // ---------------------------------------------------------------------------
  add(){ _add(this); }
  remove(){
    this.clearTimers();
    unlisten(this);
    _remove(this);
  }
};
