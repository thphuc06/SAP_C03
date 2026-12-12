import { readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const legacyOnly = process.argv.includes('--legacy');
const ArchLayout = legacyOnly ? null : createRequire(import.meta.url)('../assets/js/arch-layout.js');
const EPS = 1e-6;
const measure = (u) => {
  const fs = u < 56 ? 10 : u < 80 ? 11 : 12;
  return { u, ox: 0, oy: 0, isz: Math.max(20, Math.min(48, u * .6)), fs,
    lh: fs + 2, maxc: Math.max(7, Math.floor(u * 1.8 / (fs * .56))) };
};

// Snapshot of the pre-router geometry and label placement, independent of ArchLayout.
function legacy(a, { u, isz, fs, lh, maxc }) {
  const wrap = (t, n = 2, mc = maxc) => {
    const lines = [''];
    for (const word of String(t || '').split(' ')) {
      const next = (lines.at(-1) + ' ' + word).trim();
      if (next.length > mc && lines.at(-1)) lines.push(word);
      else lines[lines.length - 1] = next;
    }
    if (lines.length > n) {
      lines.length = n;
      lines[n - 1] = lines[n - 1].slice(0, mc - 1) + '…';
    }
    return lines;
  };
  const obstacles = [];
  const groups = (a.groups || []).map(g => {
    const x = g.x * u, y = g.y * u, gs = Math.max(16, Math.min(24, u * .32));
    const icon = ['cloud', 'region', 'vpc', 'public', 'private', 'account', 'onprem', 'asg', 'spot', 'server', 'ec2'].includes(g.kind);
    obstacles.push([x, y, x + (icon ? gs + 6 : 8) + String(g.label || '').length * fs * .6, y + gs]);
    return { rect: [x, y, x + g.w * u, y + g.h * u] };
  });
  const nodes = (a.nodes || []).map(n => {
    const x = (n.x + .5) * u, y = (n.y + .5) * u - (n.label ? lh * .6 : 0);
    const lines = wrap(n.label), r = isz / 2;
    const tw = Math.max(isz, ...lines.map(l => l.length * fs * .56), n.sub ? n.sub.length * (fs - 1.5) * .56 : 0);
    const icon = [x - r, y - r, x + r, y + r];
    const depth = fs + 5 + (lines.length - 1) * lh + (n.sub ? lh : 0);
    const label = [x - tw / 2 - 2, y + r, x + tw / 2 + 2, y + r + depth];
    obstacles.push([x - r - 4, y - r - 4, x + r + 4, y + r + 4], label);
    return { id: n.id, x, y, icon, label, depth };
  });
  for (const n of a.notes || []) {
    const nw = (n.w || 3) * u, lines = wrap(n.text, 8, Math.max(10, Math.floor(nw / (fs * .52))));
    obstacles.push([n.x * u, n.y * u, n.x * u + Math.min(nw, Math.max(...lines.map(l => l.length)) * fs * .56), n.y * u + lines.length * lh + 4]);
  }
  const byId = new Map(nodes.map(n => [n.id, n]));
  const edges = (a.edges || []).map(e => {
    const id = e.id || `${e.from}-${e.to}`, from = byId.get(e.from), to = byId.get(e.to);
    if (!from || !to) return { id, pts: [], label: null, ok: false };
    const { x: ax, y: ay } = from, { x: bx, y: by } = to;
    const mx = (ax + bx) / 2, my = (ay + by) / 2;
    const bends = { hv: [[bx, ay]], vh: [[ax, by]], hvh: [[mx, ay], [mx, by]], vhv: [[ax, my], [bx, my]] };
    const shape = [[ax, ay], ...(bends[e.route] || []), [bx, by]];
    const pts = shape.filter((p, i) => !i || length(shape[i - 1], p) > .5);
    if (pts.length < 2) return { id, pts: [], label: null, ok: false };
    const end = pts.length - 1;
    const trim = (p, q, node) => {
      const dx = q[0] - p[0], dy = q[1] - p[1], d = length(p, q);
      const cut = isz / 2 + 6 + (dy > Math.abs(dx) ? node.depth + 1 : 0);
      return [p[0] + dx * cut / d, p[1] + dy * cut / d];
    };
    const startPt = trim(pts[0], pts[1], from), endPt = trim(pts[end], pts[end - 1], to);
    pts[0] = startPt;
    pts[end] = endPt;
    const segs = segments(pts).sort((p, q) => length(...q) - length(...p));
    const lab = e.label || '', w = (e.n ? fs * 1.6 : 0) + (lab ? lab.length * fs * .56 + 8 : 0);
    let label = null;
    if (w) {
      const [p, q] = segs[0];
      label = { x: (p[0] + q[0]) / 2, y: (p[1] + q[1]) / 2, w };
      place: for (const off of [0, -1, 1]) for (const [s, t] of segs) for (const f of [.5, .38, .62, .26, .74]) {
        const hz = Math.abs(t[1] - s[1]) < Math.abs(t[0] - s[0]);
        const candidate = { x: s[0] + (t[0] - s[0]) * f + (hz ? 0 : off * (w / 2 + 4)),
          y: s[1] + (t[1] - s[1]) * f + (hz ? off * fs * 1.1 : 0), w };
        if (!obstacles.some(box => rectsOverlap(labelBox(candidate, fs, 2), box))) {
          label = candidate;
          break place;
        }
      }
      obstacles.push(labelBox(label, fs, 2));
    }
    return { id, pts, label, ok: true };
  });
  return { nodes, groups, edges };
}

const length = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1]);
const segments = pts => pts.slice(1).map((p, i) => [pts[i], p]);
const rectsOverlap = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
const labelBox = ({ x, y, w }, fs, pad = 0) => [x - w / 2 - pad, y - fs * .8 - pad, x + w / 2 + pad, y + fs * .8 + pad];

