// ============================================================================
//  src/components/layout/animation/backgroundCanvas.js: the drawing code for the site background
// ============================================================================
//
//  WHAT IT IS: plain JavaScript (no React in here) that draws the faint, slow
//  wireframe animation behind the Projects, Problems and Research sections on
//  a <canvas>, in the site's indigo accent. The React component src/components/layout/animation/Background.jsx owns the
//  <canvas> element and simply calls startBackground() from a useEffect.
//
//  MOTIFS (the component picks one per section of the site):
//    "cubes"  -> rotating wireframe cubes
//    "graph"  -> graph traversal (edges "grow" node-to-node, like BFS)
//    "helix"  -> vertical DNA double helix and decorative molecular rings
//
//  ACCESSIBILITY / PERFORMANCE:
//    - pauses when the browser tab is hidden,
//    - honours "prefers-reduced-motion" by drawing a single still frame,
//    - re-colours live when the dark/light theme changes,
//    - returns a cleanup function that removes every listener it added.
// ============================================================================

// Preserve the Research animation phase when its canvas effect switches motion mode.
const researchFrames = new WeakMap();

export function startBackground(canvas, motif, options = {}) {
  // Nothing to do if there is no canvas or the browser cannot draw on it.
  if (!(canvas instanceof HTMLCanvasElement)) return undefined;
  const ctx = canvas.getContext('2d');
  if (!ctx) return undefined;

  let dpr = 1, w = 0, h = 0, raf = null, running = false;
  let reduced = options.reducedMotion ?? window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let researchTime = motif === 'helix' ? researchFrames.get(canvas) ?? 0 : 0;
  let researchTick = null;

  function size() {
    dpr = window.devicePixelRatio || 1;
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    // Draw in CSS pixels on sharp ("Retina") screens: scale every drawing
    // command by the pixel ratio so the motif fills the whole viewport.
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  // ---- theme-driven colours (read live every frame) --------------------
  function colors() {
    let d = document.documentElement.classList.contains('dark');
    return {
      line: d ? '129,140,248' : '79,70,229',
      node: d ? '165,180,252' : '99,102,241',
      glow: d ? '129,140,248' : '99,102,241',
      dim:  d ? '148,163,184' : '100,116,139'
    };
  }

  // ---- shared drawing utilities ---------------------------------------
  function makeProj(cx, cy, ang, tilt, scale) {
    let cy2 = Math.cos(ang), sy2 = Math.sin(ang), ct = Math.cos(tilt), st = Math.sin(tilt);
    return function (x, y, z) {
      let rx = x * cy2 - z * sy2, rz = x * sy2 + z * cy2;
      let ry = y * ct - rz * st; rz = y * st + rz * ct;
      let f = scale / (4.2 - rz);
      return [cx + rx * f, cy + ry * f, rz];
    };
  }
  function dotLine(x0, y0, x1, y1, rgb, al, gap, sz) {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    let dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0);
    let sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let err = dx + dy, step = 0, hs = sz / 2;
    ctx.fillStyle = 'rgba(' + rgb + ',' + al + ')';
    while (true) {
      if (step % gap === 0) ctx.fillRect(x0 - hs, y0 - hs, sz, sz);
      if (x0 === x1 && y0 === y1) break;
      let e2 = 2 * err;
      if (e2 >= dy) { err += dy; x0 += sx; }
      if (e2 <= dx) { err += dx; y0 += sy; }
      step++; if (step > 5000) break;
    }
  }
  function dot(p, rgb, al, sz) {
    let s = sz * (0.7 + 0.6 * (p[2] + 1) / 2);
    ctx.fillStyle = 'rgba(' + rgb + ',' + (al * (0.5 + 0.45 * (p[2] + 1) / 2)) + ')';
    ctx.beginPath(); ctx.arc(p[0], p[1], s, 0, 6.283); ctx.fill();
  }

  // ---- MOTIF: rotating wireframe cubes ---------------------------------
  let cV = [[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]];
  let cE = [[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]];
  function drawCubes(ts, C) {
    ctx.clearRect(0, 0, w, h);
    let cx = w / 2, cy = h / 2, base = Math.min(w, h);
    function cube(ang, tilt, scale, al, gap, sz) {
      let P = makeProj(cx, cy, ang, tilt, scale);
      for (let i = 0; i < cE.length; i++) {
        let pa = P(cV[cE[i][0]][0], cV[cE[i][0]][1], cV[cE[i][0]][2]);
        let pb = P(cV[cE[i][1]][0], cV[cE[i][1]][1], cV[cE[i][1]][2]);
        let dz = (pa[2] + pb[2]) / 2;
        dotLine(pa[0], pa[1], pb[0], pb[1], C.line, al * (0.3 + 0.55 * (dz + 1) / 2), gap, sz);
      }
      for (let v = 0; v < cV.length; v++) dot(P(cV[v][0], cV[v][1], cV[v][2]), C.node, al, sz + 0.2);
    }
    // Perspective makes the outer cube span about 65% of the shorter side.
    cube(ts * 0.00026, 0.42, base * 0.92, 0.85, 6, 1.8);
    cube(-ts * 0.0004 + 2.1, 0.8, base * 0.46, 0.45, 5, 1.4);
  }

  // ---- MOTIF: graph traversal (edges grow node-to-node) ----------------
  let G = null;
  function buildGraph() {
    let div = 210;
    let cols = Math.max(3, Math.round(w / div)), rows = Math.max(2, Math.round(h / (div * 0.9)));
    let nodes = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      let x = (c + 0.5) / cols * w + (Math.random() - 0.5) * (w / cols) * 0.5;
      let y = (r + 0.5) / rows * h + (Math.random() - 0.5) * (h / rows) * 0.5;
      nodes.push({ x: x, y: y, bx: x, by: y, ph: Math.random() * 6.283 });
    }
    let edges = [], lim = Math.min(w / cols, h / rows) * 1.25;
    for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) {
      let d = Math.hypot(nodes[i].bx - nodes[j].bx, nodes[i].by - nodes[j].by);
      if (d < lim) edges.push([i, j]);
    }
    let adj = nodes.map(function () { return []; });
    edges.forEach(function (e, ki) { adj[e[0]].push([e[1], ki]); adj[e[1]].push([e[0], ki]); });
    return { w: w, h: h, nodes: nodes, edges: edges, adj: adj, start: 0, t0: 0, wave: null };
  }
  function bfs(g, sNode) {
    let dist = g.nodes.map(function () { return Infinity; }); dist[sNode] = 0;
    let eTime = g.edges.map(function () { return Infinity; });
    let q = [sNode];
    while (q.length) {
      let u = q.shift();
      for (let a = 0; a < g.adj[u].length; a++) {
        let v = g.adj[u][a][0], ki = g.adj[u][a][1];
        if (dist[v] === Infinity) { dist[v] = dist[u] + 1; eTime[ki] = dist[v]; q.push(v); }
        else eTime[ki] = Math.min(eTime[ki], Math.max(dist[u], dist[v]));
      }
    }
    let mxd = 0; for (let i = 0; i < dist.length; i++) if (dist[i] < Infinity && dist[i] > mxd) mxd = dist[i];
    return { dist: dist, eTime: eTime, max: mxd };
  }
  function egrow(t) { return t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t); }
  function drawGraph(ts, C) {
    ctx.clearRect(0, 0, w, h);
    // Start connecting on entry, then keep the completed purple graph for a
    // minute before starting the next traversal. All durations are milliseconds.
    let STEP = 560, GROW = 460, HOLD = 60000;
    if (!G || G.w !== w || G.h !== h) { G = buildGraph(); G.t0 = ts; G.wave = bfs(G, G.start); }
    let elapsed = ts - G.t0;
    if (!reduced && elapsed >= G.wave.max * STEP + GROW + HOLD) {
      G.start = Math.floor(Math.random() * G.nodes.length);
      G.t0 = ts;
      G.wave = bfs(G, G.start);
      elapsed = 0;
    }
    // Reduced motion gets a fully connected still frame, including highlights.
    if (reduced) elapsed = G.wave.max * STEP + GROW;
    for (let i = 0; i < G.nodes.length; i++) { let n = G.nodes[i]; n.x = n.bx + Math.sin(ts * 0.0006 + n.ph) * 6; n.y = n.by + Math.cos(ts * 0.0007 + n.ph) * 6; }
    for (let kk = 0; kk < G.edges.length; kk++) {
      let e = G.edges[kk], A = G.nodes[e[0]], B = G.nodes[e[1]];
      ctx.strokeStyle = 'rgba(' + C.line + ',0.12)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(B.x, B.y); ctx.stroke();
      let p = egrow((elapsed - G.wave.eTime[kk] * STEP) / GROW);
      if (p > 0) {
        let from = G.wave.dist[e[0]] <= G.wave.dist[e[1]] ? A : B, to = from === A ? B : A;
        let tx = from.x + (to.x - from.x) * p, ty = from.y + (to.y - from.y) * p;
        ctx.strokeStyle = 'rgba(' + C.line + ',0.55)'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(from.x, from.y); ctx.lineTo(tx, ty); ctx.stroke();
        if (p < 1) { ctx.fillStyle = 'rgba(' + C.glow + ',0.9)'; ctx.beginPath(); ctx.arc(tx, ty, 2.2, 0, 6.283); ctx.fill(); }
      }
    }
    for (let m = 0; m < G.nodes.length; m++) {
      let nn = G.nodes[m];
      let pr = egrow((elapsed - G.wave.dist[m] * STEP) / GROW);
      let rad = 2.2 + 2.8 * pr;
      if (pr > 0) {
        ctx.fillStyle = 'rgba(' + C.glow + ',' + (0.18 * pr) + ')';
        ctx.beginPath(); ctx.arc(nn.x, nn.y, rad + 8, 0, 6.283); ctx.fill();
        ctx.strokeStyle = 'rgba(' + C.glow + ',' + (0.65 * pr) + ')'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.arc(nn.x, nn.y, rad + 3, 0, 6.283); ctx.stroke();
      }
      ctx.fillStyle = 'rgba(' + C.node + ',' + (0.4 + 0.55 * pr) + ')';
      ctx.beginPath(); ctx.arc(nn.x, nn.y, rad, 0, 6.283); ctx.fill();
    }
  }

  const hexagon = Array.from({ length: 6 }, (_, i) => {
    const angle = i * Math.PI / 3;
    return [Math.cos(angle), Math.sin(angle)];
  });
  const cornerRings = [
    [-0.35, 0, 1, 0.28],
    [1.07, 0.88, 0.7, 0.23],
    [-0.22, 1.76, 0.78, 0.22],
    [2.13, 0.05, 0.57, 0.18],
    [1.14, 2.34, 0.5, 0.16],
    [-0.93, 2.93, 0.49, 0.17],
    [2.42, 1.58, 0.47, 0.17],
    [3.11, 0.85, 0.35, 0.13],
    [2.27, 2.78, 0.41, 0.14],
  ];

  function drawMolecularCorners(ts, C) {
    const unit = Math.min(w, h) * 0.0875;
    const insetX = w * 0.055;
    const insetY = h * 0.14;
    ctx.save();
    ctx.lineWidth = Math.max(1, unit * 0.028);
    ctx.lineJoin = 'round';

    for (const direction of [1, -1]) {
      const anchorX = direction === 1 ? insetX : w - insetX;
      const anchorY = direction === 1 ? insetY : h - insetY;
      const drift = ts * 0.00065 + direction * 1.2;
      for (const [index, [offsetX, offsetY, scale, opacity]] of cornerRings.entries()) {
        const phase = drift + index * 0.71;
        const x = anchorX + direction * (offsetX + Math.sin(phase) * 0.09) * unit;
        const y = anchorY + direction * (offsetY + Math.cos(phase) * 0.07) * unit;
        const radius = unit * scale;
        const fade = 1 + Math.sin(phase * 0.8) * 0.1;
        ctx.beginPath();
        for (const [i, [dx, dy]] of hexagon.entries()) {
          const vertexX = x + direction * radius * dx;
          const vertexY = y + direction * radius * dy;
          if (i === 0) ctx.moveTo(vertexX, vertexY);
          else ctx.lineTo(vertexX, vertexY);
        }
        ctx.closePath();
        ctx.strokeStyle = `rgba(${C.line},${opacity * fade})`;
        ctx.stroke();

        const [nodeX, nodeY] = hexagon[5];
        ctx.beginPath();
        ctx.arc(x + direction * radius * nodeX, y + direction * radius * nodeY, radius * 0.105, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${C.node},${(opacity + 0.08) * fade})`;
        ctx.fill();
      }
    }
    ctx.restore();
  }

  // A stylised, right-handed B-DNA helix. The two backbones are offset to
  // suggest the major and minor grooves. Two turns contain 21 paired steps.
  function drawHelix(ts, C) {
    ctx.clearRect(0, 0, w, h);
    drawMolecularCorners(ts, C);
    if (!w || !h) return;

    const radius = Math.min(w * 0.265, 175);
    const rise = radius * 0.34;
    const twist = 2 * Math.PI / 10.5;
    const rotation = (ts % 9000) / 9000 * 2 * Math.PI;
    const samplesPerPair = 4;
    const first = Math.floor(-radius / rise) * samplesPerPair;
    const last = Math.ceil((h + radius) / rise) * samplesPerPair;
    const lineScale = Math.max(0.65, Math.min(radius / 135, 1.25));
    const firstStrand = [];
    const secondStrand = [];

    function project(angle, y) {
      const depth = -Math.sin(angle);
      return {
        x: w / 2 + Math.cos(angle) * radius * (1 + depth * 0.09),
        y: y + depth * radius * 0.13,
        depth,
      };
    }

    for (let i = first; i <= last; i++) {
      const step = i / samplesPerPair;
      const angle = rotation - step * twist;
      const y = step * rise;
      firstStrand.push(project(angle, y));
      secondStrand.push(project(angle + Math.PI * 0.77, y));
    }

    function stroke(from, to, color, opacity, width) {
      ctx.strokeStyle = `rgba(${color},${opacity})`;
      ctx.lineWidth = width * lineScale;
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(to.x, to.y);
      ctx.stroke();
    }

    function between(a, b, t) {
      return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
    }

    function drawBackbones(front) {
      for (const strand of [firstStrand, secondStrand]) {
        for (let i = 1; i < strand.length; i++) {
          const a = strand[i - 1], b = strand[i];
          const depth = (a.depth + b.depth) / 2;
          if ((depth >= 0) !== front) continue;
          const light = (depth + 1) / 2;
          stroke(a, b, C.line, 0.14 + light * 0.52, 1 + light * 2.2);
        }

        // Beads mark the repeated attachment points along each backbone.
        for (let i = 0; i < strand.length; i += samplesPerPair) {
          const point = strand[i];
          if ((point.depth >= 0) !== front) continue;
          const light = (point.depth + 1) / 2;
          ctx.beginPath();
          ctx.arc(point.x, point.y, (1.55 + light * 1.8) * lineScale, 0, 2 * Math.PI);
          ctx.fillStyle = `rgba(${C.node},${0.2 + light * 0.59})`;
          ctx.fill();
        }
      }
    }

    ctx.save();
    ctx.lineCap = 'round';
    drawBackbones(false);
    for (let i = 0; i < firstStrand.length; i += samplesPerPair) {
      const a = firstStrand[i], b = secondStrand[i];
      const nearA = (a.depth + 1) / 2;
      const nearB = (b.depth + 1) / 2;
      const innerA = between(a, b, 0.47);
      const innerB = between(a, b, 0.53);
      stroke(between(a, b, 0.025), innerA, C.line, 0.23 + nearA * 0.28, 1.8 + nearA * 1.1);
      stroke(innerB, between(a, b, 0.975), C.node, 0.23 + nearB * 0.34, 1.8 + nearB * 1.1);
      stroke(innerA, innerB, C.line, 0.26, 0.9);
    }
    drawBackbones(true);
    ctx.restore();
  }

  // ---- pick the drawing function for the requested motif ---------------
  const motifs = { cubes: drawCubes, graph: drawGraph, helix: drawHelix };
  const draw = motifs[motif] || drawCubes;

  // ---- loop + lifecycle -----------------------------------------------
  function frame(ts) {
    if (!running) return;
    if (motif === 'helix') {
      if (researchTick !== null) researchTime += ts - researchTick;
      researchTick = ts;
    }
    draw(motif === 'helix' ? researchTime : ts, colors());
    raf = requestAnimationFrame(frame);
  }
  function play() { if (running || reduced) return; running = true; raf = requestAnimationFrame(frame); }
  function pause() { running = false; researchTick = null; if (raf) cancelAnimationFrame(raf); raf = null; }

  size();
  if (reduced) { draw(researchTime, colors()); } else { play(); }

  function onResize() { size(); G = null; if (reduced) draw(researchTime, colors()); }
  function onVis() { if (document.hidden) pause(); else play(); }
  window.addEventListener('resize', onResize);
  document.addEventListener('visibilitychange', onVis);

  // Re-colour immediately when the theme toggle flips the .dark class.
  let themeObs = new MutationObserver(function () { if (reduced) draw(researchTime, colors()); });
  themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

  // Hand back a "cleanup" function. React calls it when the motif changes or
  // the component is removed, so listeners and animation frames never pile up.
  return function stopBackground() {
    pause();
    if (motif === 'helix') researchFrames.set(canvas, researchTime);
    window.removeEventListener('resize', onResize);
    document.removeEventListener('visibilitychange', onVis);
    themeObs.disconnect();
  };
}
