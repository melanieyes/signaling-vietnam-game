/*
  Level3SurvivalSandbox.js: THE TABLE. A five-round, six-player signaling game.

  Each round:
    news    -> the Eagle and the Panda move first, reading how the whole table
               played last round, and pick targets (marked on the seats)
    choose  -> you pick one card; the five other middle powers pick at the same
               time (bots that follow their real country's strategy mix)
    reveal  -> all six cards flip, one by one, so you see who did what
    result  -> your gauges move; the table's choices bend your payoff
  After round 5 -> "You played like ..." with dated evidence for that country.

  All rules and copy live in SignalingState.js (startLongGame, playRound,
  nextRound, matchStrategy, GIANT_MOVES, EVIDENCE). This file only renders.
  Contract: constructor + add + remove.
*/
window.Level3SurvivalSandbox = class Level3SurvivalSandbox {

  constructor(config){
    config = config || {};
    var S = window.SignalingState;
    S.injectStyles();
    this.S = S;
    this.id = config.id || "signaling_level3";
    this._timers = [];

    this.dom = document.createElement("div");
    this.dom.className = "object sg-root signaling-level3 lg-root";
    this.dom.style.left = (config.x || 0) + "px";
    this.dom.style.top = (config.y || 0) + "px";

    var st = window.signalingGameState;
    if(!st.level3.country && st.level2.selected) S.commitCountry(st, st.level2.selected);
    if(!st.level3.country){ this.renderNoCountry(); return; }
    if(!st.level3.round || st.phase === "strategy" || !st.level3.news) S.startLongGame(st);
    else if(st.phase === "result") S.nextRound(st);   // came back mid-round via the footer
    if(st.phase === "reveal") this.renderReveal(); else this.renderTable();
  }

  // ----- tracked timers -----
  after(ms, fn){ var id = setTimeout(fn, ms); this._timers.push(id); return id; }
  clearTimers(){ this._timers.forEach(function(id){ clearTimeout(id); clearInterval(id); }); this._timers = []; }
  sfx(name, opts){ if(window.Sound) Sound.play(name, opts); }
  type(node, text, speed, done){
    node.textContent = ""; var i = 0, self = this;
    var id = setInterval(function(){
      node.textContent = text.slice(0, ++i);
      if(i >= text.length){ clearInterval(id); if(done) done(); }
    }, speed || 12);
    this._timers.push(id);
  }
  esc(t){ var d = document.createElement("div"); d.textContent = t == null ? "" : String(t); return d.innerHTML; }
  st(){ return window.signalingGameState; }
  me(){ return this.st().level3.country; }

  renderNoCountry(){
    var S = this.S;
    this.dom.innerHTML =
      "<p class='sg-eyebrow'>Level 3 / The Table</p><h2>Pick a middle power first</h2>" +
      "<p class='sg-narrator'>Head back to the shockwave and choose who to play.</p><div class='sg-actions' data-role='actions'></div>";
    this.dom.querySelector("[data-role=actions]").appendChild(
      S.btn("sg-btn", "← to the shockwave", function(){ publish("slideshow/goto", [S.SLIDE_IDS.level2]); }));
  }

  // ===========================================================================
  // THE TABLE
  // ===========================================================================
  renderTable(){
    var S = this.S, st = this.st(), who = this.me();
    this.dom.classList.remove("is-reveal");
    this.dom.innerHTML =
      "<div class='lg-top'>" +
        "<div class='lg-news lg-news-eagle' data-role='newsEagle'></div>" +
        "<div class='lg-round' data-role='round'></div>" +
        "<div class='lg-news lg-news-panda' data-role='newsPanda'></div>" +
      "</div>" +
      "<div class='lg-table' data-role='table'></div>" +
      "<div class='lg-mid'>" +
        "<div class='lg-gauges' data-role='gauges'></div>" +
        "<div class='lg-talk'><div class='sg-narrator lg-narrator' data-role='narrator'></div>" +
          "<p class='lg-peek' data-role='peek'></p>" +
          "<div class='lg-next' data-role='next'></div></div>" +
      "</div>" +
      "<div class='lg-hand' data-role='hand'></div>";
    this.el = {};
    var self = this;
    ["newsEagle", "newsPanda", "round", "table", "gauges", "narrator", "next", "hand", "peek"].forEach(function(k){
      self.el[k] = self.dom.querySelector("[data-role=" + k + "]");
    });
    this.renderGauges();
    this.startRoundView(true);
  }

  startRoundView(first){
    var st = this.st(), L3 = st.level3, S = this.S;
    this.renderRound();
    this.setStep("pick");
    this.renderNews();
    this.renderSeats();
    this.renderHand(true);
    this.el.next.innerHTML = "";
    this.syncGauges();

    var parts = [];
    if(L3.round === 1) parts.push("Goal: " + S.NARRATIVE.level3[S.archOf(this.me())].goal.split(".")[0] + ".");
    var tE = L3.news.targets.eagle.indexOf(this.me()) >= 0 && L3.news.eagle !== "offer";
    var tP = L3.news.targets.panda.indexOf(this.me()) >= 0 && L3.news.panda !== "court";
    var gift = (L3.news.targets.eagle.indexOf(this.me()) >= 0 && L3.news.eagle === "offer") || (L3.news.targets.panda.indexOf(this.me()) >= 0 && L3.news.panda === "court");
    if(tE || tP) parts.push((tE && tP ? "Both giants are" : tE ? "The Eagle is" : "The Panda is") + " coming for you this round.");
    else if(gift) parts.push("A giant is courting you this round.");
    parts.push("Pick a card.");
    this.el.peek.textContent = "Hover a card to read it. Click to play.";
    this.type(this.el.narrator, parts.join(" "), 9);
    var leg = this.el.gauges.querySelector(".lg-legend");
    if(L3.round === 1 && !leg){
      leg = document.createElement("p"); leg.className = "lg-legend";
      leg.innerHTML = "▲ up = good · ▼ down = good · | = win line";
      this.el.gauges.appendChild(leg);
    } else if(L3.round > 1 && leg){ leg.parentNode.removeChild(leg); }
  }

  gaugeLabel(k){
    if(k === "roomToMove") return "room to move";
    var meta = this.S.COUNTRY_META[this.S.archOf(this.me())];
    for(var i = 0; i < meta.gauges.length; i++) if(meta.gauges[i].key === k) return meta.gauges[i].label.toLowerCase();
    return k;
  }

  renderRound(){
    var L3 = this.st().level3, S = this.S, pips = "";
    for(var i = 1; i <= S.ROUNDS; i++) pips += "<span class='lg-pip" + (i < L3.round ? " done" : i === L3.round ? " now" : "") + "'></span>";
    var steps = ["news", "pick", "flip", "result"].map(function(k){ return "<span class='lg-step' data-step='" + k + "'>" + k + "</span>"; }).join("");
    this.el.round.innerHTML = "<p class='lg-round-label'>round " + L3.round + " / " + S.ROUNDS + "</p><div class='lg-steps'>" + steps + "</div><div class='lg-pips'>" + pips + "</div>";
  }
  setStep(name){
    var all = this.el.round.querySelectorAll(".lg-step");
    for(var i = 0; i < all.length; i++) all[i].classList.toggle("on", all[i].getAttribute("data-step") === name);
    this.dom.classList.toggle("is-choosing", name === "pick");
  }

  renderNews(){
    var S = this.S, L3 = this.st().level3;
    var self = this;
    [["eagle", this.el.newsEagle], ["panda", this.el.newsPanda]].forEach(function(pair){
      var who = pair[0], box = pair[1];
      var mv = S.GIANT_MOVES[who][L3.news[who]];
      box.innerHTML =
        "<div class='lg-news-body'>" +
          "<p class='lg-news-who'>" + (who === "eagle" ? "the Eagle" : "the Panda") + " moves</p>" +
          "<p class='lg-news-title'>" + self.esc(mv.title) + "</p>" +
          "<p class='lg-news-like'>real move · " + self.esc(mv.like.split(":")[0]) + "</p>" +
        "</div>";
      box.title = mv.text;
      var cv = Critters.make(who, { size: 48, mood: mv.mood });
      box.insertBefore(cv, box.firstChild);
      Critters.setMood(cv, mv.mood);
    });
  }

  renderSeats(){
    var S = this.S, L3 = this.st().level3, me = this.me();
    this.el.table.innerHTML = "";
    this._seats = {};
    var order = S.ROSTER_ORDER.slice();
    var self = this;
    order.forEach(function(kind){
      var seat = document.createElement("div");
      seat.className = "lg-seat" + (kind === me ? " is-you" : "");
      var marks = "";
      var tE = L3.news.targets.eagle.indexOf(kind) >= 0, tP = L3.news.targets.panda.indexOf(kind) >= 0;
      if(tE) marks += "<span class='lg-mark " + (L3.news.eagle === "offer" ? "good" : "bad") + "'>" + (L3.news.eagle === "offer" ? "★" : "!") + " Eagle</span>";
      if(tP) marks += "<span class='lg-mark " + (L3.news.panda === "court" ? "good" : "bad") + "'>" + (L3.news.panda === "court" ? "★" : "!") + " Panda</span>";
      seat.innerHTML =
        (kind === me ? "<span class='lg-you-flag'>▼ YOU</span>" : "") +
        "<div class='lg-marks'>" + marks + "</div>" +
        "<div data-role='cv'></div>" +
        "<p class='lg-seat-name'>" + Critters.KINDS[kind].short + "</p>" +
        "<div class='lg-play' data-role='play'><span class='lg-thinking'>" + (kind === me ? "you?" : "…") + "</span></div>";
      var mood = (tE && L3.news.eagle !== "offer") || (tP && L3.news.panda !== "court") ? "worried" : "neutral";
      var cv = Critters.make(kind, { size: 48, mood: mood });
      seat.querySelector("[data-role=cv]").appendChild(cv);
      self.el.table.appendChild(seat);
      self._seats[kind] = { seat: seat, cv: cv, play: seat.querySelector("[data-role=play]") };
    });
  }

  renderGauges(){
    var S = this.S, meta = S.COUNTRY_META[S.archOf(this.me())];
    this.el.gauges.innerHTML = "";
    this._rows = {};
    var room = S.barRow("Room to move ▲", 0, true);
    room.querySelector(".sg-bar-track").classList.add("has-line");
    room.querySelector(".sg-bar-track").style.setProperty("--mark", meta.winThreshold + "%");
    this.el.gauges.appendChild(room);
    this._rows.roomToMove = room;
    var self = this;
    meta.gauges.forEach(function(gg){
      var row = S.barRow(gg.label + (gg.good ? " ▲" : " ▼"), 0, gg.good);
      row.title = gg.good ? "Higher is better" : "Lower is better";
      self.el.gauges.appendChild(row);
      self._rows[gg.key] = row;
    });
    for(var k in this._rows){
      var d = document.createElement("span"); d.className = "lg-delta"; this._rows[k].appendChild(d); this._rows[k]._delta = d;
    }
    room.title = "Your freedom to choose. Finish above the | line to win.";
    this._last = {};
  }
  syncGauges(){
    var S = this.S, g = this.st().level3.gauges, meta = S.COUNTRY_META[S.archOf(this.me())];
    var self = this, prev = this._last || {};
    for(var k in this._rows){
      var d = this._rows[k]._delta, diff = prev[k] == null ? 0 : g[k] - prev[k];
      d.textContent = diff ? (diff > 0 ? "+" : "−") + Math.abs(diff) : "";
      var good = k === "roomToMove" ? true : meta.gauges.filter(function(x){ return x.key === k; })[0].good;
      d.className = "lg-delta" + (diff ? ((diff > 0) === good ? " up" : " down") : "");
      prev[k] = g[k];
    }
    this._last = prev;
    this.after(30, function(){
      S.setBar(self._rows.roomToMove, g.roomToMove, true);
      meta.gauges.forEach(function(gg){ S.setBar(self._rows[gg.key], g[gg.key], gg.good); });
    });
  }

  renderHand(enabled){
    var S = this.S, L3 = this.st().level3, self = this;
    var menu = S.longMenu(this.me());
    this.el.hand.innerHTML = "";
    menu.forEach(function(item){
      var used = L3.history.filter(function(h){ return h.key === item.key; }).length;
      var card = S.el("button", "sg-card lg-card" + (item.signature ? " l3-signature" : "") + (item.verify ? " lg-verify" : ""));
      card.type = "button";
      card.innerHTML = (item.signature ? "<span class='l3-star'>★ only you</span>" : "") +
        (used ? "<span class='lg-used'>played ×" + used + "</span>" : "") +
        "<p class='t'>" + self.esc(item.label) + "</p>" +
        "<span class='l3-lean " + item.style + "'>" + S.STYLE_LABEL[item.style] + "</span>";
      card.disabled = !enabled;
      if(!enabled) card.classList.add("is-spent");
      card.title = item.blurb;
      card.addEventListener("click", function(){ self.onPick(item.key, card); });
      var peek = function(){ if(self.st().phase === "choose") self.el.peek.textContent = item.label + ": " + item.blurb; };
      card.addEventListener("mouseenter", peek); card.addEventListener("focus", peek);
      card.addEventListener("mouseleave", function(){ if(self.st().phase === "choose") self.el.peek.textContent = "Hover a card to read it. Click to play."; });
      self.el.hand.appendChild(card);
    });
  }

  // ---------------------------------------------------------------------------
  onPick(key, cardEl){
    var S = this.S, st = this.st(), L3 = st.level3, self = this;
    if(st.phase !== "choose") return;
    this.clearTimers();
    S.playRound(st, key);
    // freeze the hand, highlight your pick
    var cards = this.el.hand.querySelectorAll(".sg-card");
    for(var i = 0; i < cards.length; i++){ cards[i].disabled = true; if(cards[i] !== cardEl) cards[i].classList.add("is-spent"); }
    cardEl.classList.add("is-selected");
    this.el.narrator.textContent = "Everyone has chosen. Flipping the cards…";
    this.setStep("flip");
    this.sfx("drumroll", { volume: 0.25 });

    // flip the table, one seat at a time
    var plays = L3.plays;
    var order = S.ROSTER_ORDER.slice();
    order.forEach(function(kind, idx){
      self.after(260 + idx * 300, function(){
        var pl = plays.filter(function(p){ return p.kind === kind; })[0];
        var seat = self._seats[kind];
        seat.seat.title = pl.label;
        seat.play.innerHTML = "<span class='l3-lean " + pl.style + "'>" + S.STYLE_LABEL[pl.style] + "</span>" +
          (pl.caught ? "<span class='lg-caught'>caught!</span>" : "");
        seat.seat.classList.add("flipped");
        var emo = document.createElement("span"); emo.className = "lg-emote";
        emo.textContent = pl.caught ? "!!" : pl.style === "panda" ? "<3" : pl.style === "hedge" ? "?" : pl.style === "verify" ? "✓" : pl.style === "eagle" ? "!" : "…";
        seat.seat.appendChild(emo);
        Critters.setMood(seat.cv, pl.caught ? "shocked" : pl.style === "eagle" || pl.style === "verify" ? "neutral" : "happy");
        self.sfx("button" + (1 + idx % 3), { volume: 0.25 });
      });
    });
    this.after(260 + order.length * 300 + 150, function(){ self.showResult(); });
  }

  showResult(){
    var S = this.S, st = this.st(), L3 = st.level3, who = this.me(), arch = S.archOf(who), self = this;
    var fx = L3.lastEffects, card = fx.card;
    var line = card.signature ? S.ROSTER[who].signature.line
             : card.verify ? S.VERIFY_CARDS[arch].line
             : S.NARRATIVE.level3[arch].actions[card.key];
    var notes = [];
    if(fx.peerNote === "lonely") notes.push(fx.westOthers + " of the other five leaned Eagle this round, so your hedge stood out and cost you room.");
    if(fx.peerNote === "crowd") notes.push(fx.hedgeOthers + " others kept their doors open too. Safety in numbers: a little more room.");
    if(fx.peerNote === "exposed") notes.push("You leaned Eagle almost alone. The Panda noticed.");
    if(fx.mod > 1.05) notes.push("The giants' news made this card work better than usual.");
    if(fx.mod < 0.95) notes.push("The giants' news blunted this card.");
    if(fx.repeat) notes.push("You have played it before, so it did less.");
    if(fx.notes.indexOf("stale") >= 0) notes.push("Third time with the same card: everyone has priced you in, so you lost room.");
    if(fx.notes.indexOf("streak") >= 0) notes.push("Checking again, round after round: bluffers would have quit paying by now, so the Eagle believes you a bit more.");
    if(fx.notes.indexOf("renege") >= 0) notes.push("Last round you leaned on the Eagle's side in public. Walking it back now cost you with the Eagle: that is tied hands.");
    if(fx.caught){ notes.push("Uh-oh: the Eagle traced chips from your open door to the Panda's labs."); this.sfx("bonk", { volume: 0.5 }); }
    var others = L3.plays.filter(function(p){ return !p.you; });
    var caughtOthers = others.filter(function(p){ return p.caught; }).map(function(p){ return Critters.KINDS[p.kind].short; });
    if(caughtOthers.length) notes.push(caughtOthers.join(" and ") + (caughtOthers.length > 1 ? " were" : " was") + " caught diverting chips. Expect the Eagle to come for them.");

    this.setStep("result");
    this.syncGauges();
    // the giants react to the table
    var westAll = L3.plays.filter(function(p){ return p.style === "eagle" || p.style === "verify"; }).length;
    var eCv = this.el.newsEagle.querySelector(".critter"), pCv = this.el.newsPanda.querySelector(".critter");
    Critters.setMood(eCv, westAll >= 4 ? "happy" : westAll <= 1 ? "angry" : "worried");
    Critters.setMood(pCv, westAll >= 4 ? "angry" : westAll <= 2 ? "happy" : "neutral");

    var last = st.phase === "reveal";
    this.el.peek.textContent = "";
    // keep it short: the card's line plus the single most important note
    var order = [/traced chips/, /tied hands/, /stood out/, /almost alone/, /bluffers/, /priced you in/, /Safety in numbers/, /caught diverting/, /news made/, /news blunted/, /before, so/];
    var top = null;
    for(var oi = 0; oi < order.length && !top; oi++) for(var ni = 0; ni < notes.length; ni++) if(order[oi].test(notes[ni])){ top = notes[ni]; break; }
    var firstTwo = line.split(/(?<=[.!?])\s+/).slice(0, 2).join(" ");
    this.type(this.el.narrator, firstTwo + (top ? "\n" + top : ""), 9, function(){
      self.el.next.innerHTML = "";
      self.el.next.appendChild(S.btn("sg-btn", last ? "who did you play like? →" : "next round →", function(){
        self.clearTimers();
        if(last){ self.renderReveal(); return; }
        S.nextRound(st);
        self.sfx("whoosh", { volume: 0.3 });
        self.startRoundView(false);
      }));
    });
  }

  // ===========================================================================
  // THE REVEAL: which real country did you play like?
  // ===========================================================================
  renderReveal(){
    var S = this.S, st = this.st(), L3 = st.level3, who = this.me(), self = this;
    var arch = S.archOf(who);
    var m = L3.match || S.matchStrategy(L3.history);
    var best = m.best.country, ru = m.runnerUp;
    var pc = S.ROSTER[best].postcard, endMeta = S.ENDING_META[L3.ending] || { kind: "survive", title: "" };
    var endText = (S.NARRATIVE.level3[arch].endings || {})[L3.ending] || "";
    var kindWord = endMeta.kind === "win" ? "You win" : endMeta.kind === "survive" ? "You survive" : "You lose";
    var pct = function(x){ return Math.round(x * 100) + "%"; };
    var cap = function(t){ return t.charAt(0).toUpperCase() + t.slice(1); };
    var blend = m.best.score < 0.75 || (m.best.score - ru.score) < 0.05;
    var mine = S.ROSTER[who].postcard;
    this.dom.classList.add("is-reveal");

    var mixHtml = "";
    ["eagle", "verify", "own", "hedge", "panda"].forEach(function(k){
      if(m.mix[k]) mixHtml += "<span class='l3-lean " + k + "'>" + S.STYLE_LABEL[k] + " ×" + m.mix[k] + "</span> ";
    });
    var trail = L3.history.map(function(h){
      return "<div class='rv-trail-card'><b>round " + h.round + "</b>" + self.esc(h.label) + "</div>";
    }).join("");
    var ev = S.EVIDENCE[best].map(function(e){
      return "<li><b>" + self.esc(e.date) + "</b> " + self.esc(e.text) + " <a href='" + e.src + "' target='_blank' rel='noopener'>source</a></li>";
    }).join("");
    var seen = {}, news = [];
    (L3.newsLog || []).forEach(function(n){
      [["eagle", n.eagle], ["panda", n.panda]].forEach(function(pair){
        var id = pair[0] + ":" + pair[1]; if(seen[id]) return; seen[id] = 1;
        var mv = S.GIANT_MOVES[pair[0]][pair[1]];
        news.push("<li><b>" + (pair[0] === "eagle" ? "Eagle" : "Panda") + "</b> " + self.esc(mv.title) + ": " + self.esc(mv.like) +
          " <a href='" + mv.src + "' target='_blank' rel='noopener'>source</a></li>");
      });
    });

    this.dom.innerHTML =
      "<div class='rv-grid'>" +
        "<div class='rv-left'>" +
          "<p class='sg-eyebrow'>after five rounds</p>" +
          "<p class='rv-kicker'>You played like</p>" +
          "<div data-role='bestCv'></div>" +
          "<h2 class='rv-country' data-role='country'>" + self.esc(cap(pc.country)) + (blend ? " <small>+ " + self.esc(S.ROSTER[ru.country].postcard.country) + "</small>" : "") + "</h2>" +
          "<p class='rv-strategy'><b>" + self.esc(S.ROSTER[best].strategy) + "</b> · " + pct(m.best.score) + " match</p>" +
          "<p class='rv-mix'>" + mixHtml + "</p>" +
          "<p class='rv-runner'>" + (blend ? "A blend: close to " + self.esc(S.ROSTER[ru.country].postcard.country) + " too (" + pct(ru.score) + ")."
                                          : "Runner-up: " + self.esc(S.ROSTER[ru.country].postcard.country) + " (" + pct(ru.score) + ")") + "</p>" +
          "<p class='rv-stamp " + endMeta.kind + "'>" + kindWord + " · " + self.esc(endMeta.title) + "</p>" +
        "</div>" +
        "<div class='rv-right'>" +
          "<p class='rv-you-text'>Your seat: " + Critters.KINDS[who].name + " was secretly <b>" + self.esc(mine.country) + "</b>. " +
            (best === who ? "And you played its real playbook." : "Same seat, different playbook: where you sit doesn't decide how you play.") + "</p>" +
          "<div class='rv-trail'>" + trail + "</div>" +
          "<p class='sg-endcard-head' data-role='evHead'>Why " + self.esc(pc.country) + "? The evidence</p>" +
          "<ul class='rv-evidence' data-role='evList'>" + ev + "</ul>" +
          "<p class='rv-lesson'>" + self.esc(endText) + "</p>" +
          "<p class='rv-note'>A match on style, not a verdict on the country. <a href='#' data-role='toggleNews'>The giants' moves were real too: see them →</a></p>" +
          "<div class='sg-actions rv-actions' data-role='actions'></div>" +
        "</div>" +
      "</div>";
    this.dom.querySelector("[data-role=bestCv]").appendChild(Critters.make(best, { size: 88, mood: "happy" }));
    var evList = this.dom.querySelector("[data-role=evList]"), evHead = this.dom.querySelector("[data-role=evHead]");
    var showingNews = false;
    this.dom.querySelector("[data-role=toggleNews]").addEventListener("click", function(e){
      e.preventDefault(); showingNews = !showingNews;
      evHead.textContent = showingNews ? "What the giants did, for real" : "Why " + pc.country + "? The evidence";
      evList.innerHTML = showingNews ? news.join("") : ev;
      this.textContent = showingNews ? "← back to the evidence" : "The giants' moves were real too: see them →";
    });
    var acts = this.dom.querySelector("[data-role=actions]");
    acts.appendChild(S.btn("sg-btn", "play again", function(){
      S.commitCountry(st, who); S.startLongGame(st); self.renderTable();
    }));
    acts.appendChild(S.btn("sg-btn ghost", "another animal", function(){
      S.replayAsAnotherPower(st); publish("slideshow/goto", [S.SLIDE_IDS.level2]);
    }));
    acts.appendChild(S.btn("sg-btn ghost", "new Eagle signal", function(){
      S.rewriteTheWorld(st); publish("slideshow/goto", [S.SLIDE_IDS.level1]);
    }));
    acts.appendChild(S.btn("sg-btn", "credits →", function(){ self.clearTimers(); publish("slideshow/goto", ["signaling_credits"]); }));
    // drumroll, then the name
    var nameEl = this.dom.querySelector("[data-role=country]");
    this.sfx("drumroll", { volume: 0.35 });
    this.after(650, function(){
      nameEl.classList.add("on");
      self.sfx(endMeta.kind === "win" ? "coin_get" : "coin_insert", { volume: 0.4 });
    });
  }

  // ---------------------------------------------------------------------------
  add(){ _add(this); }
  remove(){ this.clearTimers(); unlisten(this); _remove(this); }
};