function entersBox([p, q], box) {
  if (!box) return false;
  let start = 0, end = 1;
  for (let i = 0; i < 2; i++) {
    const delta = q[i] - p[i];
    if (Math.abs(delta) < EPS) {
      if (p[i] <= box[i] + EPS || p[i] >= box[i + 2] - EPS) return false;
    } else {
      const a = (box[i] - p[i]) / delta, b = (box[i + 2] - p[i]) / delta;
      start = Math.max(start, Math.min(a, b));
      end = Math.min(end, Math.max(a, b));
    }
  }
  return end - start > EPS;
}

function borderLength([p, q], groups) {
  const axis = Math.abs(p[1] - q[1]) < EPS ? 0 : Math.abs(p[0] - q[0]) < EPS ? 1 : -1;
  if (axis < 0) return 0;
  const side = 1 - axis, lo = Math.min(p[axis], q[axis]), hi = Math.max(p[axis], q[axis]);
  const spans = [];
  for (const { rect } of groups) {
    if (Math.abs(p[side] - rect[side]) >= 8 - EPS && Math.abs(p[side] - rect[side + 2]) >= 8 - EPS) continue;
    const start = Math.max(lo, rect[axis]), end = Math.min(hi, rect[axis + 2]);
    if (end > start) spans.push([start, end]);
  }
  let last = lo, sum = 0;
  for (const [start, end] of spans.sort((a, b) => a[0] - b[0])) {
    sum += Math.max(0, end - Math.max(start, last));
    last = Math.max(last, end);
  }
  return sum;
}

