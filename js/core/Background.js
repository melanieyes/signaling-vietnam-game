/*
  Background.js: a pixel-art sky behind the whole game.

  Painted at 1/4 resolution on a <canvas> and scaled up with nearest-neighbour,
  so every cloud and hill is made of fat square pixels. Banded pale sky, a few
  drifting clouds, a row of distant hills and rice-terrace stripes along the
  bottom. Pale enough that dark text stays readable over it.

  Performance: the sky and the hills never move, so they are painted once into
  offscreen canvases; a tick only copies those and paints the clouds. Clouds
  drift about a pixel a second, so the canvas is repainted only when one of
  them has moved a whole art pixel (checked 4x a second, never in a hidden
  tab). The canvas sits on its own compositor layer, so repainting the sky
  never forces the (scaled-up) stage to repaint.

  main.js calls Background.mount(hostElement) once; the canvas sits behind the
  slideshow with pointer-events:none, so it never blocks a click.
*/

var Background = (function(){

  var PX = 4;                 // one art pixel = 4 screen pixels
  var SKY = ["#bfe6f7", "#c9ebf9", "#d3effa", "#ddf3fb", "#e6f6fc", "#eef9fd"];
  var CLOUD = "#ffffff", CLOUD_SHADE = "#dcebf5";
  var HILL_FAR = "#b9dca0", HILL_NEAR = "#9ccc7c", TERRACE = ["#8cc06c", "#a6d488", "#7fb35f"];

  var canvas, ctx, raf = null, host = null;
  var W = 0, H = 0, clouds = [], last = 0;
  var skyLayer = null, groundLayer = null, lastKey = "";

  function rand(a, b){ return a + Math.random() * (b - a); }

  function makeCloud(x){
    return { x: x != null ? x : rand(-40, W), y: rand(4, H * 0.45), w: Math.round(rand(14, 30)), speed: rand(0.04, 0.12) };
  }

  function resize(){
    if(!host || !canvas) return;
    W = Math.ceil((host.clientWidth || window.innerWidth) / PX);
    H = Math.ceil((host.clientHeight || window.innerHeight) / PX);
    canvas.width = W; canvas.height = H;
    ctx.imageSmoothingEnabled = false;
    if(!clouds.length){ for(var i = 0; i < Math.max(4, Math.round(W / 45)); i++) clouds.push(makeCloud()); }
    skyLayer = null; lastKey = "";
    draw();
  }

  function rect(c, x, y, w, h, col){ c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }

  function drawCloud(c, cl){
    var x = Math.round(cl.x), y = Math.round(cl.y), w = cl.w;
    rect(c, x, y + 3, w, 4, CLOUD);
    rect(c, x + 3, y + 1, w * 0.45, 3, CLOUD);
    rect(c, x + w * 0.45, y, w * 0.35, 4, CLOUD);
    rect(c, x + 1, y + 7, w - 2, 1, CLOUD_SHADE);
  }

  function hills(c, base, amp, period, phase, col){
    c.fillStyle = col;
    for(var x = 0; x < W; x++){
      var h = Math.round(amp * (0.5 + 0.5 * Math.sin((x + phase) / period)) + amp * 0.35 * Math.sin((x + phase) / (period * 0.37)));
      c.fillRect(x, base - h, 1, H - base + h);
    }
  }

  function layer(){
    var l = document.createElement("canvas");
    l.width = W; l.height = H;
    return l;
  }

  // the parts that never move, painted once per size
  function paintLayers(){
    skyLayer = layer();
    var s = skyLayer.getContext("2d");
    var band = Math.ceil(H / SKY.length);
    for(var i = 0; i < SKY.length; i++) rect(s, 0, i * band, W, band, SKY[i]);
    rect(s, W - 26, 8, 8, 8, "#fff4b8"); rect(s, W - 27, 9, 10, 6, "#fff4b8"); rect(s, W - 25, 7, 6, 10, "#fff4b8");
    // hills sit in front of the clouds, so they get their own transparent layer
    groundLayer = layer();
    var g = groundLayer.getContext("2d");
    var ground = H - 9;
    hills(g, ground - 2, 6, 23, 0, HILL_FAR);
    hills(g, ground + 2, 4, 15, 40, HILL_NEAR);
    for(var t = 0; t < 3; t++) rect(g, 0, ground + 3 + t * 2, W, 2, TERRACE[t]);
  }

  function draw(){
    if(!ctx || !W || !H) return;
    if(!skyLayer) paintLayers();
    ctx.drawImage(skyLayer, 0, 0);
    for(var k = 0; k < clouds.length; k++) drawCloud(ctx, clouds[k]);
    ctx.drawImage(groundLayer, 0, 0);
  }

  function frame(ts){
    raf = requestAnimationFrame(frame);
    if(document.hidden) return;
    if(last && ts - last < 250) return;
    var steps = last ? Math.min(20, (ts - last) / 50) : 1;   // speeds were tuned for 20 ticks a second
    last = ts;
    var key = "";
    for(var i = 0; i < clouds.length; i++){
      clouds[i].x += clouds[i].speed * steps;
      if(clouds[i].x > W + 4) clouds[i] = makeCloud(-clouds[i].w - 4);
      key += Math.round(clouds[i].x) + ",";
    }
    if(key !== lastKey){ lastKey = key; draw(); }
  }

  return {
    mount: function(hostEl){
      host = hostEl || document.body;
      canvas = document.createElement("canvas");
      canvas.className = "bg-pixel-sky";
      var s = canvas.style;
      s.position = "absolute"; s.left = "0"; s.top = "0";
      s.width = "100%"; s.height = "100%"; s.zIndex = "0";
      s.pointerEvents = "none"; s.imageRendering = "pixelated";
      s.willChange = "transform";   // own compositor layer
      if(getComputedStyle(host).position === "static") host.style.position = "relative";
      host.insertBefore(canvas, host.firstChild);
      ctx = canvas.getContext("2d");
      resize();
      window.addEventListener("resize", resize);
      if(!raf){
        // respect reduced motion: paint once, no drifting
        if(!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches)) raf = requestAnimationFrame(frame);
      }
    },
    unmount: function(){
      if(raf) cancelAnimationFrame(raf);
      raf = null;
      window.removeEventListener("resize", resize);
      if(canvas && canvas.parentNode) canvas.parentNode.removeChild(canvas);
    }
  };

})();

window.Background = Background;
