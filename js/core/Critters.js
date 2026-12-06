/*
  Critters.js: the cast, drawn as tiny pixel-art animals.

  Every critter is painted at 32x32 native pixels on a <canvas>, outlined, then
  scaled up with nearest-neighbour (image-rendering: pixelated), so it reads as
  pixel art at any size. Countries are never named on the board: each player is
  the animal its country chose as a national symbol, and the real country is
  revealed only on the postcard at the end of a round.

    Critters.make(kind, { mood, size })  -> a <canvas class="critter">
    Critters.setMood(canvas, mood)       -> repaints in place and hops
    Critters.KINDS                       -> names + taglines for every kind

  Moods: "neutral", "happy", "worried", "angry", "shocked".
  No dependencies. Load in the js/core band of index.html.
*/
var Critters = (function(){

  var N = 32;                 // native canvas size
  var INK = "#1c1410";        // outline + pupils
  var BLUSH = "#f2879a";

  // -------------------------------------------------------------------------
  // primitives (whole-pixel, like the Padma gfx helpers)
  // -------------------------------------------------------------------------
  function rect(c, x, y, w, h, col){ c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
  function px(c, x, y, col){ rect(c, x, y, 1, 1, col); }
  function ellipse(c, cx, cy, rx, ry, col){
    c.fillStyle = col;
    for(var y = -ry; y <= ry; y++){
      var half = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry + 0.0001))));
      c.fillRect(Math.round(cx - half), Math.round(cy + y), half * 2 + 1, 1);
    }
  }
  function poly(c, pts, col){
    c.fillStyle = col; c.beginPath();
    pts.forEach(function(p, i){ i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); });
    c.closePath(); c.fill();
  }
  function line(c, x0, y0, x1, y1, col){
    var dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1, err = dx - dy;
    for(var guard = 0; guard < 200; guard++){
      px(c, x0, y0, col);
      if(x0 === x1 && y0 === y1) break;
      var e2 = 2 * err;
      if(e2 > -dy){ err -= dy; x0 += sx; }
      if(e2 <  dx){ err += dx; y0 += sy; }
    }
  }

  // 1px outline around every opaque pixel (in place)
  function outline(canvas, col){
    var c = canvas.getContext("2d", { willReadFrequently: true }), w = canvas.width, h = canvas.height;
    var src = c.getImageData(0, 0, w, h), out = c.createImageData(w, h);
    out.data.set(src.data);
    var r = parseInt(col.slice(1, 3), 16), g = parseInt(col.slice(3, 5), 16), b = parseInt(col.slice(5, 7), 16);
    function a(x, y){ return (x < 0 || y < 0 || x >= w || y >= h) ? 0 : src.data[(y * w + x) * 4 + 3]; }
    for(var y = 0; y < h; y++) for(var x = 0; x < w; x++){
      if(a(x, y)) continue;
      if(a(x - 1, y) || a(x + 1, y) || a(x, y - 1) || a(x, y + 1)){
        var i = (y * w + x) * 4;
        out.data[i] = r; out.data[i + 1] = g; out.data[i + 2] = b; out.data[i + 3] = 255;
      }
    }
    c.putImageData(out, 0, 0);
  }

  // -------------------------------------------------------------------------
  // the cast. Each painter draws the body on a 32x32 grid and returns the face
  // anchors: eye centres (lx, rx, ey), a mouth point (mx, my) or beak:true,
  // and eyeBg when the eyes sit on a dark patch.
  // -------------------------------------------------------------------------
  var KINDS = {
    eagle: {
      name: "the Eagle", short: "Eagle", role: "great power", tag: "Sends the signal. Owns the best chips.",
      paint: function(c){
        // wings + body
        ellipse(c, 6, 24, 4, 5, "#5a3a22"); ellipse(c, 26, 24, 4, 5, "#5a3a22");
        ellipse(c, 16, 26, 8, 5, "#6b4528");
        rect(c, 12, 30, 2, 2, "#f2b134"); rect(c, 18, 30, 2, 2, "#f2b134");
        // bald white head with a crest tuft
        ellipse(c, 16, 14, 11, 10, "#fbf7ee");
        poly(c, [[13, 5], [16, 1], [17, 5]], "#fbf7ee"); poly(c, [[17, 5], [20, 2], [20, 6]], "#fbf7ee");
        ellipse(c, 16, 20, 7, 3, "#efe6d2");
        // hooked beak
        poly(c, [[13, 16], [19, 16], [18, 21], [15, 22]], "#f2b134");
        rect(c, 15, 21, 2, 2, "#d68a1c");
        return { lx: 11, rx: 21, ey: 13, beak: true };
      }
    },
    panda: {
      name: "the Panda", short: "Panda", role: "great power", tag: "Reads the signal. Adapts or waits.",
      paint: function(c){
        ellipse(c, 16, 27, 8, 5, "#26222a");
        ellipse(c, 16, 27, 5, 4, "#fbf7ee");
        ellipse(c, 7, 6, 4, 4, "#26222a"); ellipse(c, 25, 6, 4, 4, "#26222a");
        ellipse(c, 16, 15, 12, 11, "#fbf7ee");
        ellipse(c, 11, 15, 3, 4, "#26222a"); ellipse(c, 21, 15, 3, 4, "#26222a");
        ellipse(c, 16, 20, 2, 1, "#26222a");
        return { lx: 11, rx: 21, ey: 14, mx: 16, my: 22, eyeBg: "#26222a" };
      }
    },
    peacock: {
      name: "the Peacock", short: "Peacock", role: "middle power", tag: "Courted by everyone. Confirms nothing.",
      paint: function(c){
        // tail fan behind
        ellipse(c, 16, 21, 15, 10, "#2f8f6a");
        [[3, 18], [8, 13], [16, 11], [24, 13], [29, 18]].forEach(function(p){
          ellipse(c, p[0], p[1], 2, 2, "#f2c14e"); px(c, p[0], p[1], "#2456a6");
        });
        ellipse(c, 16, 27, 6, 5, "#2456a6");
        // crest
        line(c, 13, 6, 12, 2, "#2456a6"); line(c, 16, 6, 16, 1, "#2456a6"); line(c, 19, 6, 20, 2, "#2456a6");
        px(c, 12, 1, "#f2c14e"); px(c, 16, 0, "#f2c14e"); px(c, 20, 1, "#f2c14e");
        ellipse(c, 16, 14, 9, 9, "#3270c8");
        ellipse(c, 12, 14, 3, 3, "#e8f1fb"); ellipse(c, 20, 14, 3, 3, "#e8f1fb");
        poly(c, [[15, 17], [17, 17], [16, 20]], "#c9a25c");
        return { lx: 12, rx: 20, ey: 14, beak: true };
      }
    },
    buffalo: {
      name: "the Buffalo", short: "Buffalo", role: "middle power", tag: "Takes from both sides. Bends, never breaks.",
      paint: function(c){
        ellipse(c, 16, 27, 8, 5, "#4d4a55");
        // sweeping horns
        poly(c, [[9, 9], [2, 7], [1, 3], [4, 5], [10, 6]], "#efe4c8");
        poly(c, [[23, 9], [30, 7], [31, 3], [28, 5], [22, 6]], "#efe4c8");
        ellipse(c, 6, 11, 3, 2, "#5d5a66"); ellipse(c, 26, 11, 3, 2, "#5d5a66");
        ellipse(c, 16, 14, 10, 10, "#6a6674");
        ellipse(c, 16, 20, 6, 4, "#9a95a6");
        rect(c, 13, 20, 1, 2, "#3b3843"); rect(c, 18, 20, 1, 2, "#3b3843");
        // a sprig of rice behind one horn
        line(c, 24, 4, 27, 0, "#7fae4a"); px(c, 26, 1, "#e6c34a"); px(c, 27, 2, "#e6c34a");
        return { lx: 12, rx: 20, ey: 13, mx: 16, my: 23 };
      }
    },
    // the player's seat in the story: a clump of bamboo with a face on the
    // middle stalk. Revealed as Vietnam ("bamboo diplomacy") only at the end.
    bamboo: {
      name: "the Bamboo", short: "Bamboo", role: "middle power", tag: "Roots deep. Bends with every wind. Never breaks.",
      paint: function(c){
        // two thin stalks behind
        rect(c, 3, 9, 4, 23, "#5f9e3e"); rect(c, 3, 15, 4, 1, "#3c6f2a"); rect(c, 3, 25, 4, 1, "#3c6f2a");
        rect(c, 25, 6, 4, 26, "#5f9e3e"); rect(c, 25, 13, 4, 1, "#3c6f2a"); rect(c, 25, 23, 4, 1, "#3c6f2a");
        // leaves
        poly(c, [[5, 9], [0, 4], [1, 10]], "#4a8f36"); poly(c, [[27, 6], [32, 1], [31, 8]], "#4a8f36");
        poly(c, [[15, 4], [9, 0], [12, 5]], "#4a8f36"); poly(c, [[17, 4], [23, 0], [20, 6]], "#4a8f36");
        // the main stalk, with a light edge and two nodes clear of the face
        rect(c, 10, 3, 12, 29, "#8cc75a"); rect(c, 11, 3, 2, 29, "#b8e290");
        rect(c, 10, 9, 12, 2, "#4f8a34"); rect(c, 10, 25, 12, 2, "#4f8a34");
        poly(c, [[22, 26], [30, 22], [27, 28]], "#4a8f36");
        return { lx: 13, rx: 19, ey: 16, mx: 16, my: 20 };
      }
    },
    tiger: {
      name: "the Tiger", short: "Tiger", role: "middle power", tag: "Hosts the data centres. Polices them in its own name.",
      paint: function(c){
        ellipse(c, 16, 27, 8, 5, "#e07a26");
        ellipse(c, 7, 6, 4, 4, "#e07a26"); ellipse(c, 25, 6, 4, 4, "#e07a26");
        ellipse(c, 7, 7, 2, 2, "#fbe9d4"); ellipse(c, 25, 7, 2, 2, "#fbe9d4");
        ellipse(c, 16, 15, 12, 10, "#ee8a30");
        ellipse(c, 16, 20, 7, 4, "#fbf3e6");
        // stripes
        rect(c, 15, 6, 2, 4, "#2a1d16"); rect(c, 12, 7, 1, 3, "#2a1d16"); rect(c, 19, 7, 1, 3, "#2a1d16");
        rect(c, 4, 14, 3, 1, "#2a1d16"); rect(c, 4, 17, 3, 1, "#2a1d16");
        rect(c, 25, 14, 3, 1, "#2a1d16"); rect(c, 25, 17, 3, 1, "#2a1d16");
        ellipse(c, 16, 19, 1, 1, "#d2566a");
        return { lx: 11, rx: 21, ey: 14, mx: 16, my: 22 };
      }
    },
    oryx: {
      name: "the Oryx", short: "Oryx", role: "middle power", tag: "Paid a real price to earn the Eagle's trust.",
      paint: function(c){
        ellipse(c, 16, 27, 7, 5, "#e9dfcc");
        // long straight horns
        line(c, 12, 7, 9, 0, "#3a2f2a"); line(c, 13, 7, 10, 0, "#3a2f2a");
        line(c, 20, 7, 23, 0, "#3a2f2a"); line(c, 19, 7, 22, 0, "#3a2f2a");
        ellipse(c, 6, 11, 3, 2, "#f4ede0"); ellipse(c, 26, 11, 3, 2, "#f4ede0");
        ellipse(c, 16, 15, 9, 10, "#f4ede0");
        // the black face mask
        rect(c, 10, 11, 3, 9, "#3a2f2a"); rect(c, 19, 11, 3, 9, "#3a2f2a");
        rect(c, 15, 7, 2, 7, "#3a2f2a");
        ellipse(c, 16, 22, 4, 2, "#3a2f2a");
        return { lx: 11, rx: 20, ey: 14, mx: 16, my: 25, eyeBg: "#3a2f2a" };
      }
    },
    komodo: {
      name: "the Komodo", short: "Komodo", role: "middle power", tag: "Leaves every door open. Joins every club.",
      paint: function(c){
        // tail curling round the body
        ellipse(c, 25, 29, 6, 2, "#6f7d45");
        ellipse(c, 16, 27, 8, 5, "#7d8a52");
        rect(c, 10, 26, 12, 2, "#a7b06e");
        ellipse(c, 16, 15, 12, 9, "#879558");
        ellipse(c, 16, 20, 8, 4, "#a7b06e");
        // scales
        [[10, 9], [14, 8], [18, 8], [22, 9], [8, 13], [24, 13]].forEach(function(p){ px(c, p[0], p[1], "#5f6b39"); });
        rect(c, 13, 21, 1, 1, "#4a5230"); rect(c, 19, 21, 1, 1, "#4a5230");
        // forked tongue
        rect(c, 16, 24, 1, 3, "#e05a6e"); px(c, 15, 27, "#e05a6e"); px(c, 17, 27, "#e05a6e");
        return { lx: 11, rx: 21, ey: 13, mx: 16, my: 22 };
      }
    },
    camel: {
      name: "the Camel", short: "Camel", role: "middle power", tag: "Eagle chips in one room, Panda models in the next.",
      paint: function(c){
        ellipse(c, 16, 27, 8, 5, "#c79a5b");
        // hump peeking over the head
        ellipse(c, 16, 6, 6, 4, "#b8874a");
        ellipse(c, 6, 9, 3, 2, "#d9ad6e"); ellipse(c, 26, 9, 3, 2, "#d9ad6e");
        ellipse(c, 16, 15, 10, 9, "#d9ad6e");
        // long soft muzzle
        ellipse(c, 16, 21, 7, 4, "#ead0a2");
        rect(c, 13, 20, 1, 1, "#7a5432"); rect(c, 18, 20, 1, 1, "#7a5432");
        // sleepy lashes
        rect(c, 9, 10, 3, 1, "#7a5432"); rect(c, 20, 10, 3, 1, "#7a5432");
        return { lx: 11, rx: 21, ey: 13, mx: 16, my: 23 };
      }
    },
    lion: {
      name: "the Lion", short: "Lion", role: "middle power", tag: "Holds a choke-point no one else can build.",
      paint: function(c){
        ellipse(c, 16, 27, 7, 5, "#e2a93b");
        // orange mane
        ellipse(c, 16, 15, 15, 14, "#e8722b");
        [[3, 8], [29, 8], [2, 18], [30, 18], [8, 2], [24, 2]].forEach(function(p){ ellipse(c, p[0], p[1], 3, 3, "#e8722b"); });
        ellipse(c, 16, 15, 10, 9, "#f2be4f");
        ellipse(c, 9, 7, 2, 2, "#f2be4f"); ellipse(c, 23, 7, 2, 2, "#f2be4f");
        ellipse(c, 16, 19, 5, 3, "#fbe7b8");
        ellipse(c, 16, 17, 1, 1, "#7a3f18");
        return { lx: 12, rx: 20, ey: 13, mx: 16, my: 21 };
      }
    }
  };

  // -------------------------------------------------------------------------
  // faces: drawn after the outline so pupils stay crisp
  // -------------------------------------------------------------------------
  function face(c, f, mood){
    var ink = INK;
    var lit = f.eyeBg ? "#fbf7ee" : "#ffffff";
    function dotEye(x){
      if(f.eyeBg){ rect(c, x - 1, f.ey - 1, 3, 3, "#fbf7ee"); }
      rect(c, x - 1, f.ey - 1, 2, 2, ink); px(c, x - 1, f.ey - 1, lit);
    }
    function happyEye(x){
      var col = f.eyeBg ? "#fbf7ee" : ink;
      px(c, x - 2, f.ey, col); px(c, x - 1, f.ey - 1, col); px(c, x, f.ey - 1, col); px(c, x + 1, f.ey, col);
    }
    function bigEye(x){
      if(f.eyeBg) rect(c, x - 2, f.ey - 2, 4, 4, "#fbf7ee");
      rect(c, x - 1, f.ey - 2, 2, 4, ink); rect(c, x - 2, f.ey - 1, 4, 2, ink);
      px(c, x - 1, f.ey - 1, "#ffffff");
    }
    var browCol = f.eyeBg ? "#fbf7ee" : ink;

    if(mood === "happy"){
      happyEye(f.lx); happyEye(f.rx);
      rect(c, f.lx - 3, f.ey + 2, 2, 1, BLUSH); rect(c, f.rx + 2, f.ey + 2, 2, 1, BLUSH);
      if(!f.beak){ px(c, f.mx - 1, f.my, ink); px(c, f.mx, f.my + 1, ink); px(c, f.mx + 1, f.my, ink); }
    } else if(mood === "worried"){
      dotEye(f.lx); dotEye(f.rx);
      px(c, f.lx - 1, f.ey - 3, browCol); px(c, f.lx, f.ey - 4, browCol);
      px(c, f.rx, f.ey - 3, browCol); px(c, f.rx - 1, f.ey - 4, browCol);
      if(!f.beak){ px(c, f.mx - 1, f.my + 1, ink); px(c, f.mx, f.my, ink); px(c, f.mx + 1, f.my + 1, ink); }
      // sweat drop
      px(c, 28, 7, "#7cc4f2"); rect(c, 27, 8, 3, 2, "#7cc4f2"); px(c, 28, 10, "#7cc4f2");
    } else if(mood === "angry"){
      dotEye(f.lx); dotEye(f.rx);
      px(c, f.lx - 2, f.ey - 4, browCol); px(c, f.lx - 1, f.ey - 3, browCol); px(c, f.lx, f.ey - 3, browCol);
      px(c, f.rx + 1, f.ey - 4, browCol); px(c, f.rx, f.ey - 3, browCol); px(c, f.rx - 1, f.ey - 3, browCol);
      if(!f.beak) rect(c, f.mx - 1, f.my, 3, 1, ink);
      // anger mark
      var r = "#e0453a";
      px(c, 27, 4, r); px(c, 29, 4, r); px(c, 28, 5, r); px(c, 27, 6, r); px(c, 29, 6, r);
    } else if(mood === "shocked"){
      bigEye(f.lx); bigEye(f.rx);
      if(!f.beak) rect(c, f.mx - 1, f.my, 2, 2, ink);
    } else {
      dotEye(f.lx); dotEye(f.rx);
      if(!f.beak){ px(c, f.mx - 1, f.my, ink); px(c, f.mx, f.my + 1, ink); px(c, f.mx + 1, f.my, ink); }
    }
  }

  function paint(canvas, kind, mood){
    var spec = KINDS[kind];
    var c = canvas.getContext("2d", { willReadFrequently: true });
    c.imageSmoothingEnabled = false;
    c.clearRect(0, 0, N, N);
    var anchors = spec.paint(c);
    outline(canvas, "#2a1a14");
    face(c, anchors, mood || "neutral");
  }

  // -------------------------------------------------------------------------
  // public API
  // -------------------------------------------------------------------------
  function make(kind, opts){
    opts = opts || {};
    if(!KINDS[kind]) kind = "panda";
    var canvas = document.createElement("canvas");
    canvas.width = N; canvas.height = N;
    var size = opts.size || 96;
    canvas.style.width = size + "px";
    canvas.style.height = size + "px";
    canvas.className = "critter critter-" + kind + (opts.still ? "" : " critter-bob");
    canvas.dataset.kind = kind;
    canvas.dataset.mood = opts.mood || "neutral";
    canvas.setAttribute("role", "img");
    canvas.setAttribute("aria-label", KINDS[kind].name);
    paint(canvas, kind, opts.mood);
    return canvas;
  }

  function setMood(canvas, mood){
    if(!canvas || !canvas.dataset) return;
    if(canvas.dataset.mood === mood) return;
    canvas.dataset.mood = mood;
    paint(canvas, canvas.dataset.kind, mood);
    canvas.classList.remove("critter-hop");
    void canvas.offsetWidth;          // restart the hop animation
    canvas.classList.add("critter-hop");
  }

  // a critter with a name plate underneath, for cards and the stage
  function figure(kind, opts){
    opts = opts || {};
    var wrap = document.createElement("div");
    wrap.className = "critter-figure";
    var cv = make(kind, opts);
    wrap.appendChild(cv);
    if(opts.label !== false){
      var plate = document.createElement("div");
      plate.className = "critter-plate";
      plate.textContent = opts.label || KINDS[kind].short;
      wrap.appendChild(plate);
    }
    wrap.critter = cv;
    return wrap;
  }

  return { KINDS: KINDS, make: make, setMood: setMood, figure: figure };
})();