function inspect(diagram, result, fs) {
  const { nodes, groups } = result;
  const edges = result.edges.map((edge, i) => ({ ...diagram.edges[i], ...edge, segs: segments(edge.pts) }));
  const counts = { nodeHits: 0, overlapPx: 0, borderPx: 0, crossings: 0, labelHits: 0, textHits: 0, failed: 0, unplaced: 0 };
  const reasons = [];
  for (const [i, edge] of edges.entries()) {
    if (!edge.ok) {
      counts.failed++;
      reasons.push(`${edge.id}: ${edge.issues?.join('; ') || 'degenerate legacy path'}`);
    }
    if (edge.labelNeeded && (!edge.label || edge.label.crowded)) counts.unplaced++;
    for (const seg of edge.segs) {
      const hits = nodes.filter(n => n.id !== edge.from && n.id !== edge.to && (entersBox(seg, n.icon) || entersBox(seg, n.label)));
      if (hits.length) {
        counts.nodeHits++;
        reasons.push(`${edge.id} enters ${hits.map(n => n.id).join(', ')}`);
      }
      counts.borderPx += borderLength(seg, groups);
    }
    if (edge.label) {
      const box = labelBox(edge.label, fs);
      const hitsNode = nodes.some(n => rectsOverlap(box, n.icon) || (n.label && rectsOverlap(box, n.label)));
      const hitsLabel = edges.some(other => other !== edge && other.label && rectsOverlap(box, labelBox(other.label, fs)));
      const hitsSegment = edges.some(other => other !== edge && other.segs.some(seg => entersBox(seg, box)));
      if (hitsNode || hitsLabel || hitsSegment) counts.labelHits++;
    }
    for (const other of edges.slice(0, i)) {
      const intersections = new Set();
      for (const [p, q] of edge.segs) for (const [r, s] of other.segs) {
        const dx = q[0] - p[0], dy = q[1] - p[1], ex = s[0] - r[0], ey = s[1] - r[1];
        const rx = r[0] - p[0], ry = r[1] - p[1], cross = dx * ey - dy * ex;
        if (Math.abs(cross) < EPS) {
          const len = Math.hypot(dx, dy);
          if (len < EPS || Math.abs(rx * dy - ry * dx) > EPS * len) continue;
          const a = (rx * dx + ry * dy) / len, b = a + (ex * dx + ey * dy) / len;
          counts.overlapPx += Math.max(0, Math.min(len, Math.max(a, b)) - Math.max(0, Math.min(a, b)));
        } else {
          const t = (rx * ey - ry * ex) / cross, v = (rx * dy - ry * dx) / cross;
          if (t >= -EPS && t <= 1 + EPS && v >= -EPS && v <= 1 + EPS) {
            intersections.add(`${(p[0] + t * dx).toFixed(4)},${(p[1] + t * dy).toFixed(4)}`);
          }
        }
      }
      counts.crossings += intersections.size;
    }
  }
  // node captions (label + sub) that run into another node, its caption, or a group's name chip
  for (const n of nodes) {
    if (!n.label) continue;
    const hit = nodes.filter(m => m !== n && (rectsOverlap(n.label, m.icon) || (m.label && rectsOverlap(n.label, m.label)))).map(m => m.id);
    const chips = (groups || []).filter(g => g.chip && rectsOverlap(n.label, g.chip)).map(g => `group ${g.index}`);
    if (hit.length || chips.length) { counts.textHits++; reasons.push(`caption of ${n.id} runs into ${[...hit, ...chips].join(', ')}`); }
    // a group border running through the caption (rect edges, 1 px wide)
    const cut = (groups || []).filter(g => { const [l, tp, r, b] = g.rect, [x0, y0, x1, y1] = n.label;
      const hz = y => y > y0 + 1 && y < y1 - 1 && x1 > l && x0 < r, vt = x => x > x0 + 1 && x < x1 - 1 && y1 > tp && y0 < b;
      return hz(tp) || hz(b) || vt(l) || vt(r); }).map(g => `border of group ${g.index ?? '?'}`);
    if (cut.length) { counts.textHits++; reasons.push(`caption of ${n.id} is cut by ${cut.join(', ')}`); }
  }
  return { counts, reasons };
}

const entries = [];
function walk(value, file, path = '$', title = '') {
  if (!value || typeof value !== 'object') return;
  if (Array.isArray(value)) {
    value.forEach((child, i) => walk(child, file, `${path}[${i}]`, title));
    return;
  }
  for (const [key, child] of Object.entries(value)) {
    if (key === 'arch') {
      const diagrams = Array.isArray(child) ? child : [child];
      diagrams.forEach((diagram, i) => entries.push({ diagram, file, section: `${path}.arch${Array.isArray(child) ? `[${i}]` : ''}`, title: value.title || title }));
    } else walk(child, file, `${path}.${key}`, value.title || title);
  }
}
for (const [dir, pattern] of [['data/modules', /\.json$/], ['tools/fixtures', /^arch-.*\.json$/]]) {
  const url = new URL(`../${dir}/`, import.meta.url);
  for (const name of readdirSync(url).filter(name => pattern.test(name)).sort()) {
    const data = JSON.parse(readFileSync(new URL(name, url), 'utf8').replace(/^\uFEFF/, ''));
    const file = `${dir}/${name}`;
    if (dir === 'tools/fixtures' && Array.isArray(data.nodes)) entries.push({ diagram: data, file, section: '$' });
    else walk(data, file);
  }
}

const modes = legacyOnly ? [['legacy', legacy]] : [['legacy', legacy], ['routed', ArchLayout.layout]];
const summaries = [];
const fixture = 'tools/fixtures/arch-asg-multiaz.json';
const score = ({ nodeHits, overlapPx, borderPx, crossings, labelHits, textHits = 0, failed, unplaced }) =>
  nodeHits * 1000 + failed * 100 + textHits * 50 + crossings * 20 + overlapPx / 4 + borderPx / 8 + labelHits * 10 + unplaced * 5;
