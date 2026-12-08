/*
  TrustStory.js: the main game, in short screens (after Nicky Case's
  "The Evolution of Trust"): play first, name it after, one idea per screen,
  and one concrete thing everyone can count: CHIPS.

    Part 1, how signals work            Part 2, the neighbours' table
     1 TSTitle       the threat           9 TSNeighbours  six animals, one rule each
     2 TSPanda       you are the Panda   10 TSTable       five rounds at the table
     3 TSFive        five Eagles         11 TSTable       + the flashlight (verify)
     4 TSMeet        meet the Eagles     12 TSBets        place your bets
     5 TSJar         the bean jar        13 TSPlayground  three dials
     6 TSSecret      you are the Eagle   14 TSReveal      who you played like
     7 TSFearon      burn or swear?      15 TSRecap       what we learned
     7b TSRefund     the Panda says no (the bill: before or after?)
     7c TSMap        sort the bills (Quek's 2x2: ex ante/ex post, contingent or not)
     8 TSBackfire    too believable
     14b TSBamboo    who was the Bamboo? (the player's seat = Vietnam)

  Depends on: Critters (js/core), TrustTable (chip economy), SignalingState
  (ROSTER postcards + EVIDENCE for the reveal), helpers (_add/_remove/publish).
  Slides are registered in js/slides/9_Slides_Story.js.
*/
(function(){

  // ------------------------------------------------------------------------
  // shared state across screens
  // ------------------------------------------------------------------------
  var TS = window.TS = window.TS || {};
  TS.state = TS.state || { pandaChips: 10, game: null, choices: [] };

  // ------------------------------------------------------------------------
  // tiny DOM helpers
  // ------------------------------------------------------------------------
  function h(tag, cls, html){
    var e = document.createElement(tag);
    if(cls) e.className = cls;
    if(html != null) e.innerHTML = html;
    return e;
  }
  function crit(kind, mood, size, label){
    if(!window.Critters) return h("div", "ts-crit-missing", kind);
    // only the big "hero" critters bob; a dozen bobbing canvases at once is what made it stutter
    return Critters.figure(kind, { mood: mood || "neutral", size: size || 64, label: label === undefined ? false : label, still: (size || 64) < 70 });
  }
  function mood(fig, m){ if(fig && fig.critter && window.Critters) Critters.setMood(fig.critter, m); }
  function sfx(name, vol){ if(window.Sound) Sound.play(name, { volume: vol || 0.45 }); }
  function signed(n){ return (n > 0 ? "+" : n < 0 ? "−" : "±") + Math.abs(n); }
  function plural(n, w){ return n + " " + w + (Math.abs(n) === 1 ? "" : "s"); }

  // a pile of pixel chips with a count
  function pile(n, opts){
    opts = opts || {};
    var p = h("div", "ts-pile" + (opts.cls ? " " + opts.cls : ""));
    p.appendChild(h("div", "ts-chips"));
    p.appendChild(h("div", "ts-count"));
    p._label = opts.label || "chips";
    setPile(p, n, true);
    return p;
  }
  function setPile(p, n, quiet){
    var old = p._n == null ? n : p._n;
    p._n = n;
    var box = p.firstChild, show = Math.max(0, Math.min(n, p.classList.contains("small") ? 12 : 20));
    while(box.children.length > show) box.removeChild(box.lastChild);
    while(box.children.length < show){
      var c = h("i", "ts-chip");
      if(!quiet) c.classList.add("is-new");
      box.appendChild(c);
    }
    p.lastChild.textContent = (p._label === "" ? n : plural(n, "chip").replace("chips", p._label === "chips" ? "chips" : p._label));
    if(!quiet && n !== old){
      p.classList.remove("bump-up", "bump-down"); void p.offsetWidth;
      p.classList.add(n > old ? "bump-up" : "bump-down");
    }
  }

  // a floating "+3" / "−5" over an element
  function floatText(scene, el, n){
    if(!el) return;
    var f = h("div", "ts-float " + (n >= 0 ? "up" : "down"), signed(n));
    el.appendChild(f);
    scene.later(function(){ if(f.parentNode) f.parentNode.removeChild(f); }, 1400);
  }

  // chips that fly from one element to another
  function fly(scene, from, to, n){
    var root = scene.dom, rr = root.getBoundingClientRect();
    var k = rr.width / 960 || 1;
    var a = from.getBoundingClientRect(), b = to.getBoundingClientRect();
    var ax = (a.left + a.width / 2 - rr.left) / k, ay = (a.top + a.height / 2 - rr.top) / k;
    var bx = (b.left + b.width / 2 - rr.left) / k, by = (b.top + b.height / 2 - rr.top) / k;
    for(var i = 0; i < Math.min(n, 8); i++){
      (function(i){
        var c = h("i", "ts-chip ts-fly");
        c.style.left = ax + "px"; c.style.top = ay + "px";
        root.appendChild(c);
        scene.later(function(){ c.style.transform = "translate(" + (bx - ax) + "px," + (by - ay) + "px)"; c.style.opacity = ".2"; }, 30 + i * 70);
        scene.later(function(){ if(c.parentNode) c.parentNode.removeChild(c); }, 700 + i * 70);
      })(i);
    }
  }

  function button(text, cls, fn){
    var b = h("button", "sg-btn ts-btn" + (cls ? " " + cls : ""), text);
    b.type = "button";
    b.addEventListener("click", fn);
    return b;
  }

  function bubble(text, side){ return h("div", "ts-bubble" + (side ? " " + side : ""), text); }

  // ------------------------------------------------------------------------
  // the scene base: a 960x540 stage with a heading, a body and a footer
  // (narrator box + next button that appears once the screen is played)
  // ------------------------------------------------------------------------
  class Scene {
    constructor(config){
      this.config = config || {};
      this.timers = [];
      this.dom = h("div", "object ts-root " + (this.constructor.cls || ""));
      this.dom.style.left = "0px"; this.dom.style.top = "0px";
      this.head = h("div", "ts-head");
      this.body = h("div", "ts-body");
      this.foot = h("div", "ts-foot");
      this.sayBox = h("div", "ts-say");
      this.nav = h("div", "ts-nav");
      this.foot.appendChild(this.sayBox);
      this.foot.appendChild(this.nav);
      this.dom.appendChild(this.head);
      this.dom.appendChild(this.body);
      this.dom.appendChild(this.foot);
      this.build();
    }
    title(eyebrow, text){
      this.head.innerHTML = "";
      if(eyebrow) this.head.appendChild(h("div", "ts-eyebrow", eyebrow));
      this.head.appendChild(h("h2", "ts-title", text));
    }
    say(html){
      this.sayBox.innerHTML = "<div>" + html + "</div>";
      // the narrator box may grow within a screen but never shrinks, so the scene doesn't bounce
      var foot = this.sayBox.parentNode, hgt = foot && foot.offsetHeight;
      if(hgt && hgt > (this._footH || 0)){ this._footH = hgt; foot.style.minHeight = hgt + "px"; }
      this.sayBox.classList.remove("is-new"); void this.sayBox.offsetWidth;
      this.sayBox.classList.add("is-new");
    }
    next(label, target){
      this.nav.innerHTML = "";
      var b = button(label || "next →", "ts-next", function(){
        if(typeof target === "function") target();
        else if(target) publish("slideshow/goto", [target]);
        else publish("slideshow/next");
      });
      this.nav.appendChild(b);
      return b;
    }
    later(fn, ms){ this.timers.push(setTimeout(fn, ms)); }
    add(){ _add(this); }
    remove(){ this.timers.forEach(clearTimeout); this.timers = []; _remove(this); }
    build(){}
  }

  // ========================================================================
  // 1. TITLE
  // ========================================================================
  window.TSTitle = class TSTitle extends Scene {
    build(){
      this.dom.classList.add("ts-title-screen");
      TS.state = { pandaChips: 10, game: null, choices: [] };   // every visit to the title starts a fresh run
      this.title("an explorable signaling game", "Signals of Compute Power");
      var stage = h("div", "ts-duel");
      var eagle = crit("eagle", "angry", 112, "the Eagle");
      var panda = crit("panda", "worried", 112, "the Panda");
      var mid = h("div", "ts-duel-mid");
      mid.appendChild(bubble("“Keep buying chips and I'll cut you off!”", "from-left"));
      mid.appendChild(pile(10));
      mid.appendChild(h("div", "ts-caption", "the chips that train AI"));
      stage.appendChild(eagle); stage.appendChild(mid); stage.appendChild(panda);
      this.body.appendChild(stage);
      var parade = h("div", "ts-parade");
      parade.appendChild(h("span", "ts-caption", "six neighbours are watching:"));
      TrustTable.ORDER.forEach(function(k, i){
        var f = crit(k, i % 2 ? "happy" : "neutral", 44);
        f.style.animationDelay = (i * .15) + "s";
        parade.appendChild(f);
      });
      this.body.appendChild(parade);
      this.say("The Eagle makes a threat. Is it <b>serious</b>, or is it <b>bluffing</b>? You can't read its mind. You can only watch <b>what it's willing to pay</b>.");
      this.next("play →");
    }
  };

  // ========================================================================
  // 2. YOU ARE THE PANDA
  // ========================================================================
  window.TSPanda = class TSPanda extends Scene {
    build(){
      TS.state.pandaChips = 10;
      this.title("chapter 1 · talk", "You are the Panda.");
      var row = h("div", "ts-face-off");
      var left = h("div", "ts-side row");
      left.appendChild(this.eagle = crit("eagle", "angry", 88, "the Eagle"));
      left.appendChild(bubble("“Stop buying chips abroad, or I cut you off. For good!”", "point-left"));
      var right = h("div", "ts-side row");
      right.appendChild(this.pile = pile(10));
      right.appendChild(this.panda = crit("panda", "worried", 88, "you"));
      row.appendChild(left); row.appendChild(right);
      this.body.appendChild(row);
      var choices = h("div", "ts-choices");
      var self = this;
      choices.appendChild(button("<b>Build your own</b><span>costs 3 chips now</span>", "ts-choice", function(){ self.pick("build"); }));
      choices.appendChild(button("<b>Keep buying</b><span>+2 if it's a bluff, −5 if it's real</span>", "ts-choice", function(){ self.pick("buy"); }));
      this.body.appendChild(this.choices = choices);
      this.say("The Eagle sells the tools that make chips. It says it will cut you off. What do you do?");
    }
    pick(choice){
      this.choices.querySelectorAll("button").forEach(function(b){ b.disabled = true; });
      var stamp = h("div", "ts-stamp bluff", "BLUFF");
      this.eagle.appendChild(stamp);
      mood(this.eagle, "happy");
      if(choice === "build"){
        TS.state.pandaChips = 7; setPile(this.pile, 7); floatText(this, this.pile, -3);
        mood(this.panda, "shocked"); sfx("bonk");
        this.say("You spent 3 chips on a factory you didn't need yet. <b>It was a bluff.</b> But a serious Eagle would have said <i>the exact same words</i>.");
      }else{
        TS.state.pandaChips = 12; setPile(this.pile, 12); floatText(this, this.pile, +2);
        mood(this.panda, "happy"); sfx("coin_get");
        this.say("Good call: <b>it was a bluff.</b> But you were lucky. A serious Eagle would have said <i>the exact same words</i>.");
      }
      var self = this;
      this.later(function(){
        self.choices.innerHTML = "";
        self.choices.appendChild(h("div", "ts-lesson", "Talk is free, so a bluffer can say it too. <b>Words alone can't prove a threat.</b>"));
        self.next("meet five more Eagles →");
      }, 1400);
    }
  };

  // ========================================================================
  // 3. FIVE EAGLES (guess: serious or bluffing?)
  // ========================================================================
  var EAGLES = [
    { key: "words",   move: "says it will cut you off.", cost: "costs it: nothing", truth: false,
      why: "Free to say. Bluffers say it too." },
    { key: "furnace", move: "throws 4 of its own chips into a furnace. Today.", cost: "costs it: 4 chips, gone for good", truth: true,
      why: "A bluffer won't burn chips for a threat it never means to carry out." },
    { key: "pledge",  move: "makes a pledge on live TV. If it gives up the threat, its own voters punish it.", cost: "costs it: nothing now, 7 chips if it gives up", truth: true,
      why: "Cheap only if you mean it. A bluffer would have to give up, and pay." },
    { key: "meter",   move: "promises to pay border inspectors 1 chip a month, from next month on.", cost: "costs it: nothing today, then 1 chip every month", truth: true,
      why: "Small, but every chip paid is gone for good. A bluffer won't agree to pay for months." },
    { key: "jar",     move: "locks 7 chips in a war chest. It gets them back only if it carries out the threat.", cost: "costs it: 7 chips now, back only if it follows through", truth: true,
      why: "A bluffer never follows through, so it never sees those chips again." }
  ];
  // props are 16x16 pixel sprites painted on a canvas (VT323 has no emoji)
  var PROP_PAL = { k: "#2a1a14", w: "#fffdf6", y: "#ffd84a", o: "#f08a24", r: "#d8483e", g: "#b9c3c9",
                   b: "#2d4f9e", n: "#8a5a34", c: "#4f9a45" };
  var PROPS = {
    words: ["................","..kkkkkkkkkkk...",".kwwwwwwwwwwwk..","kwwwwwwwwwwwwwk.","kwwwwwwwwwwwwwk.","kwwkkwwkkwwkkwk.","kwwkkwwkkwwkkwk.","kwwwwwwwwwwwwwk.","kwwwwwwwwwwwwwk.",".kwwwwwwwwwwwk..","..kkkwwkkkkkk...","....kwwk........","....kwk.........","....kk.........."],
    furnace: [".......r........","......rr........",".....rorr...r...","....rooor..rr...","...rooyoor.ror..","...royyyorroor..","..rooyyyyooyor..","..royywwyyyyor..","..roywwwwyyyor..","...rywwwwwyor...","kkkkkkkkkkkkkkkk","knnnknnnknnnknnk","kkkkkkkkkkkkkkkk","knknnnknnnknnnkk","kkkkkkkkkkkkkkkk"],
    pledge: ["................","..........kk....",".........kbk....","........kbbk....","..kkkkkkbbbk....","..kwwkbbbbbk.y..","..kwwkbbbbbk..y.","..kwwkbbbbbk.yy.","..kwwkbbbbbk..y.","..kkkkkbbbbk.y..","....kk..kbbk....","....kk...kbk....","...kkkk...kk...."],
    meter: [".....kkkkkk.....","...kkwwwwwwkk...","..kwwwwkwwwwwk..",".kwwwwwkwwwwwwk.",".kwwwwwkwwwwwwk.","kwwwwwwkwwwwwwwk","kwwwwwwkwwwwwwwk","kwwwwwwkkkkkwwwk","kwwwwwwwwwwwwwwk","kwwwwwwwwwwwwwwk",".kwwwwwwwwwwwwk.",".kwwwwwwwwwwwwk.","..kwwwwwwwwwwk..","...kkwwwwwwkk...",".....kkkkkk....."],
    jar: ["..kkkkkkkkkkkk..",".knnnnnnnnnnnnk.","knnnnnnnnnnnnnnk","knnnnnnnnnnnnnnk","kkkkkkkkkkkkkkkk","kyyknnnyynnnkyyk","kyyknnykkynnkyyk","kkkkkkykkykkkkkk","kyyknnnyynnnkyyk","knnknnnnnnnnknnk","knnknnnnnnnnknnk","kyyknnnnnnnnkyyk","kkkkkkkkkkkkkkkk"],
    flashlight: ["................","................","..........yyy...",".........yyyyy..","kkkkkkkkyyywyy..","kgggggkkyywwwy..","kgwgggkbkywwwy..","kgggggkbkywwwy..","kgggggkkyywwwy..","kkkkkkkkyyywyy..",".........yyyyy..","..........yyy..."]
  };
  function prop(key){
    var cv = document.createElement("canvas");
    cv.width = 16; cv.height = 16;
    cv.className = "ts-prop prop-" + key;
    var c = cv.getContext && cv.getContext("2d"), rows = PROPS[key] || [];
    var top = Math.floor((16 - rows.length) / 2);
    if(c) rows.forEach(function(row, y){
      for(var x = 0; x < row.length; x++){
        var col = PROP_PAL[row[x]];
        if(col){ c.fillStyle = col; c.fillRect(x, y + top, 1, 1); }
      }
    });
    cv.setAttribute("aria-hidden", "true");
    return cv;
  }

  window.TSFive = class TSFive extends Scene {
    build(){
      this.title("chapter 1 · talk", "Five Eagles. Who's serious?");
      this.i = 0; this.right = 0;
      var top = h("div", "ts-five-top");
      this.track = h("div", "ts-track");
      var self = this;
      EAGLES.forEach(function(e, k){
        var t = h("div", "ts-track-slot", "#" + (k + 1));
        self.track.appendChild(t);
      });
      top.appendChild(this.track);
      top.appendChild(this.pile = pile(TS.state.pandaChips || 10, { cls: "small" }));
      this.body.appendChild(top);
      this.card = h("div", "ts-eagle-card");
      this.body.appendChild(this.card);
      this.choices = h("div", "ts-choices");
      this.choices.appendChild(button("<b>Serious</b><span>build your own</span>", "ts-choice", function(){ self.guess(true); }));
      this.choices.appendChild(button("<b>Bluffing</b><span>keep buying</span>", "ts-choice", function(){ self.guess(false); }));
      this.body.appendChild(this.choices);
      this.show();
    }
    show(){
      var e = EAGLES[this.i];
      this.card.innerHTML = "";
      var fig = crit("eagle", "neutral", 80, "Eagle #" + (this.i + 1));
      this.fig = fig;
      var info = h("div", "ts-eagle-info");
      info.appendChild(prop(e.key));
      info.appendChild(h("p", "ts-move", "Eagle #" + (this.i + 1) + " " + e.move));
      info.appendChild(h("p", "ts-cost", e.cost));
      this.card.appendChild(fig); this.card.appendChild(info);
      this.track.children[this.i].classList.add("is-now");
      this.choices.querySelectorAll("button").forEach(function(b){ b.disabled = false; });
      this.say(this.i === 0 ? "Right guess: <b>+1 chip</b>. Wrong guess: <b>−1</b>. Watch what each Eagle <b>pays</b>." : "Eagle #" + (this.i + 1) + ". Serious, or bluffing?");
    }
    guess(serious){
      var e = EAGLES[this.i], ok = serious === e.truth, self = this;
      this.choices.querySelectorAll("button").forEach(function(b){ b.disabled = true; });
      if(ok) this.right++;
      TS.state.pandaChips += ok ? 1 : -1;
      setPile(this.pile, TS.state.pandaChips); floatText(this, this.pile, ok ? 1 : -1);
      sfx(ok ? "coin_get" : "bonk");
      this.fig.appendChild(h("div", "ts-stamp " + (e.truth ? "serious" : "bluff"), e.truth ? "SERIOUS" : "BLUFF"));
      mood(this.fig, e.truth ? "angry" : "happy");
      var slot = this.track.children[this.i];
      slot.classList.remove("is-now"); slot.classList.add(ok ? "is-right" : "is-wrong");
      slot.textContent = e.truth ? "real" : "bluff";
      this.say((ok ? "<b>Right!</b> " : "<b>Nope.</b> ") + e.why);
      this.i++;
      this.later(function(){
        if(self.i < EAGLES.length){ self.show(); return; }
        self.choices.innerHTML = "";
        self.say("You read <b>" + self.right + " of 5</b>. Notice: the serious ones all <b>risked a bill a bluffer wouldn't</b>.");
        self.next("who were they? →");
      }, 3400);
    }
  };

  // ========================================================================
  // 4. MEET THE EAGLES (flip the cards; only now name the tools)
  // ========================================================================
  var CAST = [
    { key: "words",   name: "Words",  line: "Talks big. Pays nothing.",                         term: "cheap talk" },
    { key: "furnace", name: "Furnace", line: "Pays up front. The chips are gone either way.",    term: "sunk cost" },
    { key: "pledge",  name: "Pledge", line: "Pays nothing today. Pays a lot if it gives up.", term: "tied hands" },
    { key: "meter",   name: "Meter", line: "Pays later, a chip every month. Paid chips never come back.", term: "installment cost" },
    { key: "jar",     name: "War chest",  line: "Pays now. Gets it back only if it follows through.", term: "reducible cost" }
  ];
  window.TSMeet = class TSMeet extends Scene {
    build(){
      this.title("chapter 1 · talk", "Meet the Eagles.");
      var grid = h("div", "ts-cast"), self = this, flipped = 0;
      CAST.forEach(function(c, k){
        var card = h("button", "ts-flip");
        card.type = "button";
        card.innerHTML = "<div class='front'></div><div class='back'></div>";
        card.firstChild.appendChild(h("div", "ts-flip-num", "Eagle #" + (k + 1)));
        card.firstChild.appendChild(prop(c.key));
        card.firstChild.appendChild(h("div", "ts-flip-tap", "tap to flip"));
        var back = card.lastChild;
        back.appendChild(crit("eagle", k === 0 ? "happy" : "angry", 44));
        back.appendChild(h("div", "ts-flip-name", c.name));
        back.appendChild(h("div", "ts-flip-line", c.line));
        back.appendChild(h("div", "ts-flip-term", "the books call it: <b>" + c.term + "</b>"));
        card.addEventListener("click", function(){
          if(card.classList.contains("is-flipped")) return;
          card.classList.add("is-flipped"); sfx("squeak", .35);
          if(++flipped === CAST.length) self.done();
        });
        grid.appendChild(card);
      });
      this.body.appendChild(grid);
      this.say("Tap each Eagle to see who it really was.");
    }
    done(){
      this.say("One rule sorts them all: <b>a signal convinces only if a bluffer wouldn't pay for it.</b>");
      this.next("see why it works →");
    }
  };

  // ========================================================================
  // 5. THE BEAN JAR (Bayes, without the formula)
  // ========================================================================
  var JAR = {
    words:   { label: "Words",       serious: 10, bluff: 10 },
    meter:   { label: "Meter",       serious: 7,  bluff: 3 },
    pledge:  { label: "Pledge",      serious: 8,  bluff: 2 },
    jar:     { label: "War chest",   serious: 9,  bluff: 1 },
    furnace: { label: "Furnace",     serious: 7,  bluff: 1 }
  };
  window.TSJar = class TSJar extends Scene {
    build(){
      this.title("chapter 1 · talk", "Inside the Panda's head.");
      var wrap = h("div", "ts-jar-wrap");
      var jar = h("div", "ts-jar"), self = this;
      this.beans = [];
      for(var i = 0; i < 20; i++){
        var b = h("i", "ts-bean " + (i % 2 ? "bluff" : "serious"));
        b.dataset.kind = i % 2 ? "bluff" : "serious";
        b.dataset.rank = String(Math.floor(i / 2));
        jar.appendChild(b); this.beans.push(b);
      }
      var side = h("div", "ts-jar-side");
      side.appendChild(h("div", "ts-legend", "<i class='ts-bean serious'></i> a serious Eagle &nbsp; <i class='ts-bean bluff'></i> a bluffer"));
      this.readout = h("div", "ts-readout", "Every Eagle the Panda <i>might</i> be facing: 10 serious, 10 bluffing.");
      this.meter = h("div", "ts-belief", "<div class='fill'></div><span>50% sure it's serious</span>");
      side.appendChild(this.readout); side.appendChild(this.meter);
      var sig = h("div", "ts-sig-row"); this.tried = {};
      Object.keys(JAR).forEach(function(k){
        sig.appendChild(button(JAR[k].label, "ghost ts-sig", function(){ self.send(k, this); }));
      });
      side.appendChild(h("div", "ts-caption", "the Eagle sends:"));
      side.appendChild(sig);
      var math = h("details", "ts-math");
      math.innerHTML = "<summary>show the maths</summary><p data-role='m'>Pick a signal first.</p>";
      side.appendChild(math); this.math = math.querySelector("[data-role=m]");
      wrap.appendChild(jar); wrap.appendChild(side);
      this.body.appendChild(wrap);
      this.setBelief(.5);
      this.say("Each bean is an Eagle the Panda might be facing. Pick a signal: <b>the beans that would never send it fall out.</b>");
    }
    setBelief(p){
      this.meter.firstChild.style.width = Math.round(p * 100) + "%";
      this.meter.lastChild.textContent = Math.round(p * 100) + "% sure it's serious";
    }
    send(k, btn){
      var j = JAR[k];
      this.dom.querySelectorAll(".ts-sig").forEach(function(b){ b.classList.remove("is-on"); });
      btn.classList.add("is-on");
      this.beans.forEach(function(b){
        var keep = +b.dataset.rank < (b.dataset.kind === "serious" ? j.serious : j.bluff);
        b.classList.toggle("gone", !keep);
      });
      var p = j.serious / (j.serious + j.bluff);
      this.setBelief(p);
      sfx(p > .75 ? "coin_get" : "thump", .35);
      this.readout.innerHTML = "<b>" + j.label + "</b>: " + plural(j.serious, "serious Eagle").replace("Eagle", "Eagle") + " and " + plural(j.bluff, "bluffer") + " would send it.";
      this.math.innerHTML = "P(serious | " + j.label.toLowerCase() + ") = " + j.serious + " ÷ (" + j.serious + " + " + j.bluff + ") = <b>" + Math.round(p * 100) + "%</b>. That's Bayes' rule: count only the Eagles who would send this signal.";
      this.tried[k] = true;
      var n = Object.keys(this.tried).length;
      if(k === "words") this.say("Everyone talks, so no bean falls out: <b>still 50%</b>. (Later, when serious Eagles can pick louder signals, talk alone even looks <b>suspicious</b>.)");
      else if(k === "jar") this.say("A serious Eagle gets its chips back; a bluffer just loses them. So almost every bluffer falls out.");
      else this.say("Most bluffers fall out, but not all: a <b>semi separating</b> signal. That's what a costly signal does." + (n < 2 ? " Try another signal." : ""));
      if(n >= 1 && !this.nav.firstChild) this.next("now you're the Eagle →");
    }
  };

  // ========================================================================
  // 6. YOU ARE THE EAGLE, WITH A SECRET (separating vs pooling)
  // ========================================================================
  window.TSSecret = class TSSecret extends Scene {
    build(){
      this.title("chapter 2 · cost", "Now you're the Eagle, with a secret.");
      this.bar = 7; this.step = 0; this.results = {};
      var row = h("div", "ts-face-off");
      var left = h("div", "ts-side");
      left.appendChild(this.coin = h("div", "ts-coin", "?"));
      var er = h("div", "ts-side row");
      er.appendChild(this.eagle = crit("eagle", "neutral", 88, "you"));
      er.appendChild(this.pile = pile(10));
      left.appendChild(er);
      var right = h("div", "ts-side row");
      right.appendChild(this.pbub = bubble("“I'll stop only if you burn <b>" + this.bar + "</b> chips or more.”", "point-right"));
      right.appendChild(this.panda = crit("panda", "neutral", 88, "the Panda"));
      row.appendChild(left); row.appendChild(right);
      this.body.appendChild(row);
      this.ctrl = h("div", "ts-ctrl");
      this.body.appendChild(this.ctrl);
      this.play("bluff");
    }
    play(type){
      var self = this;
      this.type = type; this.prize = type === "bluff" ? 6 : 10;
      setPile(this.pile, 10, true);
      this.coin.textContent = "?"; this.coin.className = "ts-coin spinning";
      mood(this.eagle, "neutral"); mood(this.panda, "neutral");
      this.ctrl.innerHTML = "";
      this.say("Flipping a coin to decide who you secretly are…");
      this.later(function(){
        self.coin.className = "ts-coin " + type;
        self.coin.textContent = type === "bluff" ? "BLUFFING" : "SERIOUS";
        sfx("thump", .4);
        self.say(type === "bluff"
          ? "You're <b>bluffing</b>: cutting the Panda off would hurt your own chip firms. Scare it anyway and you win <b>6 chips</b>. How many will you burn?"
          : "Now you're <b>serious</b>: the cut-off is ready to go. Scare the Panda and you win <b>10 chips</b>. How many will you burn?");
        var slider = h("div", "ts-slider");
        slider.innerHTML = "<label>burn <b data-role='v'>0</b> chips</label><input type='range' min='0' max='10' step='1' value='0'>";
        var input = slider.querySelector("input"), v = slider.querySelector("[data-role=v]");
        input.addEventListener("input", function(){ v.textContent = input.value; });
        self.ctrl.appendChild(slider);
        self.ctrl.appendChild(button("burn & send", "", function(){ self.burn(+input.value); }));
      }, 900);
    }
    burn(n){
      var self = this, believed = n >= this.bar, net = (believed ? this.prize : 0) - n;
      this.ctrl.innerHTML = "";
      this.results[this.type] = { burn: n, net: net };
      setPile(this.pile, 10 - n);
      if(n) sfx("coin_insert", .4);
      this.later(function(){
        if(believed){ mood(self.panda, "worried"); setPile(self.pile, 10 + net); fly(self, self.panda, self.pile, self.prize); sfx("coin_get"); }
        else { mood(self.panda, "happy"); sfx("bonk", .4); }
        var best = self.type === "bluff" ? "Best for a bluffer: burn <b>0</b>. Faking it costs more than it wins." : "Best when serious: burn exactly <b>" + self.bar + "</b>.";
        self.say((believed ? "The Panda gave in. " : "The Panda didn't believe you. ") + "Net: <b>" + signed(net) + "</b> (now " + plural(10 + net, "chip") + "). " + best);
        if(self.type === "bluff") self.ctrl.appendChild(button("flip again →", "", function(){ self.play("serious"); }));
        else self.summary();
      }, 600);
    }
    summary(){
      var self = this;
      var t = h("div", "ts-mini");
      t.innerHTML =
        "<div><b>Bluffer</b>: burning " + this.bar + " to win 6 = <b>−1</b>. Not worth it.</div>" +
        "<div><b>Serious</b>: burning " + this.bar + " to win 10 = <b>+3</b>. Worth it.</div>";
      this.ctrl.appendChild(t);
      this.ctrl.appendChild(button("what if the Panda asked for just 3?", "", function(){
        self.ctrl.innerHTML = "";
        self.pbub.innerHTML = "“OK, I'll stop for <b>3</b>.”";
        var t2 = h("div", "ts-mini");
        t2.innerHTML = "<div><b>Bluffer</b>: burn 3, win 6 = <b>+3</b>. Worth it now!</div><div><b>Serious</b>: burn 3, win 10 = <b>+7</b>.</div>";
        self.ctrl.appendChild(t2);
        self.say("Now <b>everyone</b> burns 3, so the burn tells the Panda nothing. That's called <b>pooling</b>. A signal works only when it costs more than a bluffer could win.");
        self.next("burn, pledge, or lock? →");
      }));
      this.say("Only a serious Eagle can afford a burn of " + this.bar + ". So the burn <b>separates</b> the serious from the bluffers. The Panda can trust it.");
    }
  };

  // ========================================================================
  // 7. BURN OR SWEAR? (Fearon: sinking costs vs tying hands)
  // ========================================================================
  window.TSFearon = class TSFearon extends Scene {
    build(){
      var self = this;
      this.title("chapter 2 · cost", "Burn, or pledge?");
      var row = h("div", "ts-two");
      this.optA = h("div", "ts-opt");
      this.optA.appendChild(prop("furnace"));
      this.optA.appendChild(h("div", "ts-opt-t", "Burn 7 chips"));
      this.optA.appendChild(h("div", "ts-opt-s", "Pay now. Gone either way."));
      this.optA.appendChild(button("burn", "", function(){ self.pick("burn"); }));
      this.optB = h("div", "ts-opt");
      this.optB.appendChild(prop("pledge"));
      this.optB.appendChild(h("div", "ts-opt-t", "Pledge on TV"));
      this.optB.appendChild(h("div", "ts-opt-s", "Free now. Lose 7 if you give up."));
      this.optB.appendChild(button("pledge", "", function(){ self.pick("swear"); }));
      row.appendChild(this.optA);
      var mid = h("div", "ts-side"); mid.appendChild(this.eagle = crit("eagle", "angry", 96, "you (serious)")); mid.appendChild(this.pile = pile(10));
      row.appendChild(mid);
      row.appendChild(this.optB);
      this.body.appendChild(this.row = row);
      this.ctrl = h("div", "ts-ctrl");
      this.body.appendChild(this.ctrl);
      this.say("You're serious this time. The Panda will believe either signal. If it gives in, you win <b>10</b>. Which do you send?");
    }
    pick(which){
      var self = this;
      this.dom.querySelectorAll(".ts-opt button").forEach(function(b){ b.disabled = true; });
      (which === "burn" ? this.optA : this.optB).classList.add("is-picked");
      var net = which === "burn" ? 3 : 10;
      setPile(this.pile, 10 + net); floatText(this, this.pile, net); sfx("coin_get");
      this.say("The Panda gave in. " + (which === "burn"
        ? "You won 10 but burned 7: <b>+3</b>. Pledging would have given you <b>+10</b>: same message, no bill."
        : "You paid nothing: <b>+10</b>. Burning would have left you with just <b>+3</b>. Same message, smaller bill."));
      this.ctrl.appendChild(button("but what if the Panda doesn't give in?", "ghost", function(){ self.twist(); }));
    }
    twist(){
      this.ctrl.innerHTML = "";
      this.row.style.display = "none";
      mood(this.eagle, "worried");
      var t = h("table", "ts-table2");
      t.innerHTML =
        "<tr><th></th><th>Panda gives in</th><th>Panda refuses</th></tr>" +
        "<tr><th>Burn</th><td>+3</td><td>−7, but you're <b>free</b> to walk away</td></tr>" +
        "<tr><th>Pledge</th><td>+10</td><td><b>trapped</b>: carry out the cut-off, or lose 7</td></tr>";
      this.ctrl.appendChild(t);
      this.say("A pledge is cheap <b>until it's tested</b>, then it's a trap. Burned chips are gone, but never trap you. That's <b>Fearon</b>'s choice: tie your hands, or sink costs.");
      this.next("the Panda says no →");
    }
  };

  // ========================================================================
  // 7b. THE PANDA SAYS NO (play the bill: before or after, and does
  //     backing down change it? Quek's war chest = reducible cost)
  // ========================================================================
  // CUT is what carrying out the cut-off costs you; a bluffer's own chip
  // firms get hurt, a serious Eagle was ready for it.
  // CUT: what carrying out costs. FACE: what giving up costs a resolved Eagle
  // on top (it really wanted the cut-off), so serious means "would carry out".
  var CUT = { serious: 0, bluff: 8 };
  var FACE = { serious: 2, bluff: 0 };
  var BILLS = {
    burn:  { prop: "furnace", t: "Burn 7",     s: "Pay 7 now. Gone whatever happens.",             now: 7, refund: 0, back: 0 },
    swear: { prop: "pledge",  t: "Pledge on TV", s: "Pay nothing now. Lose 7 only if you give up.", now: 0, refund: 0, back: 7 },
    chest: { prop: "jar",     t: "War chest",   s: "Lock 7 now. Get them back if you follow through.", now: 7, refund: 7, back: 0 }
  };
  function billCost(sig, type, act){
    var b = BILLS[sig];
    return act === "carry" ? b.now - b.refund + CUT[type] : b.now + b.back + FACE[type];
  }
  // one note per type, signal and button pressed, so the text always matches the move
  var REFUND_NOTE = {
    serious: {
      carry: {
        burn:  "The 7 were gone before the Panda answered. You meant it, so carrying it out cost nothing more.",
        swear: "Free up front, and carrying it out cost you nothing. <b>A pledge is cheap for the serious.</b>",
        chest: "You followed through, so the chest paid you back. Total cost: nothing."
      },
      walk: {
        burn:  "The 7 stay burned, and you lost the cut-off you wanted. Giving up never made sense.",
        swear: "Your voters take 7 on top. A serious Eagle that pledged has every reason to carry it out.",
        chest: "The chest keeps your 7, and you lost the cut-off you wanted. Following through was free."
      }
    },
    bluff: {
      carry: {
        burn:  "The 7 were already gone, and the cut-off hurt your own firms too. A burn bills everyone alike.",
        swear: "The trap: carrying out costs 8, giving up costs 7. A bluffer loses either way, so <b>a bluffer almost never pledges</b>.",
        chest: "You got the 7 back, but the cut-off hurt your own firms (8). The chest only pays off if you wanted the cut-off."
      },
      walk: {
        burn:  "The same 7 a serious Eagle pays. A burn bills everyone alike, before anyone answers.",
        swear: "The trap: giving up costs 7, carrying out costs 8. A bluffer loses either way, so <b>a bluffer almost never pledges</b>.",
        chest: "You walk away, so the chest keeps your 7. <b>Bluffers never collect.</b>"
      }
    }
  };
  window.TSRefund = class TSRefund extends Scene {
    static get cls(){ return "ts-refund"; }
    build(){
      var self = this;
      this.title("chapter 2 · cost", "Burn, pledge, or lock?");
      this.type = "serious"; this.done = { serious: 0, bluff: 0 };
      var top = h("div", "ts-face-off ts-refund-top");
      var er = h("div", "ts-side row");
      er.appendChild(this.eagle = crit("eagle", "angry", 64, "you"));
      er.appendChild(this.pile = pile(10, { cls: "small" }));
      er.appendChild(this.who = h("div", "ts-coin serious", "SERIOUS"));
      var pr = h("div", "ts-side row");
      pr.appendChild(this.pbub = bubble("“Go on. Show me.”", "point-right"));
      pr.appendChild(this.panda = crit("panda", "neutral", 64, "the Panda"));
      top.appendChild(er); top.appendChild(pr);
      this.body.appendChild(top);
      this.opts = h("div", "ts-two ts-three");
      Object.keys(BILLS).forEach(function(k){
        var b = BILLS[k], o = h("div", "ts-opt");
        o.appendChild(prop(b.prop));
        o.appendChild(h("div", "ts-opt-t", b.t));
        o.appendChild(h("div", "ts-opt-s", b.s));
        o.appendChild(button("send", "", function(){ self.pick(k, o); }));
        self.opts.appendChild(o);
      });
      this.body.appendChild(this.opts);
      this.ctrl = h("div", "ts-ctrl");
      this.body.appendChild(this.ctrl);
      this.say("Three louder signals. If the Panda gives in, a pledge costs you <b>nothing at all</b>. But this time the Panda <b>refuses</b>. You're <b>serious</b>: pick one and see <b>when</b> you pay.");
    }
    reset(type){
      this.type = type;
      this.who.className = "ts-coin " + type;
      this.who.textContent = type === "bluff" ? "BLUFFING" : "SERIOUS";
      mood(this.eagle, type === "bluff" ? "neutral" : "angry"); mood(this.panda, "neutral");
      this.pbub.innerHTML = "“Go on. Show me.”";
      setPile(this.pile, 10, true);
      this.opts.style.display = "";
      this.opts.querySelectorAll(".ts-opt").forEach(function(o){ o.classList.remove("is-picked"); });
      this.opts.querySelectorAll("button").forEach(function(b){ b.disabled = false; });
      this.ctrl.innerHTML = "";
      this.say(type === "bluff"
        ? "Now you're <b>bluffing</b>: a real cut-off would hurt your own chip firms, so carrying it out costs you <b>8</b>. Pick a signal."
        : "You're <b>serious</b>: you're ready, so carrying out the cut-off costs you nothing, and giving up would cost you <b>2</b> more. Pick a signal.");
    }
    pick(sig, card){
      var self = this, b = BILLS[sig], type = this.type;
      this.opts.querySelectorAll("button").forEach(function(x){ x.disabled = true; });
      card.classList.add("is-picked");
      if(b.now){ setPile(this.pile, 10 - b.now); floatText(this, this.pile, -b.now); sfx("coin_insert", .4); }
      this.say(b.now ? "Bill <b>before</b> the Panda answers: <b>" + b.now + " chips</b>." : "Bill before the Panda answers: <b>nothing</b>. So far.");
      this.later(function(){
        self.pbub.innerHTML = "“Not scared. Do it, then.”";
        mood(self.panda, "angry"); sfx("thump", .4);
        var walkWhy = (sig === "burn" ? "the 7 stay burned" : sig === "swear" ? "your voters take 7" : "the chest keeps your 7") + (FACE[type] ? ", and you lose the cut-off you wanted (2)" : "");
        var carryWhy = (CUT[type] ? "the cut-off costs you " + CUT[type] : "the cut-off costs you nothing") + (sig === "chest" ? ", and you get the 7 back" : "");
        self.ctrl.innerHTML = "";
        self.ctrl.appendChild(button("<b>carry it out</b><span>" + carryWhy + "</span>", "ts-choice", function(){ self.act(sig, "carry"); }));
        self.ctrl.appendChild(button("<b>give up</b><span>" + walkWhy + "</span>", "ts-choice", function(){ self.act(sig, "walk"); }));
      }, 900);
    }
    act(sig, how){
      var self = this, type = this.type;
      var cost = billCost(sig, type, how), other = billCost(sig, type, how === "carry" ? "walk" : "carry");
      this.ctrl.innerHTML = "";
      setPile(this.pile, 10 - cost);
      if(how === "carry" && BILLS[sig].refund){ fly(this, this.panda, this.pile, BILLS[sig].refund); sfx("coin_get"); }
      else sfx(cost > 6 ? "bonk" : "thump", .4);
      mood(this.eagle, cost > 6 ? "worried" : "happy");
      this.done[type]++;
      this.say("Total bill: <b>" + plural(cost, "chip") + "</b> (the other choice: " + other + "). " + REFUND_NOTE[type][how][sig]);
      this.ctrl.appendChild(button("try another signal", "ghost", function(){ self.reset(type); }));
      if(this.done.serious && this.done.bluff) this.ctrl.appendChild(button("compare all three →", "", function(){ self.summary(); }));
      else this.ctrl.appendChild(button(type === "serious" ? "now try it bluffing →" : "back to serious →", "", function(){ self.reset(type === "serious" ? "bluff" : "serious"); }));
    }
    summary(){
      this.opts.style.display = "none";
      this.ctrl.innerHTML = "";
      // each type's cheaper reply, so the table says which move it is
      function best(sig, type){
        var c = billCost(sig, type, "carry"), w = billCost(sig, type, "walk");
        return c <= w ? c + " <small>(carries it out)</small>" : w + " <small>(gives up)</small>";
      }
      var t = h("table", "ts-table2");
      t.innerHTML =
        "<tr><th></th><th>when you pay</th><th>serious: lowest cost</th><th>bluffer: lowest cost</th></tr>" +
        "<tr><th>Burn</th><td>before, whatever happens</td><td>" + best("burn", "serious") + "</td><td>" + best("burn", "bluff") + "</td></tr>" +
        "<tr><th>Pledge</th><td>after, only if you give up</td><td>" + best("swear", "serious") + "</td><td>" + best("swear", "bluff") + "</td></tr>" +
        "<tr><th>War chest</th><td>before, refunded if you follow through</td><td>" + best("chest", "serious") + "</td><td>" + best("chest", "bluff") + "</td></tr>";
      this.ctrl.appendChild(t);
      mood(this.eagle, "neutral"); mood(this.panda, "worried");
      this.say("A burn bills everyone the same. The pledge and the chest are cheap <b>if you mean it</b> and costly <b>if you bluff</b>. Two questions sort them: <b>when</b> do you pay, and does <b>giving up</b> change the bill?");
      this.next("sort the bills →");
    }
  };

  // ========================================================================
  // 7c. SORT THE BILLS (Quek's 2x2: ex ante / ex post x contingent or not)
  // ========================================================================
  var SORT = [
    { key: "furnace", name: "Furnace",   r: 0, c: 1, lock: "Paid now. Gone whatever you do.",              term: "sunk cost" },
    { key: "jar",     name: "War chest", r: 0, c: 0, lock: "Paid now. Comes back if you follow through.",  term: "reducible cost" },
    { key: "pledge",  name: "Pledge",    r: 1, c: 0, lock: "Free now. Costs you only if you give up.",   term: "tied hands" },
    { key: "meter",   name: "Meter",     r: 1, c: 1, lock: "Paid later, bit by bit. Gone whatever you do.", term: "installment cost" }
  ];
  window.TSMap = class TSMap extends Scene {
    build(){
      var self = this;
      this.title("chapter 2 · cost", "Every bill has two questions.");
      this.sel = null; this.placed = 0;
      var wrap = h("div", "ts-map");
      this.tray = h("div", "ts-map-tray");
      SORT.forEach(function(s){
        var b = button("", "ghost ts-map-bill", function(){ self.select(s, b); });
        b.appendChild(prop(s.key)); b.appendChild(h("span", "", s.name));
        b.draggable = true;
        b.addEventListener("dragstart", function(ev){ self.select(s, b); if(ev.dataTransfer) ev.dataTransfer.setData("text/plain", s.key); });
        s.btn = b;
        self.tray.appendChild(b);
      });
      var grid = h("div", "ts-map-grid");
      grid.appendChild(h("div", "ts-map-corner"));
      this.colHead = [h("div", "ts-map-col", "<span>giving up <b>changes</b> it</span>"), h("div", "ts-map-col", "<span><b>same</b> bill, no matter what</span>")];
      this.colHead.forEach(function(c){ grid.appendChild(c); });
      this.rowHead = []; this.cells = [];
      ["pay <b>now</b>", "pay <b>later</b>"].forEach(function(lbl, r){
        var rh = h("div", "ts-map-row", "<span>" + lbl + "</span>"); self.rowHead.push(rh); grid.appendChild(rh);
        [0, 1].forEach(function(c){
          var cell = h("div", "ts-map-cell", "<span class='ts-map-q'>?</span>");
          cell.addEventListener("click", function(){ self.drop(r, c, cell); });
          cell.addEventListener("dragover", function(ev){ ev.preventDefault(); });
          cell.addEventListener("drop", function(ev){ ev.preventDefault(); self.drop(r, c, cell); });
          self.cells.push(cell); grid.appendChild(cell);
        });
      });
      wrap.appendChild(this.tray); wrap.appendChild(grid);
      this.body.appendChild(wrap);
      this.say("Tap a bill, then tap its box (or drag it). <b>When</b> does it cost you? And does <b>giving up</b> change the price?");
    }
    select(s, b){
      if(s.done) return;
      this.tray.querySelectorAll(".ts-map-bill").forEach(function(x){ x.classList.remove("is-on"); });
      b.classList.add("is-on"); this.sel = s;
    }
    drop(r, c, cell){
      var s = this.sel;
      if(!s || cell.classList.contains("is-full")) return;
      if(s.r !== r || s.c !== c){
        cell.classList.remove("is-wrong"); void cell.offsetWidth; cell.classList.add("is-wrong");
        sfx("bonk", .35);
        this.say(s.r !== r
          ? "Not quite. Think about <b>when</b>: does the " + s.name.toLowerCase() + " cost you before the Panda answers, or after?"
          : s.key === "meter" ? "Not quite. You can stop paying, but chips <b>already paid</b> stay paid, whatever you do next. So giving up doesn't change the bill you've run up."
          : "Not quite. Think about <b>giving up</b>: would it change what the " + s.name.toLowerCase() + " costs you?");
        return;
      }
      s.done = true; this.sel = null;
      s.btn.classList.remove("is-on"); s.btn.disabled = true; s.btn.classList.add("is-used");
      cell.innerHTML = "";
      cell.classList.add("is-full");
      cell.appendChild(prop(s.key));
      var txt = h("div", "ts-map-txt");
      txt.appendChild(h("div", "ts-map-name", s.name));
      txt.appendChild(h("div", "ts-map-lock", s.lock));
      txt.appendChild(s.termEl = h("div", "ts-map-term", ""));
      cell.appendChild(txt);
      sfx("coin_get", .35);
      this.say("<b>" + s.name + ":</b> " + s.lock);
      if(++this.placed === SORT.length) this.later(this.reveal.bind(this), 900);
    }
    reveal(){
      var R = ["ex ante", "ex post"], C = ["contingent", "non contingent"];
      this.rowHead.forEach(function(e, i){ e.appendChild(h("div", "ts-map-book", R[i])); });
      this.colHead.forEach(function(e, i){ e.appendChild(h("div", "ts-map-book", C[i])); });
      SORT.forEach(function(s){ s.termEl.innerHTML = "<b>" + s.term + "</b>"; });
      this.tray.innerHTML = "";
      this.tray.appendChild(h("div", "ts-lesson ts-map-lesson", "Paying now shows the Panda something it can <b>count</b>. Paying later convinces only if a bluffer would <b>refuse the later bill</b>."));
      sfx("coin_get");
      this.say("Pay now or later: <b>ex ante</b> or <b>ex post</b>. Does giving up change the bill: <b>contingent</b> or not. Fearon found two of these boxes. <b>Quek</b> filled all four.");
      this.next("one more twist →");
    }
  };

  // ========================================================================
  // 8. TOO BELIEVABLE (credibility is not control)
  // ========================================================================
  var BACKFIRE = {
    loud:  { buys: [5, 3, 1, 0, 0], own: [1, 3, 5, 7, 9] },
    quiet: { buys: [5, 5, 4, 4, 4], own: [0, 1, 1, 2, 2] }
  };
  window.TSBackfire = class TSBackfire extends Scene {
    build(){
      var self = this;
      this.title("chapter 2 · cost", "Can a threat be too believable?");
      this.tried = {};
      var grid = h("div", "ts-backfire");
      grid.appendChild(this.eagle = crit("eagle", "angry", 80, "you"));
      var rows = h("div", "ts-bf-rows");
      rows.appendChild(h("div", "ts-bf-label", "the Panda <b>buys from you</b>"));
      rows.appendChild(this.rowBuy = h("div", "ts-bf-row"));
      rows.appendChild(h("div", "ts-bf-label", "the Panda <b>makes its own</b>"));
      rows.appendChild(this.rowOwn = h("div", "ts-bf-row own"));
      grid.appendChild(rows);
      grid.appendChild(this.panda = crit("panda", "worried", 80, "the Panda"));
      this.body.appendChild(grid);
      this.ctrl = h("div", "ts-choices");
      this.ctrl.appendChild(button("<b>Loud</b><span>make it 100% believable</span>", "ts-choice", function(){ self.run("loud"); }));
      this.ctrl.appendChild(button("<b>Quiet</b><span>keep the Panda guessing</span>", "ts-choice", function(){ self.run("quiet"); }));
      this.body.appendChild(this.ctrl);
      this.say("You're serious, and you can prove it. How loud should you be? Watch <b>five years</b>.");
    }
    run(kind){
      var self = this, d = BACKFIRE[kind];
      this.ctrl.querySelectorAll("button").forEach(function(b){ b.disabled = true; });
      this.rowBuy.innerHTML = ""; this.rowOwn.innerHTML = "";
      mood(this.panda, kind === "loud" ? "shocked" : "neutral");
      for(var y = 0; y < 5; y++){
        (function(y){
          self.later(function(){
            var a = h("div", "ts-bf-year"); a.appendChild(pile(d.buys[y], { cls: "small", label: "" })); a.appendChild(h("span", "", "year " + (y + 1)));
            var b = h("div", "ts-bf-year"); b.appendChild(pile(d.own[y], { cls: "small own", label: "" })); b.appendChild(h("span", "", "year " + (y + 1)));
            self.rowBuy.appendChild(a); self.rowOwn.appendChild(b);
            sfx("thump", .25);
            if(y === 4) self.finish(kind);
          }, 500 + y * 650);
        })(y);
      }
    }
    finish(kind){
      var self = this;
      this.tried[kind] = true;
      if(kind === "loud"){
        mood(this.panda, "happy"); mood(this.eagle, "worried");
        this.say("It worked… for two years. The Panda believed you so completely that it <b>built its own chips</b>. By year 5 it doesn't need you at all.");
      }else{
        mood(this.eagle, "neutral");
        this.say("The Panda keeps hedging its bets, so it keeps buying. You never scared it much, but you <b>never lost it either</b>.");
      }
      this.ctrl.innerHTML = "";
      var other = kind === "loud" ? "quiet" : "loud";
      if(!this.tried[other]) this.ctrl.appendChild(button("try " + other + " →", "ghost", function(){ self.ctrl.innerHTML = ""; self.run(other); }));
      else {
        this.later(function(){
          self.say("Loud: scared it for two years, then lost it for good. Quiet: never scared it, never lost it. <b>Being believed is not the same as being in control.</b>");
          self.next("to the table →");
        }, 2200);
      }
    }
  };

  // ========================================================================
  // 9. MEET THE NEIGHBOURS
  // ========================================================================
  window.TSNeighbours = class TSNeighbours extends Scene {
    build(){
      this.title("chapter 3 · the table", "Meet the neighbours.");
      var grid = h("div", "ts-hood");
      TrustTable.ORDER.forEach(function(k, i){
        var r = TrustTable.RULES[k], c = h("div", "ts-hood-card");
        c.appendChild(crit(k, i % 2 ? "happy" : "neutral", 56));
        var t = h("div", "ts-hood-text");
        t.appendChild(h("div", "ts-hood-name", r.name + " · <b>" + r.title + "</b>"));
        t.appendChild(h("div", "ts-hood-rule", r.rule));
        t.appendChild(h("div", "ts-hood-voice", "“" + r.voice + "”"));
        c.appendChild(t);
        grid.appendChild(c);
      });
      this.body.appendChild(grid);
      this.say("They make chips, chip tools and data centres. Each plays by <b>one rule</b>. Now you join their table.");
      this.next("join them →");
    }
  };

  // ========================================================================
  // 10 + 11. THE TABLE (config.flashlight: the verify chapter)
  // ========================================================================
  var SIG_HINT = {
    words: "The Eagle <b>just talks</b>. In the jar, talk told you nothing. Here, serious Eagles almost always pick something louder, so <b>talk alone is a bad sign</b>.",
    pledge: "The Eagle <b>makes a pledge on TV</b>. Bluffers almost never pledge.",
    furnace: "The Eagle <b>burns its own chips</b>."
  };
  window.TSTable = class TSTable extends Scene {
    build(){
      var self = this, flash = !!this.config.flashlight;
      this.flash = flash;
      this.rounds = flash ? 3 : 5;
      this.title(flash ? "chapter 4 · checking" : "chapter 3 · the table", flash ? "The flashlight." : "Your seat at the table.");
      var st = TS.state;
      if(!flash || !st.game){
        st.game = TrustTable.newGame({ seats: ["you"].concat(TrustTable.ORDER) });
        st.choices = [];
      }
      this.g = st.game;
      this.g.flashlight = flash ? .7 : 0;
      this.done = 0;

      // top: the Eagle's signal, the belief meter, the Panda
      var top = h("div", "ts-tbl-top");
      var eagleBox = h("div", "ts-tbl-giant");
      eagleBox.appendChild(this.eagle = crit("eagle", "neutral", 64, "the Eagle"));
      this.signalBox = h("div", "ts-tbl-signal");
      eagleBox.appendChild(this.signalBox);
      var meterBox = h("div", "ts-tbl-meter");
      meterBox.appendChild(h("div", "ts-caption", "chance it's serious:"));
      meterBox.appendChild(this.meter = h("div", "ts-belief", "<div class='fill'></div><span></span>"));
      this.roundTag = h("div", "ts-round");
      meterBox.appendChild(this.roundTag);
      var pandaBox = h("div", "ts-tbl-giant right");
      pandaBox.appendChild(h("div", "ts-tbl-signal panda", "<div>Open doors split <b>my 8 chips</b>.</div>"));
      pandaBox.appendChild(this.panda = crit("panda", "neutral", 64, "the Panda"));
      top.appendChild(eagleBox); top.appendChild(meterBox); top.appendChild(pandaBox);
      this.body.appendChild(top);

      // seats
      var seats = h("div", "ts-seats");
      this.seatEls = {};
      this.g.seats.forEach(function(s){
        var el = h("div", "ts-seat" + (s === "you" ? " is-you" : ""));
        el.appendChild(crit(s === "you" ? "bamboo" : s, "neutral", 44));
        el.appendChild(h("div", "ts-seat-name", s === "you" ? "Bamboo" : TrustTable.RULES[s].name));
        if(s === "you") el.appendChild(h("div", "ts-seat-title", "you"));
        if(s !== "you"){
          var R = TrustTable.RULES[s];
          el.appendChild(h("div", "ts-seat-title", R.title.replace("The ", "")));
          // inspectors don't exist before the flashlight: show only the first sentence
          var ruleText = flash ? R.rule : R.rule.split(". ")[0].replace(/\.?$/, ".");
          el.appendChild(h("div", "ts-seat-q", "?"));
          el.appendChild(el._rule = h("div", "ts-seat-rule", "<b>" + R.title + "</b><br>" + ruleText));
          el.classList.add("has-rule");
          el.addEventListener("click", function(ev){
            ev.stopPropagation();
            var open = el.classList.contains("show-rule");
            self.dom.querySelectorAll(".ts-seat.show-rule").forEach(function(x){ x.classList.remove("show-rule"); });
            if(!open) el.classList.add("show-rule");
          });
        }
        el.appendChild(el._card = h("div", "ts-seat-card", "?"));
        el.appendChild(el._gain = h("div", "ts-seat-gain"));
        el.appendChild(el._chips = h("div", "ts-seat-chips"));
        el._chips.textContent = self.g.chips[s] + " chips";
        seats.appendChild(el);
        self.seatEls[s] = el;
      });
      this.body.appendChild(seats);

      // hand
      this.hand = h("div", "ts-hand");
      this.body.appendChild(this.hand);
      // under the flashlight, checking replaces siding (it would only ever beat it)
      var keys = flash ? ["V", "H", "O"] : ["E", "H", "O"];
      var hint = {
        E: "serious: 15 shared, −1 · bluff: −1",
        H: "+2, whatever happens",
        O: flash ? "8 shared, −10 if caught (7 in 10)" : "8 shared, −10 if it's serious",
        V: "serious: 15 shared · bluff: +1"
      };
      keys.forEach(function(k){
        var c = TrustTable.CHOICES[k];
        var b = button("<b><i class='ts-ic ic-" + k + "'>" + c.icon + "</i> " + c.label + "</b><span>" + hint[k] + "</span>", "ts-choice ts-pick pick-" + k, function(){ self.pick(k); });
        self.hand.appendChild(b);
      });

      // any tap elsewhere closes an open rule card
      this.dom.addEventListener("click", function(){ self.closeRules(); });
      if(flash) this.intro(); else this.meet();
    }
    closeRules(){
      this.dom.querySelectorAll(".ts-seat.show-rule").forEach(function(x){ x.classList.remove("show-rule"); });
    }
    // the first table: say who you are before the first card
    meet(){
      var self = this;
      var o = h("div", "ts-overlay");
      var card = h("div", "ts-overlay-card");
      card.appendChild(crit("bamboo", "happy", 72, "you"));
      card.appendChild(h("p", "", "This time you're not a giant. You're <b>the Bamboo</b>: a small neighbour that needs chips from the Eagle <i>and</i> trade with the Panda."));
      card.appendChild(h("p", "", "You don't send signals. You <b>read</b> them, then pick a side each round. Everyone picks at once."));
      card.appendChild(h("p", "", "Your six neighbours each play by <b>one rule</b>. Tap any of them to read it."));
      card.appendChild(button("take my seat →", "", function(){ o.parentNode.removeChild(o); self.deal(); }));
      o.appendChild(card);
      this.dom.appendChild(o);
      this.say("Five rounds. Watch what the Eagle <b>pays</b>.");
    }
    intro(){
      var self = this;
      var o = h("div", "ts-overlay");
      var card = h("div", "ts-overlay-card");
      card.appendChild(prop("flashlight"));
      card.appendChild(h("p", "", "Guessing is hard. So the Eagle tries something new: <b>it pays to look</b>. Chip tracking, audits of data centres, logs of who rents what."));
      card.appendChild(h("p", "", "Open doors now get caught <b>7 times in 10</b>, bluff or not. New move: <b>Let them check</b>. It takes the place of siding with the Eagle."));
      card.appendChild(button("got it →", "", function(){ o.parentNode.removeChild(o); self.deal(); }));
      o.appendChild(card);
      this.dom.appendChild(o);
      this.say("Three more rounds, same table, same chips.");
    }
    deal(){
      var g = this.g, self = this;
      var d = TrustTable.deal(g);
      this.roundTag.textContent = "round " + (++this.done) + " of " + this.rounds + (this.flash ? " · flashlight on" : "");
      mood(this.eagle, "neutral"); mood(this.panda, "neutral");
      var stamp = this.eagle.querySelector(".ts-stamp"); if(stamp) stamp.remove();
      this.signalBox.innerHTML = "";
      this.signalBox.appendChild(prop(d.signal));
      this.signalBox.appendChild(h("span", "", TrustTable.SIGNALS[d.signal].label));
      this.meter.firstChild.style.width = Math.round(d.belief * 100) + "%";
      this.meter.lastChild.textContent = Math.round(d.belief * 100) + "%";
      Object.keys(this.seatEls).forEach(function(s){
        var c = self.seatEls[s]._card; c.className = "ts-seat-card"; c.textContent = "?";
        var gb = self.seatEls[s]._gain; if(gb){ gb.textContent = ""; gb.className = "ts-seat-gain"; }
        var ch = self.seatEls[s].querySelector(".critter"); if(ch && window.Critters) Critters.setMood(ch, "neutral");
      });
      this.hand.querySelectorAll("button").forEach(function(b){ b.disabled = false; });
      this.hand.classList.remove("is-locked");
      var base = SIG_HINT[d.signal] + " ";
      if(this.flash) base += "Signals matter less now: the flashlight does the looking. ";
      else if(this.done === 1) base += "Everyone picks at the same time. ";
      this.say(base + "<b>Your move.</b>");
    }
    pick(k){
      this.closeRules();
      var g = this.g, self = this;
      this.hand.querySelectorAll("button").forEach(function(b){ b.disabled = true; });
      this.hand.classList.add("is-locked");
      TS.state.choices.push(k);
      var picks = { you: k };
      TrustTable.ORDER.forEach(function(s){ picks[s] = TrustTable.botChoice(g, s); });
      var res = TrustTable.resolve(g, picks);
      // flip the seats one by one
      res.picks.forEach(function(p, i){
        self.later(function(){
          var el = self.seatEls[p.seat], c = TrustTable.CHOICES[p.choice];
          el._card.className = "ts-seat-card is-flipped card-" + p.choice;
          el._card.innerHTML = "<i class='ts-ic ic-" + p.choice + "'>" + c.icon + "</i> " + c.short;
          sfx("button" + (1 + i % 3), .25);
        }, 250 + i * 220);
      });
      var t = 250 + res.picks.length * 220 + 300;
      this.later(function(){
        self.eagle.appendChild(h("div", "ts-stamp " + (res.serious ? "serious" : "bluff"), res.serious ? "SERIOUS" : "BLUFF"));
        mood(self.eagle, res.serious ? "angry" : "happy");
        sfx("thump", .4);
      }, t);
      this.later(function(){
        res.picks.forEach(function(p){
          var el = self.seatEls[p.seat];
          el._chips.textContent = g.chips[p.seat] + " chips";
          floatText(self, el, p.gain);
          el._gain.textContent = signed(p.gain) + (p.caught ? " caught" : "");
          el._gain.className = "ts-seat-gain " + (p.gain > 0 ? "up" : p.gain < 0 ? "down" : "");
          if(p.caught) el._card.classList.add("is-caught");
          var ch = el.querySelector(".critter");
          if(ch && window.Critters) Critters.setMood(ch, p.gain >= 3 ? "happy" : p.gain < 0 ? "shocked" : "neutral");
        });
        var me = res.picks[0];
        sfx(me.gain >= 2 ? "coin_get" : me.gain < 0 ? "bonk" : "thump", .45);
        if(self.done < self.rounds){ self.say(self.verdict(res, me)); self.next("next round →", function(){ self.nav.innerHTML = ""; self.deal(); }); }
        else self.finish(self.verdict(res, me));
      }, t + 600);
    }
    verdict(res, me){
      var who = "<b class='ts-big " + (me.gain > 0 ? "up" : me.gain < 0 ? "down" : "") + "'>" + signed(me.gain) + "</b> " + (res.serious ? "It was <b>serious</b>." : "It was a <b>bluff</b>.");
      if(!res.serious && res.signal === "pledge") who += " It pledged while bluffing, so its own voters will make it pay.";
      var lab = TrustTable.CHOICES[me.choice].label;
      var mine = "You played <b>" + lab.charAt(0).toLowerCase() + lab.slice(1) + "</b>: " + me.why + ", <b>" + signed(me.gain) + "</b>.";
      var top = Math.max.apply(null, res.picks.map(function(p){ return p.gain; }));
      var tops = res.picks.filter(function(p){ return p.gain === top; }).map(function(p){ return p.seat === "you" ? "you" : TrustTable.RULES[p.seat].name; });
      var star = me.gain === top
        ? (tops.length > 1 ? " Top this round, tied with " + tops.filter(function(n){ return n !== "you"; }).join(", ") + "." : " Best move this round!")
        : " Best this round: " + tops.join(", ") + " (" + signed(top) + ").";
      return who + " " + mine + star;
    }
    finish(last){
      var g = this.g, self = this;
      var ranked = g.seats.slice().sort(function(a, b){ return g.chips[b] - g.chips[a]; });
      var place = ranked.indexOf("you") + 1;
      var lead = ranked[0] === "you" ? ranked[1] : ranked[0];
      var ord = ["1st", "2nd", "3rd", "4th", "5th", "6th", "7th"][place - 1];
      var line = "You finish <b>" + ord + "</b> with " + plural(g.chips.you, "chip") + ". " + (place === 1 ? "Top of the table!" : "Richest: " + TrustTable.RULES[ranked[0]].name + " (" + g.chips[ranked[0]] + ").");
      if(this.flash){
        var kom = g.chips.komodo;
        this.say(last + "<br>" + line + " Notice the Open Door (" + kom + ")? Checking did the job signals used to do: <b>once the Eagle could look, it didn't need to be believed as much.</b>");
        this.next("place your bets →");
      }else{
        this.say(last + "<br>" + line + " Next: the Eagle gets a new tool.");
        this.next("the flashlight →");
      }
      void lead; void self;
    }
  };

  // ========================================================================
  // 12. PLACE YOUR BETS
  // ========================================================================
  window.TSBets = class TSBets extends Scene {
    build(){
      var self = this;
      this.title("chapter 5 · the long run", "Place your bets.");
      var row = h("div", "ts-bets");
      this.cards = {};
      TrustTable.ORDER.forEach(function(k){
        var r = TrustTable.RULES[k];
        var b = h("button", "ts-bet"); b.type = "button";
        b.appendChild(crit(k, "neutral", 56));
        b.appendChild(h("div", "ts-bet-name", r.title));
        b.appendChild(b._bar = h("div", "ts-bar", "<div class='fill'></div>"));
        b.appendChild(b._n = h("div", "ts-bet-n", "10 chips"));
        b.addEventListener("click", function(){ self.bet(k); });
        row.appendChild(b); self.cards[k] = b;
      });
      this.body.appendChild(row);
      this.ctrl = h("div", "ts-ctrl");
      this.body.appendChild(this.ctrl);
      this.say("No you this time. The six neighbours play <b>10 rounds</b> on their own. <b>Who ends up richest?</b> Tap your bet.");
    }
    bet(k){
      if(this.picked) return;
      this.picked = k;
      var self = this;
      this.cards[k].classList.add("is-bet");
      this.dom.querySelectorAll(".ts-bet").forEach(function(b){ b.disabled = true; });
      var g = TrustTable.newGame();
      for(var r = 0; r < 10; r++){
        (function(r){
          self.later(function(){
            TrustTable.autoRound(g);
            self.show(g.chips);
            sfx("thump", .15);
            self.say("Round " + (r + 1) + " of 10: the Eagle was " + (g.last.serious ? "<b>serious</b>" : "<b>bluffing</b>") + ".");
            if(r === 9) self.end(g);
          }, 300 + r * 420);
        })(r);
      }
    }
    show(chips, avg){
      var max = Math.max.apply(null, TrustTable.ORDER.map(function(k){ return Math.max(1, chips[k]); }));
      var self = this;
      TrustTable.ORDER.forEach(function(k){
        var b = self.cards[k], v = chips[k];
        b._bar.firstChild.style.width = Math.max(0, Math.round(v / max * 100)) + "%";
        b._n.textContent = (avg ? "avg " : "") + (Math.round(v * 10) / 10) + " chips";
      });
    }
    end(g){
      var self = this;
      var top = Math.max.apply(null, TrustTable.ORDER.map(function(k){ return g.chips[k]; }));
      var winners = TrustTable.ORDER.filter(function(k){ return g.chips[k] === top; });
      winners.forEach(function(k){ self.cards[k].classList.add("is-win"); });
      var won = winners.indexOf(this.picked) >= 0;
      sfx(won ? "coin_get" : "bonk");
      this.say((won ? "<b>You called it!</b> " : "<b>Not this time.</b> ") + "Richest: " + winners.map(function(k){ return TrustTable.RULES[k].title; }).join(" and ") + ". But one game is luck. <b>What about 200?</b>");
      this.ctrl.appendChild(button("run 200 games", "", function(){
        self.ctrl.innerHTML = "";
        var tot = {}, N = 200;
        for(var i = 0; i < N; i++){
          var gg = TrustTable.newGame();
          for(var r = 0; r < 10; r++) TrustTable.autoRound(gg);
          TrustTable.ORDER.forEach(function(k){ tot[k] = (tot[k] || 0) + gg.chips[k]; });
        }
        TrustTable.ORDER.forEach(function(k){ tot[k] /= N; self.cards[k].classList.remove("is-win"); });
        self.show(tot, true);
        var best = TrustTable.ORDER.slice().sort(function(a, b){ return tot[b] - tot[a]; })[0];
        self.cards[best].classList.add("is-win");
        sfx("drumroll", .4);
        self.say("On average, <b>" + TrustTable.RULES[best].title + "</b> wins" + (best === "peacock" ? ": it reads what the Eagle <b>pays</b>, not what it says. The Loyalist and the Open Door win big some games and crash in others." : ". (Run it again: luck still matters.)"));
        self.next("play with the dials →");
      }));
    }
  };

  // ========================================================================
  // 13. THE PLAYGROUND (three dials)
  // ========================================================================
  var DIALS = [
    { key: "loudCost", label: "Burning chips is…", opts: [["low", "cheap"], ["mid", "normal"], ["high", "pricey"]], def: "mid" },
    { key: "flashlight", label: "The flashlight is…", opts: [[0, "off"], [.4, "dim"], [.8, "bright"]], def: 0 },
    { key: "prior", label: "Eagles who bluff:", opts: [[.8, "few"], [.5, "half"], [.2, "most"]], def: .5 }
  ];
  window.TSPlayground = class TSPlayground extends Scene {
    build(){
      var self = this;
      this.title("chapter 5 · the long run", "Place your bets.");
      this.opts = {};
      var wrap = h("div", "ts-play");
      var dials = h("div", "ts-dials");
      DIALS.forEach(function(d){
        self.opts[d.key] = d.def;
        var row = h("div", "ts-dial");
        row.appendChild(h("div", "ts-dial-label", d.label));
        var seg = h("div", "ts-seg");
        d.opts.forEach(function(o){
          var b = button(o[1], "ghost" + (o[0] === d.def ? " is-on" : ""), function(){
            seg.querySelectorAll("button").forEach(function(x){ x.classList.remove("is-on"); });
            b.classList.add("is-on");
            self.opts[d.key] = o[0];
            self.lastDial = d.key;
            self.run();
            if(!self.nav.firstChild) self.next("who were you? →");
          });
          seg.appendChild(b);
        });
        row.appendChild(seg);
        dials.appendChild(row);
      });
      var bars = h("div", "ts-bars");
      this.barEls = {};
      TrustTable.ORDER.forEach(function(k){
        var r = h("div", "ts-bar-row");
        r.appendChild(crit(k, "neutral", 30));
        r.appendChild(h("div", "ts-bar-name", TrustTable.RULES[k].title.replace("The ", "")));
        r.appendChild(r._bar = h("div", "ts-bar", "<div class='fill'></div>"));
        r.appendChild(r._n = h("div", "ts-bar-n", "?"));
        r.addEventListener("click", function(){ self.bet(k); });
        bars.appendChild(r); self.barEls[k] = r;
      });
      wrap.appendChild(dials); wrap.appendChild(bars);
      this.body.appendChild(wrap);
      this.wrap = wrap; wrap.classList.add("is-betting");
      this.say("No you this time. The six neighbours play <b>10 rounds</b>, again and again. <b>Who ends up richest on average?</b> Tap your bet.");
    }
    bet(k){
      if(this.picked) return;
      this.picked = k;
      this.wrap.classList.remove("is-betting");
      this.barEls[k].classList.add("is-bet");
      this.run();
      sfx(this.barEls[k].classList.contains("is-win") ? "coin_get" : "bonk");
    }
    run(){
      var o = this.opts, tot = {}, N = 300, self = this;
      for(var i = 0; i < N; i++){
        var g = TrustTable.newGame({ loudCost: o.loudCost, flashlight: o.flashlight, prior: o.prior });
        for(var r = 0; r < 10; r++) TrustTable.autoRound(g);
        TrustTable.ORDER.forEach(function(k){ tot[k] = (tot[k] || 0) + g.chips[k]; });
      }
      var lo = 0, hi = 1;
      TrustTable.ORDER.forEach(function(k){ tot[k] /= N; lo = Math.min(lo, tot[k]); hi = Math.max(hi, tot[k]); });
      var best = TrustTable.ORDER.slice().sort(function(a, b){ return tot[b] - tot[a]; })[0];
      var winners = TrustTable.ORDER.filter(function(k){ return tot[best] - tot[k] < .5; });
      TrustTable.ORDER.forEach(function(k){
        var r = self.barEls[k];
        r._bar.firstChild.style.width = Math.max(2, Math.round((tot[k] - lo) / (hi - lo) * 100)) + "%";
        r._n.textContent = Math.round(tot[k]);
        r.classList.toggle("is-win", winners.indexOf(k) >= 0);
      });
      // explain the dial that was just turned, never a different one
      var CAP = {
        loudCost: { low: "Cheap burns let bluffers copy serious Eagles (<b>pooling</b>), so reading the bill stops working and blind loyalty cashes in.",
                    mid: "Normal burns: most bluffers can't afford one, so the bill is worth reading.",
                    high: "Pricey burns: bluffers almost never burn (<b>separating</b>), so a burn is close to proof." },
        flashlight: { 0: "No flashlight: open doors get punished only when the Eagle really meant it.",
                      0.4: "A dim flashlight catches open doors by chance, whatever the Eagle meant. Checkers share the Eagle's reward.",
                      0.8: "A bright flashlight: open doors are usually caught, and checking pays whenever the Eagle is serious." },
        prior: { 0.8: "When most Eagles mean it, siding with the Eagle pays and open doors get burned.",
                 0.5: "Half the Eagles bluff: reading what each one pays matters most.",
                 0.2: "When most Eagles bluff, siding with them rarely pays, and <b>staying out</b> is hard to beat." }
      };
      var changed = DIALS.filter(function(d){ return o[d.key] !== d.def; }).length;
      var why = this.lastDial ? CAP[this.lastDial][o[this.lastDial]] : "Average chips after 10 rounds, over " + N + " games. Change one dial at a time.";
      if(this.lastDial && changed > 1) why += " (Other dials are turned too.)";
      var names = winners.map(function(k){ return TrustTable.RULES[k].title; });
      if(!this.lastDial){
        var won = winners.indexOf(this.picked) >= 0;
        why = (won ? "<b>You called it!</b> " : "<b>Not this time.</b> ") + (best === "peacock" ? "The Reader watches what the Eagle <b>pays</b>, not what it says. " : "") + "These are averages over " + N + " games. Now <b>turn a dial</b> and watch the winner change.";
      }
      this.say((names.length > 1 ? "Tied at the top: <b>" + names.join(", ") + "</b>. " : "Winner: <b>" + names[0] + "</b>. ") + why);
    }
  };

  // ========================================================================
  // 14. THE REVEAL: who you played like, and who everyone really was
  // ========================================================================
  window.TSReveal = class TSReveal extends Scene {
    build(){
      var self = this, choices = TS.state.choices || [];
      this.title("the reveal", "Who did you play like?");
      if(!choices.length){
        this.body.appendChild(h("p", "ts-lesson", "You haven't sat at the table yet."));
        this.say("Play a few rounds first, then come back.");
        this.next("to the table →", "ts_table");
        return;
      }
      var m = TrustTable.match(choices);
      var wrap = h("div", "ts-reveal");
      var left = h("div", "ts-rv-left");
      left.appendChild(h("div", "ts-caption", "your " + choices.length + " moves:"));
      var trail = h("div", "ts-trail");
      choices.forEach(function(c){ trail.appendChild(h("i", "ts-ic big ic-" + c, TrustTable.CHOICES[c].icon)); });
      left.appendChild(trail);
      ["E", "H", "O", "V"].forEach(function(k){
        var r = h("div", "ts-mix");
        r.appendChild(h("span", "", TrustTable.CHOICES[k].short));
        r.appendChild(h("div", "ts-bar ic-" + k, "<div class='fill' style='width:" + Math.round(m.mix[k] * 100) + "%'></div>"));
        r.appendChild(h("span", "", Math.round(m.mix[k] * 100) + "%"));
        left.appendChild(r);
      });
      var right = h("div", "ts-rv-right");
      var best = m.best, ros = window.SignalingState && SignalingState.ROSTER && SignalingState.ROSTER[best];
      var country = ros ? ros.postcard.country : best;
      var hd = h("div", "ts-rv-head"), hx = h("div", "ts-rv-hx");
      hd.appendChild(this.fig = crit(best, "happy", 72));
      hx.appendChild(h("div", "ts-rv-like", "You played like the <b>" + TrustTable.RULES[best].name + "</b>, " + TrustTable.RULES[best].title.replace("The", "the") + "."));
      hx.appendChild(this.cty = h("div", "ts-rv-country", "&nbsp;"));
      hd.appendChild(hx);
      right.appendChild(hd);
      var ev = h("ul", "ts-evidence");
      var items = (window.SignalingState && SignalingState.EVIDENCE && SignalingState.EVIDENCE[best]) || [];
      items.forEach(function(it){
        var li = h("li", "", "<b>" + it.date + "</b> " + it.text + " ");
        var a = h("a", "", "source"); a.href = it.src; a.target = "_blank"; a.rel = "noopener";
        li.appendChild(a); ev.appendChild(li);
      });
      ev.style.visibility = "hidden";
      right.appendChild(ev);
      wrap.appendChild(left); wrap.appendChild(right);
      this.body.appendChild(wrap);
      this.say("Each neighbour was a real country all along. Drumroll…");
      sfx("drumroll", .45);
      this.later(function(){
        self.cty.innerHTML = "…secretly <b>" + country + "</b>.";
        self.cty.classList.add("is-shown");
        ev.style.visibility = "visible";
        sfx("coin_get", .5);
        self.say("A match on <b>style</b>, not a verdict: these are real moves from 2023 to 2026. But you weren't a neighbour. <b>You were the Bamboo.</b>");
        self.next("who was the Bamboo? →");
        self.nav.appendChild(button("unmask everyone", "ghost", function(){ self.unmask(); }));
      }, 1500);
    }
    unmask(){
      var o = h("div", "ts-overlay"), card = h("div", "ts-overlay-card wide");
      var grid = h("div", "ts-unmask");
      TrustTable.ORDER.forEach(function(k){
        var ros = window.SignalingState && SignalingState.ROSTER[k];
        var c = h("div", "ts-unmask-card");
        c.appendChild(crit(k, "happy", 48));
        c.appendChild(h("div", "", "<b>" + TrustTable.RULES[k].name + "</b> = " + (ros ? ros.postcard.country : "?")));
        c.appendChild(h("div", "ts-hood-rule", TrustTable.RULES[k].rule));
        grid.appendChild(c);
      });
      card.appendChild(grid);
      card.appendChild(h("p", "ts-caption", "The rules are cartoons of each country's moves from 2023 to 2026, not predictions."));
      card.appendChild(button("close", "", function(){ o.parentNode.removeChild(o); }));
      o.appendChild(card);
      this.dom.appendChild(o);
      sfx("squeak", .4);
    }
  };

  // ========================================================================
  // 14b. WHO WAS THE BAMBOO? (the player's own seat: Vietnam)
  // ========================================================================
  // Vietnam calls its foreign policy "bamboo diplomacy". Evidence and the style
  // mix come from the research notes; every item carries its source link.
  var VIETNAM = {
    // research mix { hedge .35, own .25, eagle .20, panda .12, verify .08 },
    // folded onto the table's moves (hedge + own = middle, panda = open door)
    // counted from the tagged evidence below: 1 eagle, 1 middle + 5 builds own (= middle), 1 check
    style: { H: .75, E: .125, O: 0, V: .125 },
    quote: "“Strong roots, solid stems and flexible branches.”",
    quoteBy: "Nguyễn Phú Trọng, Dec 2021 (English translation)",
    src: "https://vietnamnet.vn/en/diplomacy-pillars-highlighted-at-national-conference-on-foreign-affairs-801332.html",
    // chronological; shown 5 per page. Every line was checked against a
    // second source (research_notes/Vietnam bamboo evidence.md).
    evidence: [
      { date: "Sep 2023", move: "E", text: "Lifts US ties to a Comprehensive Strategic Partnership; signs a chip memorandum.",
        src: "https://bidenwhitehouse.archives.gov/briefing-room/statements-releases/2023/09/10/fact-sheet-president-joseph-r-biden-and-general-secretary-nguyen-phu-trong-announce-the-u-s-vietnam-comprehensive-strategic-partnership" },
      { date: "Dec 2023", move: "H", text: "Three months later, hosts Xi Jinping: a “shared future” with China.",
        src: "https://tribune.com.pk/story/2449902/china-vietnam-hail-upgrade-of-ties-deals-on-rail-links-data" },
      { date: "Sep 2024", move: "B", text: "Sets a goal of 50,000 chip engineers and graduates by 2030.",
        src: "https://en.vietnamplus.vn/human-resources-development-programme-for-semiconductor-industry-approved-post296999.vnp" },
      { date: "Dec 2024", move: "B", text: "US firm Nvidia agrees to build AI centres with Vietnam's government and buys VinBrain.",
        src: "https://www.thestar.com.my/tech/tech-news/2024/12/05/nvidia-signs-ai-cooperation-agreement-with-vietnamese-government" },
      { date: "Oct 2025", move: "V", text: "Agrees a US trade framework that includes cooperation on export controls. Not yet final.",
        src: "https://ustr.gov/about/policy-offices/press-office/fact-sheets/2025/october/fact-sheet-united-states-and-viet-nam-reach-framework-agreement-reciprocal-fair-and-balanced-trade" },
      { date: "Dec 2025", move: "B", text: "Passes its own first AI law, 429 votes of 434.",
        src: "https://e.vnexpress.net/news/tech/vietnam-innovation/national-assembly-passes-first-ever-law-on-artificial-intelligence-4993094.html" },
      { date: "Jan 2026", move: "B", text: "Viettel breaks ground on Vietnam's first domestic chip plant.",
        src: "https://www.trendforce.com/news/2026/01/22/news-vietnam-breaks-ground-on-first-domestic-chip-plant-reportedly-aims-trial-production-by-2027/" },
      { date: "Feb 2026", move: "B", text: "Viettel switches on Vietnam's first Nvidia DGX B200 supercomputer.",
        src: "https://english.vov.vn/en/society/viettel-launches-vietnams-first-nvidia-dgx-b200-supercomputer-for-ai-development-post1267372.vov" },
      { date: "Sep 2026", text: "A watchdog traces smuggled Nvidia chips through Vietnam, India and Malaysia; it alleges no state role.",
        src: "https://c4ads.org/reports/covert-compute/" },
      { date: "Nov 2026", text: "Washington adds five more countries to its AI chip licence rules, warning more may follow.",
        src: "https://www.akingump.com/print/v2/content/1140706/bis-issues-interim-final-rule-restricting-remote-access-to-advanced-semiconductors-adding-five-countries-to-advanced-computing-license-requirements-and-formally-rescinding-ai-diffusion-rule.pdf" }
    ]
  };
  function cosine(a, b){
    var dot = 0, na = 0, nb = 0;
    ["E", "H", "O", "V"].forEach(function(k){ dot += (a[k] || 0) * (b[k] || 0); na += (a[k] || 0) * (a[k] || 0); nb += (b[k] || 0) * (b[k] || 0); });
    return na && nb ? dot / Math.sqrt(na * nb) : 0;
  }
  window.TSBamboo = class TSBamboo extends Scene {
    static get cls(){ return "ts-bamboo"; }
    build(){
      var self = this, choices = TS.state.choices || [];
      this.title("the reveal", "And who was the Bamboo?");
      var wrap = h("div", "ts-reveal");
      var left = h("div", "ts-rv-left ts-bb-left");
      left.appendChild(this.fig = crit("bamboo", "neutral", 88, "you"));
      var mine = null;
      this.real = {};
      if(choices.length){
        mine = TrustTable.match(choices).mix;
        left.appendChild(h("div", "ts-caption", "your moves <span class='ts-bb-key you'>▮</span> and the real Bamboo <span class='ts-bb-key real'>▮</span> (counted from the events: <i>builds own</i> counts as middle)"));
        var near = TrustTable.match(choices).best, ros = window.SignalingState && SignalingState.ROSTER && SignalingState.ROSTER[near];
        this.nearLine = "Closest neighbour: the <b>" + TrustTable.RULES[near].name + "</b> (secretly " + (ros ? ros.postcard.country : "?") + ").";
        ["E", "H", "O", "V"].forEach(function(k){
          var r = h("div", "ts-mix ts-bb-mix");
          r.appendChild(h("span", "", TrustTable.CHOICES[k].short));
          var bars = h("div", "ts-bb-bars");
          bars.appendChild(h("div", "ts-bar ic-" + k, "<div class='fill' style='width:" + Math.round(mine[k] * 100) + "%'></div>"));
          bars.appendChild(self.real[k] = h("div", "ts-bar real", "<div class='fill' style='width:0%'></div>"));
          r.appendChild(bars);
          left.appendChild(r);
        });
      }
      var right = h("div", "ts-rv-right");
      right.appendChild(this.cty = h("div", "ts-rv-country", "&nbsp;"));
      this.quote = h("div", "ts-bb-quote", "<b>" + VIETNAM.quote + "</b><span>" + VIETNAM.quoteBy + " <a href='" + VIETNAM.src + "' target='_blank' rel='noopener'>source</a></span>");
      this.quote.style.visibility = "hidden";
      right.appendChild(this.quote);
      var ev = h("div", "ts-bb-ev"), PER = 5, pages = [];
      for(var p0 = 0; p0 < VIETNAM.evidence.length; p0 += PER){
        var ul = h("ul", "ts-evidence");
        VIETNAM.evidence.slice(p0, p0 + PER).forEach(function(it){
          var tag = it.move === "B" ? "<i class='ts-bb-ctx own'>builds own</i> "
            : it.move ? "<i class='ts-ic ic-" + it.move + "' title='" + TrustTable.CHOICES[it.move].short + "'>" + TrustTable.CHOICES[it.move].icon + "</i> " : "<i class='ts-bb-ctx'>news</i> ";
          var li = h("li", "", tag + "<b>" + it.date + "</b> " + it.text + " ");
          var a = h("a", "", "source"); a.href = it.src; a.target = "_blank"; a.rel = "noopener";
          li.appendChild(a); ul.appendChild(li);
        });
        if(pages.length) ul.style.display = "none";
        pages.push(ul); ev.appendChild(ul);
      }
      if(pages.length > 1){
        var pg = 0, pager = h("div", "ts-bb-pager");
        var lbl = h("span", "", "");
        var flip = button("", "ghost", function(){
          pages[pg].style.display = "none";
          pg = (pg + 1) % pages.length;
          pages[pg].style.display = "";
          paint();
          sfx("squeak", .3);
        });
        function paint(){
          lbl.textContent = "page " + (pg + 1) + " of " + pages.length;
          flip.textContent = pg + 1 < pages.length ? "more evidence →" : "← back to start";
        }
        paint();
        pager.appendChild(lbl); pager.appendChild(flip);
        ev.appendChild(pager);
      }
      ev.style.visibility = "hidden";
      right.appendChild(ev);
      wrap.appendChild(left); wrap.appendChild(right);
      this.body.appendChild(wrap);
      this.say("The icons show which move each real event was. The Bamboo was a real country all along. Drumroll…");
      sfx("drumroll", .45);
      this.later(function(){
        self.cty.innerHTML = "…you were <b>Vietnam</b>.";
        self.cty.classList.add("is-shown");
        self.quote.style.visibility = "visible";
        ev.style.visibility = "visible";
        mood(self.fig, "happy");
        Object.keys(self.real).forEach(function(k){ self.real[k].firstChild.style.width = Math.round(VIETNAM.style[k] * 100) + "%"; });
        sfx("coin_get", .5);
        var line = "Vietnam calls it <b>bamboo diplomacy</b>: strong roots, solid stems, flexible branches.";
        if(mine) line += " Your mix of moves was <b>" + Math.round(cosine(mine, VIETNAM.style) * 100) + "% like Vietnam's</b> (100% = the same mix). " + self.nearLine;
        else line += " Bending is a strategy too, as long as the roots hold.";
        self.say(line);
        self.next("what we learned →");
        self.nav.appendChild(button("unmask everyone", "ghost", function(){ window.TSReveal.prototype.unmask.call(self); }));
      }, 1500);
    }
  };

  // ========================================================================
  // 15. RECAP
  // ========================================================================
  window.TSRecap = class TSRecap extends Scene {
    build(){
      var self = this;
      this.dom.classList.add("ts-recap-screen");
      this.title("what we learned", "Everyone at the table learned something.");
      var LESSONS = [
        { who: "panda",   mood: "neutral", prop: "words",      line: "Anyone can say “I'll cut you off.” Words are free, so words don't move me.",
          say: "<b>Talk is free.</b> A signal convinces only if a bluffer wouldn't pay for it." },
        { who: "peacock", mood: "happy",   prop: "jar",        line: "I ask two things. Does it pay now or later? Does giving up change the bill? A war chest is the hardest to fake.",
          say: "<b>When you pay matters.</b> Those two questions sort every cost, and the war chest is the most believable." },
        { who: "eagle",   mood: "worried", prop: "furnace",    line: "I made them believe me. So they stopped buying and built their own.",
          say: "<b>Too believable backfires.</b> Convince the Panda you'll always cut it off, and it builds its own." },
        { who: "tiger",   mood: "happy",   prop: "flashlight", line: "Why guess? Let the inspectors in and we can just look.",
          say: "<b>Looking beats guessing.</b> Checking can replace costly signals, and it changes who wins at the table." },
        { who: "bamboo",  mood: "happy",   prop: null,         line: "I read the giants' bills, not their words. I bend, and my roots stay put.",
          say: "<b>Small players can bend.</b> Bending between the giants is a strategy while the roots hold." }
      ];
      var talk = h("div", "ts-rc-talk");
      var icon = h("div", "ts-rc-icon");
      var bub = bubble("", "ts-rc-bubble");
      talk.appendChild(icon); talk.appendChild(bub);
      var line = h("div", "ts-rc-line");
      var figs = LESSONS.map(function(l, i){
        var spot = h("button", "ts-rc-spot");
        spot.type = "button";
        spot.appendChild(crit(l.who, "neutral", 72));
        spot.appendChild(h("span", "ts-rc-num", String(i + 1)));
        spot.addEventListener("click", function(){ show(i); });
        line.appendChild(spot);
        return spot;
      });
      var seen = {};
      function show(i){
        var l = LESSONS[i];
        figs.forEach(function(f, j){
          f.classList.toggle("is-on", j === i);
          mood(f.firstChild, j === i ? l.mood : "neutral");
        });
        seen[i] = true; figs[i].classList.add("is-seen");
        icon.innerHTML = "";
        if(l.prop) icon.appendChild(prop(l.prop));
        bub.innerHTML = "“" + l.line.replace(/^“|”$/g, "") + "”";
        bub.style.setProperty("--tail", Math.max(14, Math.round((i + .5) * 132 - 78 - 7)) + "px");
        var left = LESSONS.length - Object.keys(seen).length;
        self.say(l.say + (left ? " <span class='ts-rc-hint'>" + (5 - left) + "/5</span>" : ""));
        sfx("squeak", .3);
      }
      this.body.appendChild(talk);
      this.body.appendChild(line);
      this.body.appendChild(h("div", "ts-caption ts-rc-cite", "From Fearon (1997) on tying hands vs sinking costs, and Quek (2021) on four kinds of cost."));
      var more = h("div", "ts-more");
      more.appendChild(button("play again", "ghost", function(){ TS.state.choices = []; TS.state.game = null; publish("slideshow/goto", ["ts_title"]); }));
      more.appendChild(button("bonus: hard mode", "ghost", function(){ publish("slideshow/goto", ["signaling_level1"]); }));
      this.body.appendChild(more);
      show(0);
      this.next("the theory →");
    }
  };

})();
