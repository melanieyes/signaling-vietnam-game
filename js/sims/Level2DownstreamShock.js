/*
  Level2DownstreamShock.js: the same great-power outcome lands on three middle
  powers, each on a different axis.

  Flow:
    shockwave  -> three nodes light up one by one (staggered), each animating to
                  its outcome-specific baseline gauges
    inspecting -> click a node to read its crisis dossier (9-cell matrix copy)
    commit     -> "Play as this power" freezes the inherited budget into Level 3

  state.level2.inspected gates a gentle nudge if the player commits without
  having opened all three (the empathy beat). Contract: constructor + add + remove.
*/
window.Level2DownstreamShock = class Level2DownstreamShock {

  constructor(config){
    config = config || {};
    var S = window.SignalingState;
    S.injectStyles();

    this.S = S;
    this.id = config.id || "signaling_level2";
    this._timers = [];
    this.openCountry = null;

    this.dom = document.createElement("div");
    this.dom.className = "object sg-root signaling-level2";
    if(config.x != null) this.dom.style.left = config.x + "px";
    if(config.y != null) this.dom.style.top = config.y + "px";

    this.buildSkeleton();
  }

  after(ms, fn){ var id = setTimeout(fn, ms); this._timers.push(id); return id; }
  track(id){ this._timers.push(id); return id; }
  clearTimers(){
    for(var i = 0; i < this._timers.length; i++){ clearTimeout(this._timers[i]); clearInterval(this._timers[i]); }
    this._timers = [];
  }
  sfx(name, opts){ if(window.Sound) Sound.play(name, opts); }
  type(node, text, speed, done){
    node.textContent = ""; var i = 0; speed = speed || 16;
    var id = setInterval(function(){
      node.textContent = text.slice(0, ++i);
      if(i >= text.length){ clearInterval(id); if(done) done(); }
    }, speed);
    this.track(id);
  }

  outcome(){ return window.signalingGameState.level1.outcome || "semi"; }

  // ---------------------------------------------------------------------------
  buildSkeleton(){
    var outName = { separating: "Separating", pooling: "Pooling", semi: "Semi-separating" }[this.outcome()];
    this.dom.innerHTML =
      "<p class='sg-eyebrow'>Level 2 / The Downstream Shock</p>" +
      "<h2>One outcome. Six mornings after.</h2>" +
      "<p class='s l2-sub'>" + ({ separating: "The Panda believed the Eagle", semi: "The Panda half-believed the Eagle", pooling: "The Panda didn't buy it" }[this.outcome()] || "The signal landed") +
        " (<b>" + outName + "</b>). Now the shockwave hits the neighbours. Tap one to see its morning.</p>" +
      "<div class='sg-nodes' data-role='nodes'></div>" +
      "<div data-role='overlay'></div>";

    this.elNodes   = this.dom.querySelector("[data-role=nodes]");
    this.elOverlay = this.dom.querySelector("[data-role=overlay]");

    this.renderNodes();
  }

  renderNodes(){
    var S = this.S, self = this;
    this.elNodes.innerHTML = "";
    this._nodeEls = {};
    // Cards show ONLY the structural archetype: country names are reserved for
    // the Level 3 debrief, so the player reasons about the role, not the place.
    S.ROSTER_ORDER.forEach(function(key){
      var meta = S.COUNTRY_META[S.archOf(key)];
      var node = S.el("button", "sg-node l2-node");
      node.type = "button";
      node.dataset.country = key;
      if(window.Critters) node.appendChild(Critters.figure(key, { size: 64, label: false, mood: "neutral" }));
      node.insertAdjacentHTML("beforeend",
        "<p class='t'>" + Critters.KINDS[key].name + "</p>" +
        "<p class='role'>" + meta.name.replace(/^The /, "") + "</p>" +
        "<span class='sg-tag' data-role='tag'></span>");
      node.addEventListener("click", function(){ self.openDossier(key); });
      self.elNodes.appendChild(node);
      self._nodeEls[key] = node;
    });
    this.runShockwave();
  }

  // Sequential, staggered. The wave touches each node in turn; causality reads.
  runShockwave(){
    var S = this.S, self = this, out = this.outcome();
    window.signalingGameState.phase = "shockwave";
    var tags = {
      chokepoint: { separating: "Squeezed in a vice", pooling: "Comfortable, complicit", semi: "On a tightrope" },
      cloud:      { separating: "Gold rush, spotlight", pooling: "Easy money, for now", semi: "Selective scrutiny" },
      adapter:    { separating: "Windfall with a leash", pooling: "Muddy, no clear winner", semi: "Native habitat" }
    };
    // how each archetype feels the morning after, as a face
    var moods = {
      chokepoint: { separating: "worried", pooling: "happy", semi: "worried" },
      cloud:      { separating: "shocked", pooling: "happy", semi: "worried" },
      adapter:    { separating: "happy",   pooling: "worried", semi: "happy" }
    };
    S.ROSTER_ORDER.forEach(function(key, i){
      self.after(300 + i * 420, function(){
        var node = self._nodeEls[key], arch = S.archOf(key);
        node.classList.add("lit");
        node.querySelector("[data-role=tag]").textContent = tags[arch][out];
        var cv = node.querySelector(".critter");
        if(cv) Critters.setMood(cv, moods[arch][out]);
        self.sfx("thump", { volume: 0.42, rate: 0.9 + i * 0.12 }); // boom, boom, boom
      });
    });
    this.after(300 + S.ROSTER_ORDER.length * 420, function(){
      window.signalingGameState.phase = "mapOverview";
    });
  }

  // ---------------------------------------------------------------------------
  // The dossier opens as a modal overlay layered over the cards, so it never
  // pushes content into the footer on the rigid 540px stage.
  openDossier(country){
    var S = this.S, st = window.signalingGameState, self = this;
    this.clearTimers();                 // stop any prior dossier typewriter
    S.inspectCountry(st, country);
    this.openCountry = country;

    for(var k in this._nodeEls) this._nodeEls[k].classList.toggle("is-open", k === country);

    var arch = S.archOf(country);
    var meta = S.COUNTRY_META[arch];
    var out = this.outcome();
    var gauges = S.startingGauges(country, out, st.level1.spillover);

    this.elOverlay.innerHTML =
      "<div class='sg-overlay l2-dossier'>" +
        "<button type='button' class='sg-overlay-close' data-role='close'>✕ back</button>" +
        "<div class='l2-dossier-head' data-role='head'><div>" +
          "<h2>" + Critters.KINDS[country].name + "</h2>" +
          "<p class='sg-overlay-role'>" + S.ROSTER[country].blurb + " <i>(" + meta.name + ")</i></p>" +
        "</div></div>" +
        "<div data-role='gauges'></div>" +
        "<p class='sg-narrator' data-role='dnarrator' style='font-size:16px;min-height:4em'></p>" +
        "<div class='sg-nudge' data-role='nudge'></div>" +
        "<div class='sg-actions' data-role='actions'></div>" +
      "</div>";

    if(window.Critters) this.elOverlay.querySelector("[data-role=head]")
      .insertBefore(Critters.make(country, { size: 72 }), this.elOverlay.querySelector("[data-role=head]").firstChild);
    this.elOverlay.querySelector("[data-role=close]")
      .addEventListener("click", function(){ self.closeDossier(); });

    var gWrap = this.elOverlay.querySelector("[data-role=gauges]");
    // roomToMove first (the through-line), then the two country-specific gauges
    this.renderStaticBar(gWrap, "Room to move", gauges.roomToMove, true);
    meta.gauges.forEach(function(g){
      self.renderStaticBar(gWrap, g.label, gauges[g.key], g.good);
    });

    this.type(this.elOverlay.querySelector("[data-role=dnarrator]"),
      S.NARRATIVE.level2.dossier[arch][out], 14);

    this.renderActions();
  }

  closeDossier(){
    this.clearTimers();
    this.elOverlay.innerHTML = "";
    for(var k in this._nodeEls) this._nodeEls[k].classList.remove("is-open");
    this.openCountry = null;
  }

  renderStaticBar(parent, label, value, good){
    var S = this.S;
    var row = S.barRow(label, 0, good);
    parent.appendChild(row);
    // animate in on next frame
    var self = this;
    this.after(40, function(){ S.setBar(row, value, good); });
  }

  renderActions(){
    var S = this.S, self = this;
    var actions = this.elOverlay.querySelector("[data-role=actions]");
    var nudge   = this.elOverlay.querySelector("[data-role=nudge]");
    actions.innerHTML = "";
    actions.appendChild(S.btn("sg-btn", "play as this power →", function(){
      var st = window.signalingGameState;
      // empathy nudge: seen fewer than all three and this is the first attempt
      if(st.level2.inspected.length < 2 && !self._nudged){
        self._nudged = true;
        nudge.textContent = S.NARRATIVE.level2.nudge;
        return;
      }
      S.commitCountry(st, self.openCountry);
      publish("slideshow/goto", [S.SLIDE_IDS.level3]);
    }));
    actions.appendChild(S.btn("sg-btn ghost", "← rewrite the signal", function(){
      window.signalingGameState.level = 1;
      window.signalingGameState.phase = "idle";
      publish("slideshow/goto", [S.SLIDE_IDS.level1]);
    }));
  }

  // ---------------------------------------------------------------------------
  add(){ _add(this); }
  remove(){
    this.clearTimers();
    unlisten(this);
    _remove(this);
  }
};
