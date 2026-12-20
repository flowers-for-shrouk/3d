/* Crystal sparkle bouquet - geometry generators.
   A WebGL rebuild of the construction in miraasefmira-jpg/3D-Sparkling-Flower-Bouquet. */

export const REVEAL_SECONDS = 9.5;
const GOLDEN_ANGLE = Math.PI * (3.0 - Math.sqrt(5.0));

const C = {
  burgVelvet: [0.11, 0.014, 0.035], burgDark: [0.46, 0.08, 0.17],
  burgMid: [0.78, 0.24, 0.36], burgBright: [0.96, 0.52, 0.62], burgRim: [1.0, 0.90, 0.93],
  champVelvet: [0.11, 0.08, 0.05], champDark: [0.52, 0.41, 0.30],
  champMid: [0.84, 0.75, 0.64], champBright: [0.98, 0.93, 0.85], champRim: [1.0, 0.99, 0.96],
  wrapVelvet: [0.075, 0.010, 0.024], wrapDark: [0.36, 0.045, 0.11],
  wrapMid: [0.74, 0.18, 0.30], wrapRim: [1.0, 0.78, 0.84],
  goldDeep: [0.62, 0.44, 0.24], goldWarm: [0.98, 0.77, 0.50], goldBright: [1.0, 0.91, 0.74],
  pearl: [1.0, 0.97, 0.92], leafVelvet: [0.07, 0.05, 0.02],
  snow: [1.0, 0.96, 0.90], trailPeach: [1.0, 0.74, 0.52]
};