const rounded = counts => Object.fromEntries(Object.entries(counts).map(([k, v]) => [k, +v.toFixed(2)]));
// 'desk' and 'mob' use the scale drawArch picks on a real screen: tall diagrams shrink to fit the
// stage height while caption text keeps a minimum size, which is where captions collide.
const fitU = (diagram, where) => {
  const [x0, y0, x1, y1] = ArchLayout ? ArchLayout.contentBounds(diagram) : [0, 0, diagram.w, diagram.h];
  const story = (diagram.steps || []).length > 0, mob = where === 'mob', p = mob ? 6 : 12;
  const SW = mob ? 343 : 760, H = mob ? 812 : 900;
  const maxH = story ? Math.min(H * (mob ? .5 : .56), mob ? 420 : 560) : Math.min(H * .8, 680);
  const u0 = Math.min((SW - p * 2) / (x1 - x0), (maxH - p * 2) / (y1 - y0), mob ? 90 : 120);
  return mob ? Math.max(40, Math.floor(u0 / 2) * 2) : Math.max(2, Math.floor(u0 / 2) * 2);
};
for (const u of [100, 48, 'desk', 'mob']) for (const [mode, layout] of modes) {
  const totals = {}, rows = [];
  let opts = measure(typeof u === 'number' ? u : 60);
  for (const { diagram, file, section, title } of entries) {
    if (typeof u !== 'number') opts = measure(fitU(diagram, u));
    const result = layout(diagram, opts);
    const { counts, reasons } = inspect(diagram, result, opts.fs);
    for (const [name, value] of Object.entries(counts)) totals[name] = (totals[name] || 0) + value;
    const name = `${file} ${section}${title ? ` (${title})` : ''} · ${diagram.title || '(untitled)'}`;
    rows.push({ name, counts });
    if (mode === 'routed' && reasons.length) console.log(`u=${u} ${name}\n  ${reasons.join('\n  ')}`);
    // Drawn by the tutor with nearly aligned nodes: every edge must come out level, plumb or right-angled.
    if (file === 'tools/fixtures/arch-insights-mcp.json' && mode === 'routed') {
      const slanted = result.edges.filter(e => !e.ok || e.pts.slice(1).some((q, i) =>
        Math.abs(q[0] - e.pts[i][0]) > EPS && Math.abs(q[1] - e.pts[i][1]) > EPS)).map(e => e.id);
      if (slanted.length) {
        console.error(`u=${u} ${file} has slanted or failed edges: ${slanted.join(', ')}`);
        process.exitCode = 1;
      }
    }
    if (file === fixture && mode === 'routed') {
      const [upper, lower] = ['alb-ec2a', 'alb-ec2b'].map(id => result.edges.find(e => e.id === id));
      const badges = result.edges.filter(edge => String(edge.badge) === '3' && edge.label).length;
      const separate = upper?.pts.length && lower?.pts.length && length(upper.pts[0], lower.pts[0]) >= 8 - EPS;
      if (!separate || badges !== 1 || counts.failed || counts.nodeHits || counts.overlapPx > EPS || counts.borderPx > EPS) {
        console.error(`u=${u} ${fixture} failed its routing checks`);
        process.exitCode = 1;
      }
      console.log(`\nu=${u} ${name}\n  ${Object.entries(rounded(counts)).map(([k, v]) => `${k}=${v}`).join(' ')} separateAlbPorts=${Boolean(separate)} badges3=${badges}`);
    }
  }
  console.log(`\n${mode} · u=${u} · 15 worst diagrams (sorted by collision severity)`);
  for (const { name, counts } of rows.sort((a, b) => score(b.counts) - score(a.counts)).slice(0, 15)) {
    console.log(`${name}\n  ${Object.entries(rounded(counts)).map(([k, v]) => `${k}=${v}`).join(' ')}`);
  }
  summaries.push({ mode, u, ...totals });
}
console.log(`\n${entries.length} diagrams · ${entries.reduce((sum, { diagram }) => sum + (diagram.edges || []).length, 0)} edges`);
console.table(summaries.map(({ mode, u, ...totals }) => ({ mode, u, ...rounded(totals) })));
for (const routed of summaries.filter(row => row.mode === 'routed')) {
  const old = summaries.find(row => row.mode === 'legacy' && row.u === routed.u);
  if (routed.nodeHits || routed.overlapPx > old.overlapPx * .1 + EPS ||
      routed.borderPx > old.borderPx * .2 + EPS || routed.crossings > old.crossings) {
    console.error(`u=${routed.u} routing quality fell short of the acceptance thresholds`);
    process.exitCode = 1;
  }
}
