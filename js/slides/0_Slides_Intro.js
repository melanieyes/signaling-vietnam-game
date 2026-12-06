// Signals of Compute Power, slide sequence.
// Nicky Case "Evolution of Trust" style: one N_Slides_*.js file per section.
// Slide copy lives in /words.html keyed by id; sims build their own copy in JS.

// shared helper: drop a hand-drawn "next" button onto a slide
var _signalingAddNext = function(self, x, y, text_id){
  self.add({
    id:"next_button",
    type:"Button",
    x:x,
    y:y,
    size:"long",
    text_id:text_id || "signaling_next",
    message:"slideshow/next"
  });
};


// ============ SLIDE: intro (a pixel title screen with the whole cast) ============
window.PixelTitle = class PixelTitle {
  constructor(config){
    this.id = config.id;
    this.dom = document.createElement("div");
    this.dom.className = "object sg-root pixel-title";
    this.dom.style.left = (config.x || 0) + "px";
    this.dom.style.top = (config.y || 0) + "px";
    this.dom.innerHTML =
      "<p class='sg-eyebrow'>an explorable signaling game</p>" +
      "<h1>Signals of Compute Power</h1>" +
      "<p class='pt-hook'>Can a policy be <i>too</i> credible?</p>" +
      "<div class='pt-duel'>" +
        "<div data-role='eagle'></div>" +
        "<p class='pt-copy'>The <b>Eagle</b> wants to slow the <b>Panda</b>'s AI, so it reaches for <b>compute</b>: the chips, clusters and clouds that train frontier models. " +
        "But the Panda can't read the Eagle's mind. It only sees what the Eagle is <b>willing to pay for</b>, and has to guess: real resolve, or just talk?</p>" +
        "<div data-role='panda'></div>" +
      "</div>" +
      "<p class='pt-sub'>Six middle powers are watching, and they move too.</p>" +
      "<div class='pt-parade' data-role='parade'></div>" +
      "<div class='sg-actions pt-actions' data-role='actions'></div>";
    if(window.Critters){
      this.dom.querySelector("[data-role=eagle]").appendChild(Critters.figure("eagle", { size: 80, mood: "angry", label: "the Eagle" }));
      this.dom.querySelector("[data-role=panda]").appendChild(Critters.figure("panda", { size: 80, mood: "worried", label: "the Panda" }));
      var parade = this.dom.querySelector("[data-role=parade]");
      ["lion", "oryx", "tiger", "komodo", "camel", "peacock"].forEach(function(k, i){
        var f = Critters.figure(k, { size: 52, mood: i % 2 ? "happy" : "neutral" });
        f.style.animationDelay = (i * 0.15) + "s";
        parade.appendChild(f);
      });
    }
    var start = document.createElement("button");
    start.type = "button"; start.className = "sg-btn"; start.textContent = "start playing →";
    start.addEventListener("click", function(){ publish("slideshow/next"); });
    this.dom.querySelector("[data-role=actions]").appendChild(start);
  }
  add(){ _add(this); }
  remove(){ _remove(this); }
};

SLIDES.push({
  id: "signaling_intro",
  onstart: function(self){
    self.add({ id:"pixel_title", type:"PixelTitle", x:0, y:0 });
  },
  onend: function(self){
    self.clear();
  }
});
