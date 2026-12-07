// ============ THE STORY: the main game, in short Trust-style screens ============
// One slide per screen; the components live in js/sims/TrustStory.js.
// Ids are used by goto buttons inside the screens (ts_title, ts_table, ...).
[
  ["ts_title", "TSTitle"],
  ["ts_panda", "TSPanda"],
  ["ts_five", "TSFive"],
  ["ts_meet", "TSMeet"],
  ["ts_jar", "TSJar"],
  ["ts_secret", "TSSecret"],
  ["ts_refund", "TSRefund"],
  ["ts_map", "TSMap"],
  ["ts_backfire", "TSBackfire"],
  ["ts_table", "TSTable", {}],
  ["ts_flashlight", "TSTable", { flashlight: true }],
  ["ts_playground", "TSPlayground"],
  // ts_fearon, ts_neighbours, ts_bets folded into ts_refund, ts_table, ts_playground (playtest round 2)
  // ts_reveal (TSReveal) is folded into ts_bamboo: one reveal, Vietnam first
  ["ts_bamboo", "TSBamboo"],
  ["ts_recap", "TSRecap"]
].forEach(function(s){
  SLIDES.push({
    id: s[0],
    onstart: function(self){
      var cfg = { id: s[0], type: s[1], x: 0, y: 0, width: 960, height: 540 };
      if(s[2]) for(var k in s[2]) cfg[k] = s[2][k];
      self.add(cfg);
    },
    onend: function(self){ self.clear(); }
  });
});
