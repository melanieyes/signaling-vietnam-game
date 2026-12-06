// (The math slide was removed in Dec 2026: the bean jar in the story has a "show the maths" toggle instead.)

// ============ SLIDE: theoretical mechanism breakdown (its own canvas) ============
// Sits after hard mode, before the synthesis argument. Reads the player's run
// live: spotlights the active signal's cost framework if played, otherwise shows
// a clean four-mechanism summary. Full stage, generous whitespace, no crowding.
SLIDES.push({
  id: "signaling_theory_breakdown",
  onstart: function(self){
    if(window.SignalingState && SignalingState.injectStyles) SignalingState.injectStyles();
    var breakdown = (window.SignalingState && SignalingState.mechanismBreakdownHTML)
      ? SignalingState.mechanismBreakdownHTML() : "";
    self.add({
      id:"theory",
      type:"TextBox",
      x:0,
      y:0,
      width:960,
      align:"center",
      text:
        "<div class='theory-page'>" +
          "<p class='synth-eyebrow'>the theory behind your run</p>" +
          "<h2 class='synth-title'>How the signal did its work</h2>" +
          breakdown +
        "</div>"
    });
    self.add({
      id:"back",
      type:"Button",
      x:270,
      y:474,
      size:"small",
      text:"← back",
      message:"slideshow/previous"
    });
    self.add({
      id:"forward",
      type:"Button",
      x:490,
      y:474,
      size:"small",
      text:"the argument →",
      message:"slideshow/next"
    });
  },
  onend: function(self){
    self.clear();
  }
});

// ============ SLIDE: synthesis (the argument), before the references ============
// Closing argument tying Fearon + Quek + compute governance together. Sits between
// the math slide and the credits/references. Two exits: replay the game, or read on.
SLIDES.push({
  id: "signaling_synthesis",
  onstart: function(self){
    self.add({
      id:"synthesis",
      type:"TextBox",
      x:0,
      y:0,
      width:960,
      align:"center",
      // content is inlined here (not pulled from words.html) so it cannot be
      // blanked by a stale cached words.html / main.js
      text:
        "<div class='synth-page'>" +
          "<p class='synth-eyebrow'>what this game is trying to say</p>" +
          "<h2 class='synth-title'>When compute policy becomes the signal</h2>" +
          "<div class='synth-note'>" +
            "<p>Chips, cloud access and oversight rules are not just technical. They are <b>costly signals</b> other states read.</p>" +
            "<p><b>Fearon:</b> a signal is believed when a bluffer could not afford it. <b>Quek:</b> costs come in different shapes.</p>" +
            "<p>The Eagle signals, the Panda adapts or waits, and <b>the middle powers feel the pressure</b>.</p>" +
          "</div>" +
          "<p class='synth-final'>Compute policy changes beliefs, and beliefs change <b>room to move</b>.</p>" +
        "</div>"
    });
    self.add({
      id:"replay",
      type:"Button",
      x:270,
      y:474,
      size:"small",
      text:"← back",
      message:"slideshow/previous"
    });
    self.add({
      id:"references",
      type:"Button",
      x:490,
      y:474,
      size:"small",
      text:"credits →",
      message:"slideshow/next"
    });
  },
  onend: function(self){
    self.clear();
  }
});
