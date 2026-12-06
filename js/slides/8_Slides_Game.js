// ============ THE 3-LEVEL GAME: signal → shockwave → survival sandbox ============
// Each slide mounts one Level component (SignalingState.js holds the shared state,
// math, copy, and DOM helpers). The components navigate between these slides via
// publish("slideshow/goto", [id]); the ids below must match SLIDE_IDS in the engine.

SLIDES.push({
  id: "signaling_level1",
  onstart: function(self){
    self.add({ id:"signaling_level1", type:"Level1CoreSignal", x:0, y:0, width:960, height:540 });
  },
  onend: function(self){
    unlisten(self);
    self.clear();
  }
});

SLIDES.push({
  id: "signaling_level2",
  onstart: function(self){
    self.add({ id:"signaling_level2", type:"Level2DownstreamShock", x:0, y:0, width:960, height:540 });
  },
  onend: function(self){
    unlisten(self);
    self.clear();
  }
});

SLIDES.push({
  id: "signaling_level3",
  onstart: function(self){
    self.add({ id:"signaling_level3", type:"Level3SurvivalSandbox", x:0, y:0, width:960, height:540 });
  },
  onend: function(self){
    unlisten(self);
    self.clear();
  }
});
