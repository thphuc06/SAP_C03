(function () {
  'use strict';

  const EPS = 1e-6;
  const GAP = 4;
  const PORT_GAP = 8;
  const MIN_PORT_GAP = 5;
  // Leaving or entering a node on the side turned away from the other end (a loop around it).
  const BACK_COST = 300;
  const LANE_GAP = 7;
  const BORDER_GAP = 8;
  const APPROACH = 9;
  const BEND_COST = 14;
  const CROSS_COST = 230;
  const SIDES = [[1, 0], [0, 1], [-1, 0], [0, -1]];
  const groupStyles = {
    cloud: ['AWS-Cloud', '#232F3E'], region: ['Region', '#00868A', 1], vpc: ['Virtual-private-cloud-VPC', '#7B3FE4'],
    public: ['Public-subnet', '#5A7A0F'], private: ['Private-subnet', '#00868A'], account: ['AWS-Account', '#E7157B'],
    onprem: ['Corporate-data-center', '#7D8998'], asg: ['Auto-Scaling-group', '#ED7100', 1], az: [null, '#147EBA', 1],
    ou: [null, '#E7157B', 1], org: [null, '#E7157B', 1], spot: ['Spot-Fleet', '#ED7100'], server: ['Server-contents', '#7D8998'],
    ec2: ['EC2-instance-contents', '#ED7100'], edge: [null, '#ED7100', 1], box: [null, '#7D8998', 1]
  };
  const cache = new WeakMap();
  const compareId = (a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : a.index - b.index;
  const clamp = (value, low, high) => Math.max(low, Math.min(value, high));
  const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const pad = (box, amount) => [box[0] - amount, box[1] - amount, box[2] + amount, box[3] + amount];
  const overlaps = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];

  // A trailing lone digit or capital letter ("EC2 1", "Account - B") is the node's index: join it
  // with a hyphen so it never wraps onto a line of its own. Two-digit names such as "Route 53" stay.
  const tidyLabel = text => String(text || '').replace(/(\w)\s*(?:-\s*)?\s([A-Z1-9])$/, '$1-$2');

  // Text is measured with the font the page renders (Inter). Outside a browser (the layout
  // checker runs in Node) Inter's advance widths stand in, in hundredths of the font size, for the
  // printable ASCII characters at weights 400 and 600, plus 3% to cover kerning and rounding.
  const FONT = 'Inter, system-ui, -apple-system, "Segoe UI", sans-serif';
  const ADVANCE = {
    400: [28,29,47,63,64,98,64,30,36,36,50,66,29,46,29,36,63,41,61,62,65,59,62,57,62,62,29,30,66,66,66,51,97,69,65,73,72,60,59,75,74,27,57,67,57,90,75,76,64,76,64,64,65,74,69,99,68,68,63,36,36,36,47,46,32,56,61,57,61,58,37,61,59,24,24,55,24,88,59,60,61,61,38,53,33,59,56,82,55,56,55,43,33,43,66],
    600: [25,32,52,64,65,100,66,33,37,37,54,67,32,47,32,38,66,42,62,64,67,61,64,58,64,64,32,33,67,67,67,54,100,73,66,74,72,61,59,75,75,28,58,70,57,92,76,77,65,77,65,65,66,74,73,102,72,71,65,37,38,37,48,47,35,57,62,58,62,59,39,63,61,26,26,57,26,90,61,61,62,62,40,55,35,61,59,84,57,59,57,45,36,45,67]
  };
  const estimate = (text, fs, weight) => {
    const table = ADVANCE[weight >= 600 ? 600 : 400];
    let sum = 0;
    for (const ch of text) sum += table[ch.charCodeAt(0) - 32] ?? 64;
    return sum * fs / 100 * 1.03;
  };
  const widths = new Map();
  let ctx;
  function measure(text, fs, weight = 600) {
    text = String(text || '');
    if (!text) return 0;
    const key = `${weight}|${fs}|${text}`;
    let width = widths.get(key);
    if (width === undefined) {
      if (ctx === undefined) {
        try { ctx = typeof document !== 'undefined' && document.createElement('canvas').getContext('2d') || null; } catch { ctx = null; }
      }
      if (ctx) {
        ctx.font = `${weight} ${fs}px ${FONT}`;
        width = ctx.measureText(text).width;
      } else width = estimate(text, fs, weight);
      if (widths.size > 4000) widths.clear();
      widths.set(key, width);
    }
    return width;
  }

  // Shorten text with an ellipsis until it fits the width.
  function fit(text, width, fs, weight) {
    if (measure(text, fs, weight) <= width) return text;
    let cut = text.length;
    while (cut > 1 && measure(text.slice(0, cut - 1).trimEnd() + '…', fs, weight) > width) cut--;
    return text.slice(0, cut - 1).trimEnd() + '…';
  }

  // Break text into at most `lines` lines no wider than `width` pixels. Words never split; a word
  // wider than the line keeps a line to itself, and text past the last line ends in an ellipsis.
  function wrap(text, lines, width, fs, weight = 600) {
    const out = [''];
    const words = String(text || '').split(/\s+/).filter(Boolean);
    for (const [i, word] of words.entries()) {
      const last = out.length - 1, next = (out[last] + ' ' + word).trim();
      if (measure(next, fs, weight) <= width || !out[last]) { out[last] = next; continue; }
      if (out.length === lines) {
        out[last] = fit([out[last], ...words.slice(i)].join(' '), width, fs, weight);
        return out;
      }
      out.push(word);
    }
    return out;
  }

  function sizing(u) {
    const fs = u < 56 ? 10 : u < 80 ? 11 : 12;
    return { u, isz: Math.max(20, Math.min(48, u * .6)), fs, lh: fs + 2,
      maxc: Math.max(7, Math.floor(u * 1.8 / (fs * .56))) };
  }

  // Nodes joined by an edge that the author placed almost in line (a fraction of a cell apart)
  // are put exactly in line, so the edge between them runs straight instead of jogging. Each
  // chain of such nodes takes its most common value, or its median when every value differs. A
  // node keeps its place when the move would push its caption across a group border.
  const SNAP = .3;
  const normalized = new WeakMap();
  const nodeBox = n => [n.x - .35, n.y - .05, n.x + 1.35, n.y + (n.sub ? 1.45 : 1.25)];
  function bordersCut(box, groups) {
    let cuts = 0;
    for (const g of groups) {
      const r = [g.x, g.y, g.x + g.w, g.y + g.h];
      for (const axis of [0, 1]) for (const at of [r[axis], r[axis + 2]]) {
        const other = 1 - axis;
        if (at > box[axis] + EPS && at < box[axis + 2] - EPS && box[other] < r[other + 2] && box[other + 2] > r[other]) cuts++;
      }
    }
    return cuts;
  }
  function normalize(a) {
    let out = normalized.get(a);
    if (out) return out;
    const nodes = (a.nodes || []).map(n => ({ ...n })), groups = a.groups || [];
    const index = new Map(nodes.map((n, i) => [n.id, i]));
    for (const key of ['x', 'y']) {
      const parent = nodes.map((_, i) => i);
      const root = i => parent[i] === i ? i : (parent[i] = root(parent[i]));
      for (const e of a.edges || []) {
        const i = index.get(e.from), j = index.get(e.to);
        if (i === undefined || j === undefined || !Number.isFinite(nodes[i][key]) || !Number.isFinite(nodes[j][key])) continue;
        if (Math.abs(nodes[i][key] - nodes[j][key]) <= SNAP + EPS) parent[root(i)] = root(j);
      }
      const chains = new Map();
      nodes.forEach((n, i) => {
        const r = root(i);
        if (!chains.has(r)) chains.set(r, []);
        chains.get(r).push(n);
      });
      for (const chain of chains.values()) {
        const values = chain.map(n => n[key]).sort((p, q) => p - q);
        if (new Set(values).size < 2 || values[values.length - 1] - values[0] > SNAP * 2 + EPS) continue;
        const counts = new Map();
        for (const v of values) counts.set(v, (counts.get(v) || 0) + 1);
        const top = Math.max(...counts.values()), modes = [...counts].filter(([, c]) => c === top).map(([v]) => v);
        const target = modes.length === 1 ? modes[0] : values[Math.floor((values.length - 1) / 2)];
        for (const n of chain) {
          const moved = { ...n, [key]: target };
          if (bordersCut(nodeBox(moved), groups) <= bordersCut(nodeBox(n), groups)) n[key] = target;
        }
      }
    }
    out = { ...a, nodes };
    normalized.set(a, out);
    return out;
  }

  function contentBounds(a) {
    a = normalize(a);
    let left = a.w, top = a.h, right = 0, bottom = 0;
    function extend(x, y, r, b) {
      left = Math.min(left, x);
      top = Math.min(top, y);
      right = Math.max(right, r);
      bottom = Math.max(bottom, b);
    }
    // a spec may reserve its own content box (step flows reserve room for long captions)
    if (a.bounds) extend(...a.bounds);
    for (const g of a.groups || []) extend(g.x, g.y, g.x + g.w, g.y + g.h);
    for (const n of a.nodes || []) extend(n.x - .35, n.y - .05, n.x + 1.35, n.y + (n.sub ? 1.45 : 1.25));
    for (const n of a.notes || []) {
      const width = n.w || 3;
      extend(n.x, n.y, n.x + width, n.y + Math.max(.8, String(n.text).length / (width * 9)));
    }
    return [Math.max(0, left - .15), Math.max(0, top - .15), Math.min(a.w, right + .15), Math.min(a.h, bottom + .15)];
  }

  function segment(p, q) {
    const dx = q[0] - p[0], dy = q[1] - p[1];
    return { p, q, dx, dy, axis: Math.abs(dy) < EPS ? 0 : Math.abs(dx) < EPS ? 1 : -1,
      left: Math.min(p[0], q[0]), right: Math.max(p[0], q[0]),
      top: Math.min(p[1], q[1]), bottom: Math.max(p[1], q[1]), len: Math.hypot(dx, dy) };
  }

  function segments(pts) {
    return pts.slice(1).map((q, i) => segment(pts[i], q));
  }

  function hitsBox(s, box) {
    if (s.right <= box[0] + EPS || s.left >= box[2] - EPS || s.bottom <= box[1] + EPS || s.top >= box[3] - EPS) return false;
    if (s.axis >= 0) return true;
    const a = (box[0] - s.p[0]) / s.dx, b = (box[2] - s.p[0]) / s.dx;
    const c = (box[1] - s.p[1]) / s.dy, d = (box[3] - s.p[1]) / s.dy;
    return Math.min(1, Math.max(a, b), Math.max(c, d)) - Math.max(0, Math.min(a, b), Math.min(c, d)) > EPS;
  }

  function simplify(points) {
    const pts = [];
    for (const q of points) {
      const p = pts[pts.length - 1];
      if (p && distance(p, q) < EPS) continue;
      if (pts.length > 1) {
        const r = pts[pts.length - 2];
        const dx = p[0] - r[0], dy = p[1] - r[1], ex = q[0] - p[0], ey = q[1] - p[1];
        if (Math.abs(dx * ey - dy * ex) < EPS && dx * ex + dy * ey > 0) pts.pop();
      }
      pts.push(q);
    }
    return pts;
  }

  function roundedPath(pts) {
    if (!pts.length) return '';
    const out = [`M${pts[0].join(' ')}`];
    for (let i = 1; i < pts.length - 1; i++) {
      const p = pts[i - 1], q = pts[i], r = pts[i + 1];
      const a = distance(p, q), b = distance(q, r), radius = Math.min(8, a / 2, b / 2);
      if (radius < EPS) continue;
      const start = q.map((v, k) => v + (p[k] - v) * radius / a);
      const end = q.map((v, k) => v + (r[k] - v) * radius / b);
      out.push(`L${start.join(' ')} Q${q.join(' ')} ${end.join(' ')}`);
    }
    if (pts.length > 1) out.push(`L${pts[pts.length - 1].join(' ')}`);
    return out.join(' ');
  }

  // A straight edge less than SHALLOW degrees off level or plumb reads as a crooked line, not
  // a diagonal: it is drawn level or plumb, or with right-angle bends when the nodes do not line up.
  const SHALLOW = 15;
  function shallow(from, to) {
    const angle = Math.atan2(Math.abs(to[1] - from[1]), Math.abs(to[0] - from[0])) * 180 / Math.PI;
    return Math.min(angle, 90 - angle) < SHALLOW;
  }

  function sideOf(from, to) {
    const dx = to[0] - from[0], dy = to[1] - from[1];
    return Math.abs(dx) >= Math.abs(dy) ? (dx < 0 ? 2 : 0) : (dy < 0 ? 3 : 1);
  }

  function hintPoints(from, to, route) {
    const [ax, ay] = from, [bx, by] = to, mx = (ax + bx) / 2, my = (ay + by) / 2;
    switch (route) {
      case 'hv': return simplify([from, [bx, ay], to]);
      case 'vh': return simplify([from, [ax, by], to]);
      case 'hvh': return simplify([from, [mx, ay], [mx, by], to]);
      case 'vhv': return simplify([from, [ax, my], [bx, my], to]);
      default: return simplify([from, to]);
    }
  }

  // The transverse coordinate is y on left/right and x on top/bottom.
  function port(node, side, cross) {
    const [l, t, r, b] = node.icon, axis = (side + 1) % 2;
    cross = clamp(cross, node.icon[axis], node.icon[axis + 2]);
    if (side === 0) return [r + GAP, cross];
    if (side === 1) return [cross, (node.label?.[3] ?? b) + GAP];
    if (side === 2) return [l - GAP, cross];
    return [cross, t - GAP];
  }

  function preparePorts(edges) {
    const buckets = new Map();
    for (const edge of edges) {
      if (!edge.fromNode || !edge.toNode) continue;
      const from = edge.fromNode.center, to = edge.toNode.center;
      const shape = hintPoints(from, to, edge.route);
      const last = shape.length - 1;
      const ends = [[edge.fromNode, edge.toNode, shape[1] || [from[0] + 1, from[1]]],
        [edge.toNode, edge.fromNode, shape[last - 1] || [to[0], to[1] - 1]]];
      edge.ends = ends.map(([node, peer, toward], index) => {
        const side = sideOf(node.center, toward), across = (side + 1) % 2;
        const terminal = { node, peer, side, edge, index, preferred: node.center[across] };
        // A near-level or near-plumb straight edge is drawn exactly level or plumb, so both ends
        // aim for the same coordinate. A deliberate diagonal aims along the line between centres.
        if (last === 1 && shallow(from, to)) terminal.preferred = (node.center[across] + peer.center[across]) / 2;
        else if (last === 1) {
          const axis = side % 2, stop = port(node, side, 0)[axis];
          const delta = toward[axis] - node.center[axis];
          if (Math.abs(delta) > EPS) terminal.preferred += (toward[across] - node.center[across]) * (stop - node.center[axis]) / delta;
        }
        const key = `${node.index}:${side}`;
        if (!buckets.has(key)) buckets.set(key, []);
        buckets.get(key).push(terminal);
        return terminal;
      });
    }
    for (const bucket of buckets.values()) {
      const { node, side } = bucket[0], across = (side + 1) % 2;
      bucket.sort((a, b) => terminalOrder(a, b, across));
      const start = node.icon[across], end = node.icon[across + 2];
      // Ports sit PORT_GAP apart, closer (down to MIN_PORT_GAP) when a small icon has many edges on one side.
      const gap = node.gaps[side] = Math.min(PORT_GAP, Math.max(MIN_PORT_GAP, (end - start) / bucket.length));
      const span = (bucket.length - 1) * gap;
      const center = bucket.length === 1 ? bucket[0].preferred : node.center[across];
      const first = clamp(center - span / 2, start, Math.max(start, end - span));
      bucket.forEach((terminal, i) => { terminal.preferred = first + i * gap; });
    }
  }

  function terminalOrder(a, b, across) {
    const transverse = a.peer.center[across] - b.peer.center[across];
    if (transverse) return transverse;
    const axis = 1 - across, origin = a.node.center[axis];
    const depth = Math.abs(a.peer.center[axis] - origin) - Math.abs(b.peer.center[axis] - origin);
    // For aligned peers, the port farther in the direction of the turn goes to
    // the nearer peer. Its elbow can then turn before the longer run.
    const toward = Math.sign(a.node.center[across] - a.peer.center[across]);
    return depth * toward || compareId(a.edge, b.edge) || a.index - b.index;
  }

  function portsFor(terminal, allocated) {
    const { node, peer } = terminal;
    const facing = sideOf(node.center, peer.center);
    const choices = [...new Set([terminal.side, facing, (facing + 1) % 4, (facing + 3) % 4, (facing + 2) % 4])];
    return choices.flatMap(side => {
      const across = (side + 1) % 2;
      let low = node.icon[across], high = node.icon[across + 2];
      const gap = node.gaps[side];
      for (const taken of allocated[node.index][side]) {
        if (terminalOrder(terminal, taken.terminal, across) < 0) high = Math.min(high, taken.cross - gap);
        else low = Math.max(low, taken.cross + gap);
      }
      if (low > high + EPS) return [];
      const cross = clamp(side === terminal.side ? terminal.preferred : node.center[across], low, high);
      return [{ ...portAt(node, side, cross), terminal, low, high,
        preference: side === terminal.side ? 0 : side === (facing + 2) % 4 ? BACK_COST : terminal.edge.route === 'straight' ? 7 : 14 }];
    });
  }

  function portAt(node, side, cross) {
    const p = port(node, side, cross), [dx, dy] = SIDES[side];
    return { side, cross, p, tip: [p[0] + dx * APPROACH, p[1] + dy * APPROACH] };
  }

  // A straight edge is one level or plumb segment between facing sides whose free port ranges
  // overlap. The shared coordinate is the one nearest the line between the two centres.
  function straightRoute(edge, starts, ends, context, others) {
    let best = null;
    for (const start of starts) for (const end of ends) {
      if (end.side !== (start.side + 2) % 4) continue;
      const axis = start.side % 2, across = 1 - axis, dir = SIDES[start.side][axis];
      const low = Math.max(start.low, end.low), high = Math.min(start.high, end.high);
      if (low > high + EPS) continue;
      // Try the coordinate nearest the centre line first, then the rest of the shared range.
      const a = start.terminal.node.center[across], b = end.terminal.node.center[across], mid = clamp((a + b) / 2, low, high);
      const tries = [mid, (low + high) / 2, low, high, ...[1, 2, 3].flatMap(k => [mid - k * 4, mid + k * 4])];
      for (const [k, at] of tries.entries()) {
        if (at < low - EPS || at > high + EPS) continue;
        const s = { ...start, ...portAt(start.terminal.node, start.side, at) };
        const e = { ...end, ...portAt(end.terminal.node, end.side, at) };
        if ((e.p[axis] - s.p[axis]) * dir < 2 * APPROACH) break;
        const pts = [s.p, e.p], bias = s.preference + e.preference + (k ? Math.abs(at - mid) * .5 : 0);
        const score = bias + pathCost(pts, context, others, true, (best?.score ?? Infinity) - bias);
        if (score < (best?.score ?? Infinity)) best = { pts, start: s, end: e, score };
      }
    }
    return best;
  }

  function slantRoute(starts, ends, context, others) {
    let best = null;
    for (const start of starts) for (const end of ends) {
      const pts = [start.p, end.p];
      if (!leavesInDirection(pts, start, end)) continue;
      const score = start.preference + end.preference + pathCost(pts, context, others, false);
      if (score < (best?.score ?? Infinity)) best = { pts, start, end, score };
    }
    return best;
  }

  function routedHint(edge, start, end) {
    if (!start || !end || start.side !== edge.ends[0].side || end.side !== edge.ends[1].side) return null;
    const pts = hintPoints(start.p, end.p, edge.route);
    if (!leavesInDirection(pts, start, end)) return null;
    return { pts, start, end };
  }

  function borderRun(s, borders) {
    if (s.axis < 0) return 0;
    const across = 1 - s.axis, at = s.p[across];
    const low = s.axis === 0 ? s.left : s.top, high = s.axis === 0 ? s.right : s.bottom;
    let run = 0;
    for (const b of borders[s.axis]) {
      if (Math.abs(at - b.at) < BORDER_GAP - EPS) run += Math.max(0, Math.min(high, b.high) - Math.max(low, b.low));
    }
    return run;
  }

  function intersects(s, t, cross) {
    const rx = t.p[0] - s.p[0], ry = t.p[1] - s.p[1];
    const a = (rx * t.dy - ry * t.dx) / cross, b = (rx * s.dy - ry * s.dx) / cross;
    return a >= -EPS && a <= 1 + EPS && b >= -EPS && b <= 1 + EPS;
  }

  function parallelRun(s, t, gapLimit) {
    const x = t.p[0] - s.p[0], y = t.p[1] - s.p[1];
    const gap = Math.abs(x * s.dy - y * s.dx) / s.len;
    if (gap >= gapLimit - EPS) return 0;
    const a = (x * s.dx + y * s.dy) / s.len, b = a + (t.dx * s.dx + t.dy * s.dy) / s.len;
    const run = Math.min(s.len, Math.max(a, b)) - Math.max(0, Math.min(a, b));
    return gap < EPS && run >= -EPS ? Infinity : Math.max(0, run);
  }

  // Penalize nearby parallel runs as well as exact overlap. A touch between collinear
  // segments is forbidden, even with no overlap, since it reads as a single edge.
  function segmentCost(s, others, borders, strict, limit, obstacles) {
    for (const box of obstacles) if (hitsBox(s, box)) return Infinity;
    const border = borderRun(s, borders);
    if (strict && border > EPS) return Infinity;
    let cost = s.len + border * 8;
    for (const t of others) {
      if (t.left > s.right + LANE_GAP || t.right < s.left - LANE_GAP || t.top > s.bottom + LANE_GAP || t.bottom < s.top - LANE_GAP) continue;
      const cross = s.dx * t.dy - s.dy * t.dx;
      if (Math.abs(cross) < EPS) {
        const run = parallelRun(s, t, LANE_GAP);
        if (run === Infinity || (strict && run > EPS)) return Infinity;
        cost += run * 20;
      } else if (!(t.left > s.right + EPS || t.right < s.left - EPS || t.top > s.bottom + EPS || t.bottom < s.top - EPS) && intersects(s, t, cross)) {
        cost += CROSS_COST;
      }
      if (cost > limit) return Infinity;
    }
    return cost;
  }

  function pathCost(pts, context, others, strict = false, best = Infinity) {
    if (pts.length < 2) return Infinity;
    let cost = (pts.length - 2) * BEND_COST;
    for (let i = 1; i < pts.length; i++) {
      cost += segmentCost(segment(pts[i - 1], pts[i]), others, context.borders, strict, best - cost, context.boxes);
      if (cost >= best) return Infinity;
    }
    return cost;
  }

  function leavesInDirection(points, start, end) {
    const n = points.length, p = points[0], q = points[n - 1];
    if (n < 2 || sideOf(p, points[1]) !== start.side || sideOf(q, points[n - 2]) !== end.side) return false;
    if (n > 2 && (distance(p, points[1]) < APPROACH - EPS || distance(q, points[n - 2]) < APPROACH - EPS)) return false;
    for (let i = 2; i < n; i++) {
      const a = sideOf(points[i - 2], points[i - 1]), b = sideOf(points[i - 1], points[i]);
      if (Math.abs(a - b) === 2) return false;
    }
    return true;
  }

  function simpleRoute(context, starts, ends, others, best, wide, strict = false) {
    const bounds = context.bounds;
    let chosen = null;
    function consider(start, end, points) {
      const pts = simplify([start.p, ...points, end.p]);
      if (!leavesInDirection(pts, start, end)) return;
      const bias = start.preference + end.preference;
      const score = bias + pathCost(pts, context, others, strict, best - bias);
      if (score < best) {
        best = score;
        chosen = { pts, start, end, score };
      }
    }
    const fixedLanes = [0, 1].map(axis => {
      if (!wide) return [];
      const values = new Set([bounds[axis], bounds[axis + 2]]);
      for (const box of context.boxes) {
        values.add(box[axis] - .25);
        values.add(box[axis + 2] + .25);
      }
      for (const b of context.borders[1 - axis]) {
        values.add(b.at - BORDER_GAP);
        values.add(b.at + BORDER_GAP);
      }
      for (const s of others) if (s.axis === 1 - axis) {
        values.add(s.p[axis] - LANE_GAP);
        values.add(s.p[axis] + LANE_GAP);
      }
      return [...values];
    });
    function lanes(axis, p, q) {
      const low = bounds[axis], high = bounds[axis + 2], middle = (p[axis] + q[axis]) / 2;
      const values = new Set([middle, p[axis], q[axis], middle - 8, middle + 8, middle - 16, middle + 16, ...fixedLanes[axis]]);
      return [...values].filter(v => v >= low - EPS && v <= high + EPS);
    }
    const facesLane = (port, axis, at, inset = 0) => port.side % 2 !== axis ||
      (at - port.p[axis]) * SIDES[port.side][axis] >= inset - EPS;
    const validStubs = new Set([...starts, ...ends].filter(p => Number.isFinite(
      segmentCost(segment(p.p, p.tip), others, context.borders, strict, Infinity, context.boxes))));
    const pairs = starts.flatMap(start => ends.map(end => [start, end]));
    for (const [start, end] of pairs) {
      const p = start.p, q = end.p;
      const minLength = Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]);
      const bias = start.preference + end.preference;
      if (minLength + bias >= best) continue;
      if (Math.abs(p[0] - q[0]) < EPS || Math.abs(p[1] - q[1]) < EPS) consider(start, end, []);
      consider(start, end, [[q[0], p[1]]]);
      consider(start, end, [[p[0], q[1]]]);
      if (start.side % 2 === 0 && end.side % 2 === 0) for (const x of lanes(0, p, q)) {
        if (facesLane(start, 0, x, APPROACH) && facesLane(end, 0, x, APPROACH)) consider(start, end, [[x, p[1]], [x, q[1]]]);
      }
      if (start.side % 2 === 1 && end.side % 2 === 1) for (const y of lanes(1, p, q)) {
        if (facesLane(start, 1, y, APPROACH) && facesLane(end, 1, y, APPROACH)) consider(start, end, [[p[0], y], [q[0], y]]);
      }
      if (!validStubs.has(start) || !validStubs.has(end)) continue;
      const s = start.tip, t = end.tip;
      const stubLength = 2 * APPROACH + bias;
      if (wide) {
        for (const x of lanes(0, s, t)) {
          if (stubLength + Math.abs(s[1] - t[1]) + Math.abs(s[0] - x) + Math.abs(t[0] - x) >= best) continue;
          if (facesLane(start, 0, x, APPROACH) && facesLane(end, 0, x, APPROACH)) consider(start, end, [s, [x, s[1]], [x, t[1]], t]);
        }
        for (const y of lanes(1, s, t)) {
          if (stubLength + Math.abs(s[0] - t[0]) + Math.abs(s[1] - y) + Math.abs(t[1] - y) >= best) continue;
          if (facesLane(start, 1, y, APPROACH) && facesLane(end, 1, y, APPROACH)) consider(start, end, [s, [s[0], y], [t[0], y], t]);
        }
      } else {
        consider(start, end, [s, [t[0], s[1]], t]);
        consider(start, end, [s, [s[0], t[1]], t]);
      }
    }
    return chosen;
  }

  class MinHeap {
    items = [];

    push(item) {
      const items = this.items;
      let i = items.length;
      items.push(item);
      while (i > 0) {
        const parent = (i - 1) >> 1;
        if (items[parent].rank <= item.rank) break;
        items[i] = items[parent];
        i = parent;
      }
      items[i] = item;
    }

    pop() {
      const items = this.items, first = items[0], last = items.pop();
      if (!items.length) return first;
      let i = 0;
      while (i * 2 + 1 < items.length) {
        let child = i * 2 + 1;
        if (items[child + 1]?.rank < items[child].rank) child++;
        if (last.rank <= items[child].rank) break;
        items[i] = items[child];
        i = child;
      }
      items[i] = last;
      return first;
    }
  }

  // Search a coarse orthogonal grid when three or fewer intermediate bends are
  // insufficient. Insert the exact port approaches as grid lines to avoid snapping ports.
  function searchGrid(context, starts, ends, others, strict) {
    if (!starts.length || !ends.length) return null;
    const step = clamp(context.u / 8, 6, 12), { bounds, borders, boxes } = context;
    const colsEstimate = Math.max(1, (bounds[2] - bounds[0]) / step);
    const rowsEstimate = Math.max(1, (bounds[3] - bounds[1]) / step);
    if (colsEstimate * rowsEstimate > 30000) return null;
    const terminals = [...starts, ...ends];
    const axes = [0, 1].map(axis => {
      const low = bounds[axis], high = bounds[axis + 2];
      const fixed = terminals.map(p => p.tip[axis]);
      const lines = new Set([low, high, ...fixed]);
      for (let v = low + step; v < high; v += step) if (fixed.every(x => Math.abs(x - v) > .1)) lines.add(v);
      return [...lines].sort((a, b) => a - b);
    });
    const [xs, ys] = axes, cols = xs.length, size = cols * ys.length;
    if (size > 30000) return null;
    const point = index => [xs[index % cols], ys[Math.floor(index / cols)]];
    const indexOf = p => ys.indexOf(p[1]) * cols + xs.indexOf(p[0]);
    const deltas = [1, cols, -1, -cols];
    const terminalCost = t => segmentCost(segment(t.p, t.tip), others, borders, strict, Infinity, boxes) + t.preference;
    const targets = new Map();
    for (const end of ends) {
      const index = indexOf(end.tip), cost = terminalCost(end);
      if (!Number.isFinite(cost)) continue;
      if (!targets.has(index)) targets.set(index, []);
      targets.get(index).push({ end, cost });
    }
    if (!targets.size) return null;

    const heap = new MinHeap(), scores = new Float64Array(size * 4).fill(Infinity);
    const parents = new Int32Array(size * 4).fill(-1), sources = new Map();
    const finishPoints = [...targets.keys()].map(point);
    const push = (state, p, cost, parent) => {
      if (cost >= scores[state]) return false;
      const h = Math.min(...finishPoints.map(q => Math.abs(q[0] - p[0]) + Math.abs(q[1] - p[1])));
      scores[state] = cost;
      parents[state] = parent;
      heap.push({ state, rank: cost + h, cost });
      return true;
    };
    for (const start of starts) {
      const state = indexOf(start.tip) * 4 + start.side;
      if (push(state, start.tip, terminalCost(start), -1)) sources.set(state, start);
    }
    let best = Infinity, route = null;
    for (let visited = 0; heap.items.length && visited < 5000; visited++) {
      const { state, rank, cost } = heap.pop();
      if (rank >= best) break;
      if (cost !== scores[state]) continue;
      const index = state >> 2, direction = state % 4, p = point(index);
      for (const { end, cost: finish } of targets.get(index) || []) {
        if (direction === end.side) continue;
        const score = cost + finish + (Math.abs(direction - end.side) === 2 ? 0 : BEND_COST);
        if (score >= best) continue;
        const path = [];
        let cursor = state;
        while (parents[cursor] >= 0) {
          path.push(point(cursor >> 2));
          cursor = parents[cursor];
        }
        const start = sources.get(cursor);
        const pts = simplify([start.p, start.tip, ...path.reverse(), end.p]);
        if (!leavesInDirection(pts, start, end)) continue;
        route = { pts, start, end, score };
        best = score;
      }
      const col = index % cols, row = Math.floor(index / cols);
      for (let dir = 0; dir < 4; dir++) {
        const [dx, dy] = SIDES[dir];
        if (Math.abs(direction - dir) === 2 || col + dx < 0 || col + dx >= cols || row + dy < 0 || row + dy >= ys.length) continue;
        const next = index + deltas[dir], q = point(next);
        const stepCost = segmentCost(segment(p, q), others, borders, strict, best - cost, boxes);
        push(next * 4 + dir, q, cost + stepCost + (dir === direction ? 0 : BEND_COST), state);
      }
    }
    return route;
  }

  function closeRuns(segs, others, gap) {
    return segs.some(s => others.some(t => Math.abs(s.dx * t.dy - s.dy * t.dx) < EPS && parallelRun(s, t, gap) > EPS));
  }

  function shiftLane(route, context, others) {
    const { pts, start, end } = route;
    let best = Infinity, chosen = null;
    for (let i = 2; i < pts.length - 1; i++) {
      const s = segment(pts[i - 1], pts[i]);
      if (s.axis < 0) continue;
      const across = 1 - s.axis;
      for (const t of others) {
        if (s.axis !== t.axis || !parallelRun(s, t, LANE_GAP)) continue;
        for (const offset of [-LANE_GAP, LANE_GAP]) {
          const at = t.p[across] + offset;
          if (at < context.bounds[across] || at > context.bounds[across + 2]) continue;
          const candidate = simplify(pts.map((p, j) => j === i - 1 || j === i ? p.map((v, axis) => axis === across ? at : v) : p));
          if (!leavesInDirection(candidate, start, end)) continue;
          const cost = pathCost(candidate, context, others, true, best);
          if (cost < best) {
            best = cost;
            chosen = { pts: candidate, start, end, score: cost };
          }
        }
      }
    }
    return chosen;
  }

  function labelPlacement(edges, context, fs) {
    const obstacles = [...context.nodes.flatMap(n => n.label ? [n.icon, n.label] : [n.icon]),
      ...context.groups.map(g => g.chip), ...context.notes.map(n => n.box)];
    const borders = [...context.borders[0].map(({ at, low, high }) => [low, at - 1, high, at + 1]),
      ...context.borders[1].map(({ at, low, high }) => [at - 1, low, at + 1, high])];
    const allSegments = edges.flatMap(e => e.segs);
    const byWidth = edges.filter(e => e.labelNeeded).sort((a, b) => b.labelWidth - a.labelWidth || compareId(a, b));
    for (const edge of byWidth) {
      const w = edge.labelWidth, height = fs * .8;
      const ownSegments = edge.segs.filter(s => !allSegments.some(t => {
        if (edge.segs.includes(t) || s.len < EPS || Math.abs(s.dx * t.dy - s.dy * t.dx) >= EPS) return false;
        const x = t.p[0] - s.p[0], y = t.p[1] - s.p[1];
        if (Math.abs(x * s.dy - y * s.dx) >= EPS * s.len) return false;
        const lo = (x * s.dx + y * s.dy) / s.len, hi = lo + (t.dx * s.dx + t.dy * s.dy) / s.len;
        return Math.min(s.len, Math.max(lo, hi)) - Math.max(0, Math.min(lo, hi)) > EPS;
      })).sort((a, b) => b.len - a.len);
      let placement, fallback;
      place: for (const extra of [null, 0, 5, 11, 20, 32, 47]) {
        if (fallback) break;
        for (const s of ownSegments) {
          const nx = -s.dy / s.len, ny = s.dx / s.len;
          const onLine = extra === null, offset = onLine ? 0 : Math.abs(nx) * w / 2 + Math.abs(ny) * height + 4 + extra;
          for (const f of [.5, .38, .62, .26, .74, .14, .86, .04, .96]) for (const side of onLine ? [1] : [-1, 1]) {
            const x = s.p[0] + s.dx * f + nx * offset * side, y = s.p[1] + s.dy * f + ny * offset * side;
            const rect = [x - w / 2, y - height, x + w / 2, y + height];
            const clearance = pad(rect, 2.5);
            const [l, t, r, b] = context.bounds;
            if (rect[0] < l || rect[1] < t || rect[2] > r || rect[3] > b ||
                obstacles.some(box => overlaps(clearance, box)) || allSegments.some(t => !(onLine && edge.segs.includes(t)) && hitsBox(t, clearance))) continue;
            if (borders.some(box => overlaps(clearance, box))) {
              fallback ||= { label: { x, y, w }, rect };
              continue;
            }
            placement = { label: { x, y, w }, rect };
            break place;
          }
        }
      }
      placement ||= fallback;
      if (!placement) {
        // Never drop a label: crowded spots still get it, centred on the edge's longest segment.
        edge.issues.push('no clear space for its label');
        const seg = [...(ownSegments.length ? ownSegments : edge.segs)].sort((a, b) => b.len - a.len)[0];
        if (seg) {
          const x = seg.p[0] + seg.dx / 2, y = seg.p[1] + seg.dy / 2;
          placement = { label: { x, y, w, crowded: true }, rect: [x - w / 2, y - height, x + w / 2, y + height] };
        }
      }
      if (placement) {
        edge.label = placement.label;
        obstacles.push(placement.rect);
      }
    }
  }

  // A group's name sits beside its icon on the top border. A name wider than the group is set a
  // little smaller, then on two lines when nothing inside the group is in the way, and only as a
  // last resort cut short; `need` is the width in cells that would fit the name at full size.
  function groupLabel(g, index, nodes, u, fs) {
    const x = g.x * u, y = g.y * u, size = Math.max(16, Math.min(24, u * .32));
    const tx = x + (groupStyles[g.kind]?.[0] ? size + 6 : 8), rect = [x, y, x + g.w * u, y + g.h * u];
    const name = String(g.label || ''), room = rect[2] - tx - 6, base = y + size * .5 + 4;
    const chipFor = (lines, size2) => [x, y, tx + Math.max(0, ...lines.map(l => measure(l, size2, 700))),
      Math.max(y + size, base + size2 * .3 + (lines.length - 1) * (size2 + 2))];
    const result = (lines, size2, fitted) => ({ index, rect, size, lines, fs: size2, fit: fitted,
      need: (tx - x + measure(name, fs, 700) + 6) / u, chip: chipFor(lines, size2), text: [tx, base] });
    if (measure(name, fs, 700) <= room) return result([name], fs, 'full');
    const small = Math.max(8, fs - 2);
    for (let s = fs - 1; s >= small; s--) {
      if (measure(name, s, 700) <= room) return result([name], s, 'smaller');
      const two = wrap(name, 2, room, s, 700);
      if (two.length === 2 && !two[1].endsWith('…') && two.every(l => measure(l, s, 700) <= room)) {
        const chip = chipFor(two, s);
        if (!nodes.some(n => overlaps(chip, pad(n.icon, 2)) || (n.label && overlaps(chip, n.label)))) return result(two, s, 'wrapped');
      }
    }
    return result([fit(name, Math.max(room, 0), small, 700)], small, 'cut');
  }

  function compute(diagram, { u, isz, fs, lh }) {
    diagram = normalize(diagram);
    const maxw = u * 1.8;
    const nodes = (diagram.nodes || []).map((n, index) => {
      const x = (n.x + .5) * u, y = (n.y + .5) * u - (n.label ? lh * .6 : 0), r = isz / 2;
      const lines = n.label ? wrap(tidyLabel(n.label), 2, maxw, fs, 600) : [];
      // The setting line stays on one line (a second line would run into the node below); it may
      // spread a little wider than the name and is only cut short where it would reach a neighbour.
      const subs = n.sub ? [fit(String(n.sub), u * 2.1, fs - 1.5, 400)] : [];
      const textWidth = Math.max(0, ...lines.map(l => measure(l, fs, 600)), ...subs.map(l => measure(l, fs - 1.5, 400)));
      const icon = [x - r, y - r, x + r, y + r];
      // The caption's capitals start below the highlight ring drawn 3.5px around the icon.
      const base = y + r + 5.5 + fs * .75, w = Math.max(isz, textWidth) / 2 + 2;
      const rows = lines.length + subs.length;
      const label = rows ? [x - w, y + r, x + w, base + 2 + (rows - 1) * lh] : null;
      return { id: n.id, index, center: [x, y], icon, label, lines, subs, text: [x, base], gaps: [PORT_GAP, PORT_GAP, PORT_GAP, PORT_GAP] };
    });
    const groups = (diagram.groups || []).map((g, index) => groupLabel(g, index, nodes, u, fs));
    const notes = (diagram.notes || []).map(n => {
      const x = n.x * u, y = n.y * u, width = (n.w || 3) * u;
      const lines = wrap(n.text, 8, width, fs, 400);
      return { text: [x, y + fs], lines, box: [x, y, x + Math.min(width, Math.max(...lines.map(l => measure(l, fs, 400)))), y + lines.length * lh + 4] };
    });
    const boxes = nodes.flatMap(n => n.label ? [pad(n.icon, 3), pad(n.label, 3)] : [pad(n.icon, 3)]);
    const borders = [[], []];
    for (const { rect } of groups) for (const axis of [0, 1]) for (const at of [rect[1 - axis], rect[3 - axis]]) {
      borders[axis].push({ at, low: rect[axis], high: rect[axis + 2] });
    }
    const bounds = pad(contentBounds(diagram).map(v => v * u), 3);
    const context = { u, nodes, groups, notes, boxes, borders, bounds };
    const byId = new Map(nodes.map(n => [n.id, n]));
    const edges = (diagram.edges || []).map((e, index) => ({
      index, id: e.id || `${e.from}-${e.to}`, fromNode: byId.get(e.from), toNode: byId.get(e.to), route: e.route || 'straight',
      badge: e.n || '', text: String(e.label || ''), label: null, issues: []
    }));
    const badges = new Set();
    for (const edge of [...edges].sort(compareId)) {
      if (edge.badge && edge.fromNode) {
        const key = JSON.stringify([edge.fromNode.index, String(edge.badge), edge.text]);
        if (badges.has(key)) edge.badge = '';
        else badges.add(key);
      }
      // Edge text is measured bold: it turns bold while its step is highlighted.
      edge.labelWidth = (edge.badge ? fs * 1.6 : 0) + (edge.text ? measure(edge.text, fs - .5, 600) + 12 : 0);
      edge.labelNeeded = Boolean(edge.labelWidth);
    }
    preparePorts(edges);
    const allocated = nodes.map(() => [[], [], [], []]);
    const sorted = edges.filter(e => e.ends).sort((a, b) => (a.route !== 'straight') - (b.route !== 'straight') ||
      distance(a.fromNode.center, a.toNode.center) - distance(b.fromNode.center, b.toNode.center) || compareId(a, b));
    function useRoute(edge, route) {
      for (const p of [route.start, route.end]) if (p) allocated[p.terminal.node.index][p.side].push(p);
      edge.path = route;
      edge.pts = route.pts;
      edge.segs = segments(route.pts);
    }
    const used = [];
    for (const edge of sorted) {
      const [starts, ends] = edge.ends.map(terminal => portsFor(terminal, allocated));
      const straight = edge.route === 'straight', diagonal = straight && !shallow(edge.fromNode.center, edge.toNode.center);
      const hinted = straight && straightRoute(edge, starts, ends, context, used) ||
        (!straight || diagonal ? routedHint(edge, starts[0], ends[0]) : null);
      let route = hinted && Number.isFinite(pathCost(hinted.pts, context, used, true)) ? hinted : null;
      if (!route) {
        route = simpleRoute(context, starts, ends, used, Infinity, false);
        const direct = distance(edge.fromNode.center, edge.toNode.center);
        if (!route || route.score > direct + 100) route = simpleRoute(context, starts, ends, used, route?.score ?? Infinity, true) || route;
        if (!route) route = searchGrid(context, starts, ends, used, false);
        // Last resort for a crowded hub: one slanted segment that is still clear of every node.
        if (!route && straight) route = slantRoute(starts, ends, context, used);
      }
      edge.ok = Boolean(route);
      if (!route) {
        const start = starts[0], end = ends[0];
        const p = start?.p || port(edge.fromNode, edge.ends[0].side, edge.ends[0].preferred);
        const q = end?.p || port(edge.toNode, edge.ends[1].side, edge.ends[1].preferred);
        // Even the fallback stays orthogonal: a straight edge that cannot run level or plumb doglegs.
        const aligned = Math.abs(p[0] - q[0]) < EPS || Math.abs(p[1] - q[1]) < EPS;
        const shape = !straight || diagonal || aligned ? edge.route : edge.ends[0].side % 2 ? 'vhv' : 'hvh';
        const pts = hinted?.pts || hintPoints(p, q, shape);
        const blocked = nodes.filter(n => n !== edge.fromNode && n !== edge.toNode &&
          segments(pts).some(s => hitsBox(s, n.icon) || (n.label && hitsBox(s, n.label))));
        edge.issues.push(blocked.length ? `the hinted path crosses ${blocked.map(n => `"${n.id}"`).join(', ')}` : 'the bounded search found no clear approach between its ports');
        const ambiguous = closeRuns(segments(pts), used, EPS * 10);
        if (ambiguous) edge.issues.push('the fallback would join another edge');
        route = ambiguous ? { pts: [] } : { start, end, pts };
      }
      useRoute(edge, route);
      used.push(...edge.segs);
    }
    for (const edge of [...sorted].reverse()) {
      if (!edge.ok) continue;
      const others = sorted.flatMap(other => other === edge ? [] : other.segs);
      if (!closeRuns(edge.segs, others, LANE_GAP)) continue;
      const route = shiftLane(edge.path, context, others);
      if (route) {
        edge.path = route;
        edge.pts = route.pts;
        edge.segs = segments(route.pts);
        continue;
      }
      for (const p of [edge.path.start, edge.path.end]) {
        const ports = allocated[p.terminal.node.index][p.side];
        ports.splice(ports.indexOf(p), 1);
      }
      const [starts, ends] = edge.ends.map(terminal => portsFor(terminal, allocated));
      useRoute(edge, simpleRoute(context, starts, ends, others, Infinity, true, true) ||
        searchGrid(context, starts, ends, others, true) || edge.path);
    }
    for (const edge of edges) if (!edge.ends) {
      Object.assign(edge, { pts: [], segs: [], ok: false });
      edge.issues.push('it references a missing node');
    }
    labelPlacement(edges, context, fs);
    return { nodes, groups, notes, edges: edges.map(({ id, pts, label, ok, issues, badge, text, labelNeeded }) =>
      ({ id, pts, label, ok, issues, badge, text, labelNeeded })) };
  }

  function layout(diagram, options) {
    const { u, ox = 0, oy = 0, isz, fs, lh, maxc } = options;
    const bucket = Math.round(u / 2) * 2;
    const key = `${bucket}:${isz}:${fs}:${lh}:${maxc}`;
    let sizes = cache.get(diagram);
    if (!sizes) cache.set(diagram, sizes = new Map());
    let entry = sizes.get(key);
    if (!entry || entry.u !== u) {
      entry = { u, result: compute(diagram, options) };
      if (sizes.size >= 8) sizes.delete(sizes.keys().next().value);
      sizes.set(key, entry);
    }
    const { result } = entry;
    if (!ox && !oy) return result;
    const point = ([x, y]) => [x + ox, y + oy];
    const box = ([l, t, r, b]) => [l + ox, t + oy, r + ox, b + oy];
    return {
      nodes: result.nodes.map(n => ({ ...n, center: point(n.center), text: point(n.text), icon: box(n.icon), label: n.label && box(n.label) })),
      groups: result.groups.map(g => ({ ...g, text: point(g.text), rect: box(g.rect), chip: box(g.chip) })),
      notes: result.notes.map(n => ({ ...n, text: point(n.text), box: box(n.box) })),
      edges: result.edges.map(e => ({ ...e, pts: e.pts.map(point), label: e.label && { ...e.label, x: e.label.x + ox, y: e.label.y + oy } }))
    };
  }

  const api = { layout, sizing, contentBounds, roundedPath, groupStyles };
  if (typeof window !== 'undefined') window.ArchLayout = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
}());