let _seed = 2026;
function rnd() {
  _seed |= 0; _seed = (_seed + 0x6D2B79F5) | 0;
  let t = Math.imul(_seed ^ (_seed >>> 15), 1 | _seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const uni = (a, b) => a + (b - a) * rnd();
function gauss(sd) {
  let u = 0, v = 0;
  while (u === 0) u = rnd();
  while (v === 0) v = rnd();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v) * sd;
}
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
function smoothstep(e0, e1, x) {
  const t = clamp01((x - e0) / (e1 - e0 + 1e-8));
  return t * t * (3 - 2 * t);
}
const mix = (a, b, t) => a * (1 - t) + b * t;
const mix3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const scl3 = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const norm = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1e-8; return [v[0] / l, v[1] / l, v[2] / l]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

function basisFor(dir) {
  const y = norm(dir);
  let ref = [0, 0, 1];
  if (Math.abs(dot(y, ref)) > 0.94) ref = [1, 0, 0];
  const x = norm(cross(ref, y));
  const z = cross(x, y);
  return { x, y, z };
}
const toWorld = (base, b, l) => [
  base[0] + l[0] * b.x[0] + l[1] * b.y[0] + l[2] * b.z[0],
  base[1] + l[0] * b.x[1] + l[1] * b.y[1] + l[2] * b.z[1],
  base[2] + l[0] * b.x[2] + l[1] * b.y[2] + l[2] * b.z[2]
];

function catmullRom(ctrl, per = 48) {
  const out = [];
  const P = [ctrl[0], ...ctrl, ctrl[ctrl.length - 1]];
  for (let i = 1; i < P.length - 2; i++) {
    for (let j = 0; j < per; j++) {
      const t = j / per, t2 = t * t, t3 = t2 * t;
      const p0 = P[i - 1], p1 = P[i], p2 = P[i + 1], p3 = P[i + 2];
      out.push([0, 1, 2].map((k) =>
        0.5 * ((2 * p1[k]) + (-p0[k] + p2[k]) * t +
          (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 +
          (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3)));
    }
  }
  out.push(ctrl[ctrl.length - 1].slice());
  return out;
}

const B = { pos: [], col: [], size: [], order: [], phase: [], type: [], trail: [],
            mpos: [], mcol: [], mord: [] };

/* col: single [r,g,b] or flat array of n*3 ; size/order/type/trail: number or n-array */
function addPoints(pos, col, size, order, type = 0, phase = null, trail = -1) {
  const n = pos.length / 3;
  if (!n) return;
  const perPoint = col.length > 3;
  for (let i = 0; i < n; i++) {
    B.pos.push(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]);
    if (perPoint) B.col.push(col[i * 3], col[i * 3 + 1], col[i * 3 + 2]);
    else B.col.push(col[0], col[1], col[2]);
    B.size.push(typeof size === 'number' ? size : size[i]);
    B.order.push(typeof order === 'number' ? order : order[i]);
    B.type.push(typeof type === 'number' ? type : type[i]);
    B.phase.push(phase === null ? rnd() * Math.PI * 2 : (typeof phase === 'number' ? phase : phase[i]));
    B.trail.push(typeof trail === 'number' ? trail : trail[i]);
  }
}

function addVelvetGrid(grid, h, w, col, ord) {
  if (h < 2 || w < 2) return;
  const colPer = Array.isArray(col[0]);
  const at = (r, c) => (r * w + c) * 3;
  const tri = (a, b, c) => {
    B.mpos.push(grid[a], grid[a + 1], grid[a + 2], grid[b], grid[b + 1], grid[b + 2], grid[c], grid[c + 1], grid[c + 2]);
    if (colPer) {
      B.mcol.push(col[a / 3][0], col[a / 3][1], col[a / 3][2],
                  col[b / 3][0], col[b / 3][1], col[b / 3][2],
                  col[c / 3][0], col[c / 3][1], col[c / 3][2]);
    } else {
      for (let k = 0; k < 3; k++) B.mcol.push(col[0], col[1], col[2]);
    }
    B.mord.push(typeof ord === 'number' ? ord : ord[a / 3],
                typeof ord === 'number' ? ord : ord[b / 3],
                typeof ord === 'number' ? ord : ord[c / 3]);
  };
  for (let r = 0; r < h - 1; r++) for (let c = 0; c < w - 1; c++) {
    const p00 = at(r, c), p10 = at(r + 1, c), p11 = at(r + 1, c + 1), p01 = at(r, c + 1);
    tri(p00, p10, p11); tri(p00, p11, p01);
  }
}

/* ------------------------------------------------- 1. pleated wrapping paper */
function bouquetWrap() {
  const yWaist = -2.12;

  { /* lower pleated skirt */
    const nt = 64, ns = 34;
    const g = [], vel = [], vcol = [], ord = [], pcol = [], psz = [], pord = [];
    for (let i = 0; i < nt; i++) {
      const a = (i / nt) * Math.PI * 2;
      for (let j = 0; j < ns; j++) {
        const s = j / (ns - 1);
        const hem = -4.88 + 0.34 * Math.sin(a) ** 2 + 0.04 * Math.cos(a * 12);
        const y = mix(hem, yWaist, s);
        const r = mix(1.06, 0.34, Math.pow(s, 0.72)) + 0.055 * Math.sin(a * 16) * (1 - 0.65 * s);
        const x = r * Math.sin(a), z = r * Math.cos(a) * 0.78;
        g.push(x, y, z);
        vel.push(x * 0.96, y, z * 0.96);
        vcol.push(mix3(scl3(C.wrapVelvet, 0.85), scl3(C.wrapVelvet, 1.45), s));
        ord.push(0.02 + 0.24 * s);
        const pleatLit = 0.5 + 0.5 * Math.sin(a * 16);
        const edgeBot = smoothstep(0.08, 0, s);
        let col = mix3(C.wrapDark, C.wrapMid, clamp01(0.28 + 0.55 * pleatLit + 0.18 * (1 - s)));
        col = mix3(col, C.wrapRim, edgeBot * 0.82);
        pcol.push(col[0], col[1], col[2]);
        psz.push(2.6 + 1.8 * edgeBot + 0.8 * pleatLit);
        pord.push(0.02 + 0.24 * s);
      }
    }
    addVelvetGrid(vel, nt, ns, vcol, ord);
    addPoints(g, pcol, psz, pord);
  }

  { /* hem rim */
    const n = 180, p = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const y = -4.88 + 0.34 * Math.sin(a) ** 2 + 0.04 * Math.cos(a * 12);
      const r = 1.06 + 0.055 * Math.sin(a * 16);
      p.push(r * Math.sin(a), y, r * Math.cos(a) * 0.78);
    }
    addPoints(p, C.wrapRim, 3.8, 0.03);
  }

  { /* rear fan collar */
    const nt = 58, ns = 30;
    const g = [], vel = [], ord = [], pcol = [], psz = [], pord = [];
    for (let i = 0; i < nt; i++) {
      const u = -1 + 2 * i / (nt - 1);
      const fan = u * 1.48;
      for (let j = 0; j < ns; j++) {
        const s = j / (ns - 1);
        const r = mix(0.36, 2.68, Math.pow(s, 0.86)) + 0.06 * Math.sin(u * 26) * s;
        const y = mix(yWaist, 0.92 - 0.18 * u * u, s);
        const x = r * Math.sin(fan), z = -Math.abs(r * Math.cos(fan) * 0.42) - 0.12 - 0.32 * s;
        g.push(x, y, z);
        vel.push(x * 0.99, y, z - 0.06);
        ord.push(0.14 + 0.16 * s);
        const stripe = 0.5 + 0.5 * Math.sin(u * 36);
        const rim = smoothstep(0.88, 1.0, s);
        let col = mix3(scl3(C.wrapDark, 0.9), C.wrapMid, 0.35 + 0.5 * stripe);
        col = mix3(col, C.wrapRim, rim * 0.85);
        pcol.push(col[0], col[1], col[2]);
        psz.push(2.5 + 2.0 * rim);
        pord.push(0.14 + 0.16 * s);
      }
    }
    addVelvetGrid(vel, nt, ns, scl3(C.wrapVelvet, 0.95), ord);
    addPoints(g, pcol, psz, pord);
  }

  for (const [side, zBias] of [[-1, 0.08], [1, 0.0]]) {
    const nu = 54, ns = 34;
    const g = [], vel = [], ord = [], pcol = [], psz = [], pord = [];
    const edgeTop = [], edgeInner = [], edgeOuter = [];
    for (let i = 0; i < nu; i++) {
      const u = i / (nu - 1);
      const topX = side * mix(2.74, -0.35, u);
      const topY = mix(side < 0 ? 0.68 : 0.78, -0.82, Math.pow(u, 1.15));
      const botX = side * mix(0.36, -0.18, u);
      const botY = yWaist + 0.02;
      for (let j = 0; j < ns; j++) {
        const s = j / (ns - 1);
        const x = mix(botX, topX, s);
        const y = mix(botY, topY, s) + 0.05 * Math.sin(u * 22) * s;
        const bowCurve = 0.52 + 0.55 * (1 - (u - 0.55) ** 2 * 1.8);
        const z = bowCurve * mix(0.62, 0.96, s) + zBias - 0.55 * ((1 - u) ** 1.8) * s + 0.03 * Math.sin(u * 30) * s;
        g.push(x, y, z);
        vel.push(x * 0.985, y, z - 0.045);
        ord.push(0.18 + 0.14 * s);
        const pleat = 0.5 + 0.5 * Math.sin(u * 42);
        const rim = clamp01(smoothstep(0.90, 1.0, s) + smoothstep(0.92, 1.0, u) * 0.9 + smoothstep(0.06, 0, u) * 0.85);
        let col = mix3(C.wrapDark, C.wrapMid, clamp01(0.25 + 0.58 * pleat + 0.15 * s));
        col = mix3(col, C.wrapRim, rim * 0.92);
        pcol.push(col[0], col[1], col[2]);
        psz.push(2.6 + 2.2 * rim + 0.7 * pleat);
        pord.push(0.18 + 0.14 * s);
        if (j === ns - 1) edgeTop.push(x, y, z);
        if (i === nu - 1) edgeInner.push(x, y, z);
        if (i === 0) edgeOuter.push(x, y, z);
      }
    }
    addVelvetGrid(vel, nu, ns, scl3(C.wrapVelvet, side < 0 ? 1.15 : 1.0), ord);
    addPoints(g, pcol, psz, pord);
    addPoints(edgeTop, C.burgRim, 4.1, 0.31);
    addPoints(edgeInner, C.wrapRim, 3.6, 0.28);
    addPoints(edgeOuter, C.wrapRim, 3.8, 0.28);
  }
}

/* ------------------------------------------------- 2. gold ribbon bow */
function ribbonBow() {
  const yc = -2.12, zf = 0.58, ob = 0.29;

  {
    const p = [];
    for (let i = 0; i < 90; i++) {
      const t = -Math.PI * 0.65 + (i / 89) * Math.PI * 1.3;
      for (let j = 0; j < 7; j++) {
        const yb = -0.14 + (j / 6) * 0.28;
        p.push(0.44 * Math.sin(t), yc + yb, 0.42 * Math.cos(t) + 0.16);
      }
    }
    addPoints(p, C.goldBright, 3.2, ob);
  }

  {
    const p = [];
    for (let i = 0; i < 18; i++) {
      const u = -1 + 2 * i / 17;
      for (let j = 0; j < 14; j++) {
        const v = -1 + 2 * j / 13;
        p.push(0.21 * u, yc + 0.16 * v * (1 - 0.16 * u * u), zf + 0.18 * Math.cos(u * 1.15) * Math.cos(v * 0.75) + 0.05);
      }
    }
    addPoints(p, C.pearl, 4.2, ob + 0.02);
    addPoints([0, yc, zf + 0.28], C.goldWarm, 28.0, ob + 0.03, 1);
    addPoints([0, yc, zf + 0.30], C.pearl, 20.0, ob + 0.04, 2);
  }

  const loops = [
    [1.42, 0.56, 0.26, 0.36, 0.10, 0.02],
    [1.18, 0.28, 0.20, 0.26, -0.22, 0.04]
  ];
  for (const side of [-1, 1]) {
    for (const [xr, ya, wd, zb, yt, oo] of loops) {
      const pts = [], col = [], sz = [], ord = [], e0 = [], e1 = [];
      for (let i = 0; i < 72; i++) {
        const u = (i / 71) * Math.PI;
        const su = Math.sin(u);
        for (let j = 0; j < 11; j++) {
          const v = -1 + 2 * j / 10;
          const lx = side * (0.14 + xr * Math.pow(su, 0.78));
          const ly = yc + ya * Math.sin(u * 2) * 0.58 + yt * su + v * wd * (0.45 + 0.75 * su);
          const lz = zf + zb * su + 0.12 * Math.cos(v * 1.4) * su + 0.05;
          pts.push(lx, ly, lz);
          const edge = smoothstep(0.68, 1.0, Math.abs(v));
          const c = mix3(C.goldWarm, C.pearl, edge * 0.85);
          col.push(c[0], c[1], c[2]);
          sz.push(2.6 + 2.1 * edge);
          ord.push(ob + oo);
          if (j === 0) e0.push(lx, ly, lz);
          if (j === 10) e1.push(lx, ly, lz);
        }
      }
      addPoints(pts, col, sz, ord);
      addPoints(e0, C.pearl, 4.0, ob + oo);
      addPoints(e1, C.pearl, 4.0, ob + oo);
    }
  }

  const tail = (ctrl, w0, w1, o0) => {
    const center = catmullRom(ctrl, 34);
    const n = center.length;
    const pts = [], col = [], sz = [], ord = [], r0 = [], r1 = [];
    for (let i = 0; i < n; i++) {
      const a = center[Math.max(0, i - 1)], b = center[Math.min(n - 1, i + 1)];
      const tang = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
      const sideVec = norm(cross(tang, [0, 0, 1]));
      const u = i / (n - 1);
      const width = mix(w0, w1, Math.pow(u, 0.7));
      for (let j = 0; j < 12; j++) {
        const v = -1 + 2 * j / 11;
        const back = -(1 - Math.abs(v)) * 0.28 * smoothstep(0.84, 1.0, u);
        const x = center[i][0] + sideVec[0] * v * width + tang[0] * back;
        const y = center[i][1] + sideVec[1] * v * width + tang[1] * back;
        const z = center[i][2] + sideVec[2] * v * width + tang[2] * back;
        pts.push(x, y, z);
        const rim = clamp01(smoothstep(0.68, 1.0, Math.abs(v)) + smoothstep(0.92, 1.0, u) * 0.8);
        const c = mix3(C.goldWarm, C.pearl, rim * 0.85);
        col.push(c[0], c[1], c[2]);
        sz.push(2.7 + 2.0 * rim);
        ord.push(o0 + 0.09 * u);
        if (j === 0) r0.push(x, y, z);
        if (j === 11) r1.push(x, y, z);
      }
    }
    addPoints(pts, col, sz, ord);
    addPoints(r0, C.pearl, 3.8, o0 + 0.03);
    addPoints(r1, C.pearl, 3.8, o0 + 0.03);
  };

  tail([[-0.10, yc - 0.08, zf + 0.14], [-0.68, yc - 0.62, zf + 0.34], [-1.32, yc - 1.48, zf + 0.36],
        [-1.42, yc - 2.15, zf + 0.22], [-1.08, yc - 2.42, zf + 0.10]], 0.13, 0.22, ob + 0.03);
  tail([[0.10, yc - 0.08, zf + 0.12], [0.65, yc - 0.58, zf + 0.30], [0.98, yc - 1.18, zf + 0.22],
        [0.72, yc - 1.72, zf + 0.06], [0.42, yc - 1.98, zf - 0.08]], 0.13, 0.21, ob + 0.04);
}

/* ------------------------------------------------- 3. beaded roses and buds */
function addRose(center, direction, scale = 1, isChamp = false, petals = 26, isBud = false, ob = 0.38) {
  const b = basisFor(direction);
  const cVel = isChamp ? C.champVelvet : C.burgVelvet;
  const cDark = isChamp ? C.champDark : C.burgDark;
  const cMid = isChamp ? C.champMid : C.burgMid;
  const cHi = isChamp ? C.champBright : C.burgBright;
  const cRim = isChamp ? C.champRim : C.burgRim;

  if (!isBud) {
    addPoints([center[0] + b.y[0] * 0.14 * scale, center[1] + b.y[1] * 0.14 * scale, center[2] + b.y[2] * 0.14 * scale],
      cHi, 19.0 * scale, ob, 1);
  }

  for (let k = 0; k < petals; k++) {
    const q = k / Math.max(1, petals - 1);
    let reach, leanDeg, curlAmt, span, ns, nu;
    if (isBud) {
      reach = scale * (0.42 + 0.58 * q); leanDeg = 6 + 30 * Math.pow(q, 1.1);
      curlAmt = 0.22 * Math.pow(q, 1.3); span = 1.45 - 0.15 * q; ns = 10; nu = 12;
    } else {
      reach = scale * (0.28 + 0.78 * Math.pow(q, 0.92)); leanDeg = 8 + 68 * Math.pow(q, 1.08);
      curlAmt = 0.58 * Math.pow(q, 1.15); span = 1.18 + 0.34 * q;
      ns = q < 0.45 ? 12 : 14;
      nu = q < 0.4 ? 14 : (q < 0.75 ? 18 : 22);
    }
    const lean = leanDeg * Math.PI / 180;
    const ordP = ob + 0.14 * q;
    const pts = [], col = [], sz = [], ord = [], vel = [], vcol = [];
    const topRow = [], leftCol = [], rightCol = [];

    for (let i = 0; i < ns; i++) {
      const s = 0.08 + (1.0 - 0.08) * (i / (ns - 1));
      const curl = curlAmt * smoothstep(0.56, 1.0, s);
      for (let j = 0; j < nu; j++) {
        const u = -1 + 2 * j / (nu - 1);
        const tipPoint = 0.13 * Math.exp(-Math.pow(u / 0.38, 2)) * smoothstep(0.62, 1.0, s);
        const edgeShape = 1.0 - 0.28 * Math.pow(Math.abs(u), 2.35) + tipPoint;
        const ruffle = 0.032 * Math.sin(u * 4.2 + k * 1.9) * smoothstep(0.65, 1.0, s);
        const cupR = reach * (0.14 + 0.86 * s) * (edgeShape * Math.sin(lean) + 0.22 * curl + ruffle);
        const cupH = reach * (0.04 + s * edgeShape * Math.cos(lean) - 0.24 * curl * (0.7 + 0.3 * (1 - Math.abs(u))));
        const ang = GOLDEN_ANGLE * k + u * span * 0.58;
        const w = toWorld(center, b, [cupR * Math.cos(ang), cupH, cupR * Math.sin(ang)]);
        pts.push(w[0], w[1], w[2]);

        const vr = cupR * 0.96;
        const vw = toWorld(center, b, [vr * Math.cos(ang), cupH - 0.035 * scale, vr * Math.sin(ang)]);
        vel.push(vw[0], vw[1], vw[2]);
        vcol.push(mix3(scl3(cVel, 0.65), scl3(cVel, 1.55), s));

        const rim = clamp01(smoothstep(0.82, 1.0, s) + 0.85 * smoothstep(0.86, 1.0, Math.abs(u)) * smoothstep(0.28, 0.72, s));
        const shade = clamp01(0.14 + 0.56 * s + 0.24 * q - 0.08 * u * u);
        let c = mix3(cDark, cMid, shade);
        c = mix3(c, cHi, smoothstep(0.55, 0.95, s) * 0.55);
        c = mix3(c, cRim, rim * 0.95);
        col.push(c[0], c[1], c[2]);
        sz.push((2.35 + 1.9 * rim) * (0.85 + 0.28 * scale));
        ord.push(ordP + 0.02 * s);

        if (i === ns - 1) topRow.push(w);
        if (j === 0 && i >= 2) leftCol.push(w);
        if (j === nu - 1 && i >= 2) rightCol.push(w);
      }
    }
    addVelvetGrid(vel, ns, nu, vcol, ordP);
    addPoints(pts, col, sz, ord);

    const rimPts = [], rimOrder = [];
    const pushRim = (w) => { rimPts.push(w[0], w[1], w[2]); rimOrder.push(ordP + 0.025); };
    for (const w of topRow) pushRim(w);
    for (let i = 0; i < topRow.length - 1; i++) {
      const a = topRow[i], c = topRow[i + 1];
      pushRim([(a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2]);
    }
    for (const w of leftCol) pushRim(w);
    for (const w of rightCol) pushRim(w);
    addPoints(rimPts, cRim, (3.4 + 1.0 * q) * (0.85 + 0.2 * scale), rimOrder);

    if (!isBud && k >= petals - 7 && k % 2 === 0) {
      const w = topRow[Math.floor(nu / 2)] || topRow[0];
      addPoints([w[0], w[1], w[2]], cRim, 14.0 * scale, ordP + 0.04, 2);
    }
  }
}

function addStem(pStart, pEnd, order = 0.34) {
  const mid = [(pStart[0] + pEnd[0]) / 2 + uni(-0.18, 0.18), (pStart[1] + pEnd[1]) / 2 + 0.1, (pStart[2] + pEnd[2]) / 2 - 0.10];
  const p = [];
  for (let i = 0; i < 32; i++) {
    const t = i / 31, it = 1 - t;
    p.push(it * it * pStart[0] + 2 * it * t * mid[0] + t * t * pEnd[0],
           it * it * pStart[1] + 2 * it * t * mid[1] + t * t * pEnd[1],
           it * it * pStart[2] + 2 * it * t * mid[2] + t * t * pEnd[2]);
  }
  addPoints(p, scl3(C.goldDeep, 1.15), 2.5, order);
}

/* ------------------------------------------------- 4. filigree leaves, baby's breath */
function addGoldenLeaf(base, direction, length = 1.05, width = 0.38, order = 0.55) {
  const b = basisFor(direction);
  const ns = 15, nu = 9;
  const g = [], vel = [], col = [], sz = [], ord = [];
  const e0 = [], e1 = [], mid = [];
  for (let i = 0; i < ns; i++) {
    const s = i / (ns - 1);
    const profile = Math.pow(Math.sin(s * Math.PI), 0.78) * (1 - 0.18 * s);
    const arch = -0.16 * length * Math.pow(s, 1.8);
    for (let j = 0; j < nu; j++) {
      const u = -1 + 2 * j / (nu - 1);
      const lz = arch + 0.06 * width * (1 - Math.abs(u));
      const w = toWorld(base, b, [u * width * profile, s * length, lz]);
      g.push(w[0], w[1], w[2]);
      vel.push(w[0] - b.z[0] * 0.03, w[1] - b.z[1] * 0.03, w[2] - b.z[2] * 0.03);
      const edge = smoothstep(0.68, 1.0, Math.abs(u));
      const midrib = smoothstep(0.28, 0, Math.abs(u));
      const c = mix3(C.goldDeep, C.goldBright, clamp01(edge * 0.85 + midrib * 0.7));
      col.push(c[0], c[1], c[2]);
      sz.push(2.3 + 1.5 * edge);
      ord.push(order + 0.02);
      if (j === 0) e0.push(w[0], w[1], w[2]);
      if (j === nu - 1) e1.push(w[0], w[1], w[2]);
      if (j === Math.floor(nu / 2)) mid.push(w[0], w[1], w[2]);
    }
  }
  addVelvetGrid(vel, ns, nu, C.leafVelvet, order);
  addPoints(g, col, sz, ord);
  addPoints(e0, C.goldBright, 3.2, order + 0.03);
  addPoints(e1, C.goldBright, 3.2, order + 0.03);
  addPoints(mid, C.goldBright, 3.0, order + 0.03);
}

function addSprig(base, direction, height = 1.25, spread = 0.55, order = 0.60) {
  const b = basisFor(direction);
  const cluster = (tip, ot) => {
    const nb = 4 + Math.floor(rnd() * 3);
    for (let n = 0; n < nb; n++) {
      const bp = [tip[0] + gauss(0.068), tip[1] + gauss(0.068), tip[2] + gauss(0.068)];
      const pet = [];
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2;
        const w = toWorld(bp, b, [0.032 * Math.cos(a), 0.032 * Math.sin(a), 0]);
        pet.push(w[0], w[1], w[2]);
      }
      addPoints(pet, C.pearl, 2.7, ot);
      addPoints(bp, C.goldBright, 3.8, ot);
    }
    if (rnd() < 0.35) addPoints(tip, C.pearl, 10.5, ot + 0.02, 2);
  };

  const nb = 6;
  for (let i = 0; i < nb; i++) {
    const t0 = 0.25 + 0.65 * (i / (nb - 1));
    const phi = i * 2.15 + uni(-0.35, 0.35);
    const start = toWorld(base, b, [0, height * t0 * 0.65, 0]);
    const end = toWorld(base, b, [
      spread * (0.45 + 0.55 * (i % 2)) * Math.cos(phi),
      height * (0.55 + 0.50 * (i / (nb - 1))),
      spread * 0.45 * Math.sin(phi)]);
    const p = [];
    for (let k = 0; k < 16; k++) {
      const t = k / 15;
      p.push(mix(start[0], end[0], t), mix(start[1], end[1], t), mix(start[2], end[2], t));
    }
    addPoints(p, scl3(C.goldWarm, 0.82), 2.0, order);
    cluster(end, order + 0.03);
  }
  const top = toWorld(base, b, [0, height, 0]);
  const p = [];
  for (let k = 0; k < 20; k++) {
    const t = k / 19;
    p.push(mix(base[0], top[0], t), mix(base[1], top[1], t), mix(base[2], top[2], t));
  }
  addPoints(p, scl3(C.goldWarm, 0.85), 2.1, order);
  cluster(top, order + 0.04);
}

/* ------------------------------------------------- 5. crystalline snowflakes */
function addSnowflake(center, radius = 0.45, order = 0.80, tiltZ = 0, tiltY = 0) {
  const pts = [], sizes = [];
  for (let k = 0; k < 6; k++) {
    const ang = k * Math.PI / 3;
    const dx = Math.cos(ang), dy = Math.sin(ang);
    for (let i = 0; i < 15; i++) {
      const r = radius * i / 14;
      pts.push(r * dx, r * dy, 0);
      sizes.push(mix(3.4, 2.4, i / 14));
    }
    for (const [frac, blen] of [[0.30, 0.18], [0.56, 0.34], [0.79, 0.22]]) {
      const bx = radius * frac * dx, by = radius * frac * dy;
      for (const sgn of [-1, 1]) {
        const ba = ang + sgn * 0.92;
        for (let i = 0; i < 7; i++) {
          const br = (radius * blen) * i / 6;
          pts.push(bx + br * Math.cos(ba), by + br * Math.sin(ba), 0);
          sizes.push(2.55);
        }
      }
    }
    const nextAng = (k + 1) * Math.PI / 3;
    const hr = radius * 0.24;
    for (let i = 0; i < 6; i++) {
      const t = i / 5;
      pts.push(mix(hr * dx, hr * Math.cos(nextAng), t), mix(hr * dy, hr * Math.sin(nextAng), t), 0);
      sizes.push(2.2);
    }
  }
  const cz = Math.cos(tiltZ), sz = Math.sin(tiltZ), cy = Math.cos(tiltY), sy = Math.sin(tiltY);
  const out = [], outSz = [];
  for (let i = 0; i < pts.length; i += 3) {
    let x = pts[i], y = pts[i + 1], z = pts[i + 2];
    let x1 = x * cz - y * sz, y1 = x * sz + y * cz;
    let x2 = x1 * cy + z * sy, z2 = -x1 * sy + z * cy;
    out.push(x2 + center[0], y1 + center[1], z2 + center[2]);
    outSz.push(sizes[i / 3]);
  }
  addPoints(out, C.snow, outSz, order, 3);
  addPoints(center, C.goldBright, 30.0 * radius, order, 1);
  addPoints(center, C.pearl, 28.0 * radius, order + 0.01, 2);
}

/* ------------------------------------------------- 6. spiral to heart light trail */
function spiralHeartTrail() {
  const ctrl = [
    [-0.55, -5.22, 0.55], [0.35, -4.80, 0.96], [1.32, -4.28, 0.76], [1.85, -3.65, 0.10],
    [1.15, -3.02, -0.95], [-0.78, -3.28, -1.08], [-2.02, -3.22, -0.25], [-2.62, -2.42, 0.65],
    [-1.92, -1.55, 1.26], [-0.18, -0.82, 1.50], [1.52, -0.68, 1.22], [2.68, -0.45, 0.62],
    [3.08, 0.62, -0.02], [2.55, 1.96, -0.62], [2.95, 3.18, -0.32], [2.38, 4.46, -0.05],
    [1.18, 4.86, 0.14], [0.12, 4.22, -0.18], [-0.95, 4.48, 0.12], [-2.18, 3.96, 0.26],
    [-2.92, 2.88, 0.02], [-2.58, 1.95, -0.35]
  ];
  const curve = catmullRom(ctrl, 48);
  const n = curve.length;
  const tOf = (i) => i / (n - 1);

  { /* ribbon of light */
    const p = [], ord = [], trail = [];
    for (let i = 0; i < n; i++) {
      const t = tOf(i);
      p.push(curve[i][0], curve[i][1], curve[i][2]);
      ord.push(0.60 + 0.34 * t);
      trail.push(t);
    }
    addPoints(p, C.trailPeach, 3.4, ord, 0, null, trail);
  }
  { /* glow beads */
    const p = [], ord = [], trail = [];
    for (let i = 0; i < n; i += 4) {
      p.push(curve[i][0], curve[i][1], curve[i][2]);
      ord.push(0.60 + 0.34 * tOf(i));
      trail.push(tOf(i));
    }
    addPoints(p, C.goldWarm, 15.0, ord, 1, null, trail);
  }
  { /* pearls and stars */
    const pp = [], po = [], pt = [];
    for (let i = 0; i < n; i += 18) {
      pp.push(curve[i][0], curve[i][1], curve[i][2]);
      po.push(0.60 + 0.34 * tOf(i)); pt.push(tOf(i));
    }
    addPoints(pp, C.pearl, 5.6, po, 0, null, pt);
    const sp = [], so = [], st = [];
    for (let i = 6; i < n; i += 32) {
      sp.push(curve[i][0], curve[i][1], curve[i][2]);
      so.push(0.61 + 0.34 * tOf(i)); st.push(tOf(i));
    }
    addPoints(sp, C.pearl, 21.5, so, 2, null, st);
  }
  { /* drifting dust along the trail */
    const p = [], col = [], sz = [], ord = [], trail = [];
    for (let k = 0; k < 520; k++) {
      const i = Math.floor(rnd() * n);
      const c = curve[i];
      p.push(c[0] + gauss(0.15), c[1] + gauss(0.15), c[2] + gauss(0.15));
      const cc = mix3(C.trailPeach, C.pearl, rnd());
      col.push(cc[0], cc[1], cc[2]);
      sz.push(uni(1.7, 3.8));
      ord.push(0.60 + 0.34 * tOf(i));
      trail.push(tOf(i));
    }
    addPoints(p, col, sz, ord, 0, null, trail);
  }
  { /* small arc over the top */
    const arc = catmullRom([[0.12, 4.22, -0.18], [-0.38, 3.52, -0.35], [-1.08, 3.92, 0.18],
                            [-1.85, 4.28, 0.22], [-2.75, 3.60, 0.10]], 30);
    const p = [], ord = [], trail = [], sp = [], so = [], st = [];
    arc.forEach((c, i) => {
      const t = 0.75 + 0.25 * (i / (arc.length - 1));
      p.push(c[0], c[1], c[2]);
      ord.push(0.78 + 0.14 * (i / (arc.length - 1)));
      trail.push(t);
      if (i % 16 === 0) { sp.push(c[0], c[1], c[2]); so.push(0.85); st.push(t); }
    });
    addPoints(p, C.goldWarm, 2.8, ord, 0, null, trail);
    addPoints(sp, C.pearl, 15.0, so, 2, null, st);
  }

  const flakes = [
    [[1.55, 4.78, 0.18], 0.58, 0.88, 0.12, -0.12], [[-1.82, 4.06, 0.28], 0.50, 0.90, -0.15, 0.14],
    [[1.78, 0.96, 0.88], 0.42, 0.78, 0.25, -0.18], [[2.52, -0.52, 0.76], 0.44, 0.74, -0.10, -0.22],
    [[0.20, -0.82, 1.48], 0.38, 0.72, 0.18, 0.04], [[-1.68, -1.66, 1.12], 0.26, 0.70, -0.22, 0.18],
    [[-1.78, -3.28, 0.65], 0.30, 0.68, 0.14, 0.20], [[1.08, -4.18, 0.80], 0.29, 0.64, -0.12, -0.15]
  ];
  for (const [pos, rad, ord, tz, ty] of flakes) addSnowflake(pos, rad, ord, tz, ty);

  for (const [sx, sy, sz2, ss] of [
    [-2.55, 2.72, 0.30, 20.0], [-2.82, 1.75, 0.25, 18.0], [-1.42, 4.48, 0.10, 19.0],
    [2.85, 2.22, -0.20, 18.0], [-2.52, -0.88, 0.65, 21.0], [1.98, -1.78, 0.55, 20.0],
    [-0.88, -1.95, 1.25, 17.0], [2.28, -2.55, 0.35, 18.0], [0.00, 5.35, 0.20, 22.0],
    [-3.20, 0.40, 0.40, 19.0]]) {
    addPoints([sx, sy, sz2], C.pearl, ss, uni(0.68, 0.96), 2);
  }

  { /* ambient sky dust */
    const p = [], sz = [], ord = [];
    for (let i = 0; i < 340; i++) {
      p.push(uni(-3.6, 3.6), uni(-5.6, 5.6), uni(-2.0, 2.0));
      sz.push(uni(1.6, 3.8));
      ord.push(uni(0.20, 0.98));
    }
    addPoints(p, C.goldBright, sz, ord);
  }
}

/* ------------------------------------------------------------- whole bouquet */
export function buildBouquet() {
  bouquetWrap();
  ribbonBow();

  const roses = [
    [[0.00, 0.18, 0.82], [0.00, 0.44, 0.90], 1.18, true, 28, false, 0.34],
    [[-1.48, 0.94, 0.32], [-0.40, 0.48, 0.78], 1.05, false, 26, false, 0.38],
    [[0.82, 1.38, 0.26], [0.24, 0.50, 0.83], 1.06, false, 26, false, 0.40],
    [[-0.78, 2.26, -0.06], [-0.22, 0.58, 0.78], 1.04, true, 26, false, 0.42],
    [[0.58, 2.86, -0.34], [0.14, 0.62, 0.77], 0.96, false, 24, false, 0.45],
    [[1.68, 2.14, -0.10], [0.56, 0.46, 0.69], 0.84, true, 22, false, 0.46],
    [[1.40, 0.36, 0.64], [0.46, 0.42, 0.78], 0.70, false, 20, false, 0.44],
    [[-0.62, 3.56, -0.28], [-0.18, 0.88, 0.44], 0.46, false, 14, true, 0.50],
    [[-2.08, 2.66, 0.04], [-0.68, 0.66, 0.32], 0.38, false, 13, true, 0.51],
    [[2.34, 1.56, 0.08], [0.76, 0.56, 0.32], 0.38, false, 13, true, 0.52]
  ];
  for (const [pos, dir, s, ch, np, bud, ob] of roses) {
    addRose(pos, dir, s, ch, np, bud, ob);
    addStem([pos[0] * 0.18, -1.65, pos[2] * 0.15 - 0.1], pos, 0.33);
  }

  for (const [b, d, ln, wd] of [
    [[-1.95, 1.10, 0.22], [-0.96, 0.26, 0.10], 1.12, 0.34],
    [[-2.05, 1.52, 0.06], [-0.88, 0.46, 0.02], 0.74, 0.24],
    [[1.98, 0.96, 0.26], [0.96, 0.20, 0.12], 1.04, 0.32],
    [[1.16, 3.06, -0.35], [0.38, 0.92, -0.08], 0.92, 0.26],
    [[1.24, 2.98, -0.36], [0.86, 0.50, -0.05], 0.68, 0.20],
    [[1.06, 3.00, -0.32], [-0.28, 0.95, -0.04], 0.60, 0.18],
    [[0.80, 0.06, 0.70], [0.78, -0.35, 0.48], 0.56, 0.18]]) {
    addGoldenLeaf(b, d, ln, wd, 0.52);
  }

  for (const [b, d, h, sp] of [
    [[0.00, 0.90, 0.42], [-0.18, 0.94, 0.26], 1.35, 0.55],
    [[0.22, 0.86, 0.34], [0.24, 0.94, 0.22], 1.48, 0.52],
    [[-0.55, 1.25, 0.25], [-0.42, 0.88, 0.20], 1.15, 0.45],
    [[-1.42, 1.45, 0.28], [-0.65, 0.72, 0.24], 1.12, 0.44],
    [[-1.15, 2.10, -0.05], [-0.52, 0.84, 0.12], 1.02, 0.42],
    [[-0.12, 2.42, -0.22], [0.05, 0.98, 0.05], 1.38, 0.46],
    [[0.98, 2.05, -0.08], [0.46, 0.88, 0.12], 1.08, 0.42],
    [[1.56, 1.50, 0.24], [0.68, 0.70, 0.22], 1.05, 0.40],
    [[1.85, 2.22, -0.08], [0.78, 0.60, 0.15], 0.95, 0.36],
    [[-0.82, 0.02, 0.65], [-0.68, 0.55, 0.46], 0.78, 0.34],
    [[0.72, -0.02, 0.68], [0.68, 0.52, 0.48], 0.76, 0.34],
    [[-1.82, 1.95, 0.14], [-0.82, 0.55, 0.12], 0.88, 0.35],
    [[0.38, 3.12, -0.35], [-0.18, 0.96, 0.06], 0.95, 0.34],
    [[1.18, 2.95, -0.28], [0.58, 0.80, 0.06], 0.90, 0.34]]) {
    addSprig(b, d, h, sp, 0.56);
  }

  spiralHeartTrail();

  return {
    points: {
      position: new Float32Array(B.pos), color: new Float32Array(B.col),
      size: new Float32Array(B.size), order: new Float32Array(B.order),
      phase: new Float32Array(B.phase), type: new Float32Array(B.type),
      trail: new Float32Array(B.trail)
    },
    mesh: {
      position: new Float32Array(B.mpos), color: new Float32Array(B.mcol),
      order: new Float32Array(B.mord)
    },
    counts: { particles: B.pos.length / 3, meshTris: B.mpos.length / 9 }
  };
}
