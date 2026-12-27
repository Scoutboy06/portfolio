// The live start page. index.html holds the content, shaders.js the light, textures.json the objects.
import { VS, WALL, OBJF } from './shaders.js';
import TEXTURES from './textures.json';

const $ = (s, r = document) => r.querySelector(s),
  $$ = (s, r = document) => [...r.querySelectorAll(s)],
  cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)),
  ss = (x) => x * x * (3 - 2 * x),
  seg = (p, a, b) => ss(cl((p - a) / (b - a))),
  mix = (a, b, t) => a + (b - a) * t;
// once the page has fallen back to plain (see index.html), the stage stays off and the browser scrolls
const live = () => document.documentElement.classList.contains('live');
if (!live()) throw Error('The plain page is already showing');
// the phone layout: the same query as in stage.css
const PHONE = matchMedia('(max-width: 760px) and (max-aspect-ratio: 1/1)'),
  nar_ = () => PHONE.matches,
  // tall enough for the upright picture of the room, with the heading above the sleeves
  tall = () => W / H < 0.66;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches,
  touch = !matchMedia('(any-hover:hover)').matches;
// ---- the timeline. Everything is placed on one line, 0 to 11, drawn for four projects.
// `sp` is how far you have scrolled; with fewer projects the line is shorter, and at4() stretches it back to the full one
const PROJECTS = $$('.pr').map((e) => e.dataset.name),
  N = PROJECTS.length,
  P0 = 2.45,
  PD = 0.975,
  FIRST = P0 + 0.42,
  SPAN = (N - 1) * PD,
  GAP = (4 - N) * PD,
  END = 11 - GAP,
  CAREER = N + 2;
const at4 = (s) => (s <= FIRST ? s : s >= FIRST + SPAN ? s + GAP : FIRST + ((s - FIRST) * 3) / (N - 1));
// ---- text: every word sits in a mask and slides through it
const masks = (el) => {
  if ($('br', el)) {
    const h = el.innerHTML.split('<br>');
    el.innerHTML = h.map((t) => `<span>${t}</span>`).join('<br>');
    return [...el.querySelectorAll('span')].map(masks).flat();
  }
  const w = el.textContent.trim().split(/\s+/);
  el.innerHTML = w.map((x) => `<span class="m"><i>${x}</i></span>`).join(' ');
  return $$('i', el);
};
const layers = [];
function layer(el, a, b, c, d, ws, v0 = a, v1 = d, own = false) {
  layers.push({ el, a, b, c, d, ws, v0, v1, own });
}
$$('.pr').forEach((e, i) => {
  const c0 = FIRST + i * PD;
  layer(
    e,
    c0 - 0.46,
    c0 - 0.02,
    c0 + 0.02,
    c0 + 0.44,
    [masks($('h2', e)), masks($('p', e)), [$('small', e), ...$$('a', e), ...$$('.car', e)]],
    c0 - 0.95 * PD,
    c0 + 0.95 * PD,
    true,
  );
});
const cells = $$('.row>*').map(masks).flat(),
  carH = masks($('#career h2'));
layer($('#career'), 6.2, 6.84, 6.88, 7.22, [carH, cells]);
for (const [k, a, b, c, d] of [
  ['#side-b', 8.5, 8.96, 9.02, 9.36],
  ['#music', 9.4, 9.82, 9.86, 10.12],
])
  layer($(k), a, b, c, d, [masks($(k + ' h2')), k == '#music' ? [] : $(k + ' p') ? masks($(k + ' p')) : []]);
layer($('#contact'), 10.3, 10.94, 99, 100, [masks($('#contact h2'))]);
const shots = $$('.fr'),
  slide = shots.map(() => 0),
  turn = (i, d) => {
    const e = $$(':scope > :not(noscript)', shots[i]),
      n = e.length;
    slide[i] = (slide[i] + d + n) % n;
    e.forEach((x, k) => x.classList.toggle('on', k == slide[i]));
    const l = $('.car span', shots[i].parentNode);
    if (l) l.textContent = `${slide[i] + 1} / ${n}`;
    played = -2;
  };
// films start by themselves, unless you asked for less motion: then they keep their play button
if (!calm) $$('.fr video').forEach((v) => v.removeAttribute('controls'));
// pictures and films load once the lamp is up, or as soon as you leave the first screen
const reveal = () => {
  if (!$('.pr.near'))
    $$('.pr').forEach((e) => {
      e.classList.add('near');
      $$('video', e).forEach((v) => (v.poster = v.dataset.poster));
    });
};
let played = -1;
const plays = (i) => {
  if (i == played) return;
  played = i;
  $$('.fr video').forEach((v) => {
    const a = i >= 0 && shots[i].contains(v) && v.classList.contains('on');
    if (a && !calm && v.paused) v.currentTime = 0;
    if (a && !calm)
      v.play().catch((x) => x.name == 'NotAllowedError' && (v.controls = true)); // autoplay is off: show the play button
    else v.pause();
  });
};
function texts(p, s) {
  for (const L of layers) {
    const q = L.own ? s : p,
      on = q > L.v0 && q < L.v1;
    L.el.classList.toggle('v', on);
    if (!on) continue;
    const i = cl((q - L.a) / (L.b - L.a)),
      o = cl((q - L.c) / (L.d - L.c));
    for (const g of L.ws) {
      const n = g.length,
        st = Math.min(0.6, 0.09 * n);
      g.forEach((e, k) => {
        const d = n > 1 ? (k / (n - 1)) * st : 0,
          x = 1 - (1 - cl((i - d) / (1 - st))) ** 3,
          y = cl((o - d * 0.5) / (1 - st * 0.5)) ** 2;
        e.style.transform = `translateY(${(1 - x) * 115 - y * 115}%)`;
        if (!e.closest('.m')) e.style.opacity = x * (1 - y);
      });
    }
  }
  const h = $('#hero'),
    h2 = $('#hero2');
  h.classList.toggle('v', p < 1.25);
  h2.classList.toggle('v', p < 1.25);
  if (p < 1.25) {
    const q = Math.max(0, p - 0.42) * 1.35,
      e = q * q * 0.6 + q * 0.4;
    $('#h1a').style.transform = `translate(${-e * 46}vw,${-e * 22}vh)`;
    $('#h1b').style.transform = `translate(${e * 30}vw,${-e * 74}vh)`;
    $('#sub').style.opacity = 1 - seg(p, 0.5, 0.72);
    h.style.opacity = h2.style.opacity = 1 - seg(p, 0.75, 1.05);
    h.style.color = h2.style.color = `color-mix(in oklab,#ffeed6 ${warmV * 100}%,#a9bfea)`;
  }
  const y = $('#say');
  y.classList.toggle('v', p > 0.72 && p < 2.4);
  if (p > 0.72 && p < 2.4) {
    if (p > 1.0) y.classList.add('lit');
    else if (p < 0.95) y.classList.remove('lit');
    y.style.transform = `translateY(${(1 - seg(p, 0.72, 1.2)) * 60 - (p > 1.2 ? (p - 1.2) * 7 : 0) - seg(p, 1.56, 2.3) * 110}vh)`;
  }
  shots.forEach((m, i) => {
    const u = (s - FIRST - i * PD) / PD;
    if (Math.abs(u) > 0.97) return;
    m.style.transform = `translateY(${-u * 118}vh) rotateX(${u * 24 - mv[1] * 7}deg) rotateY(${-7 + mv[0] * 11}deg)`;
    m.style.filter = `brightness(${m.closest('.light') ? 0.82 : 1})`;
  });
  const f = $('#flip');
  f.classList.toggle('v', p > 7.2 && p < 8.6);
  const k = (p - 7.84) * 1.0;
  $('#fa').style.cssText =
    `opacity:${p < 7.84 ? 1 : 0};transform:translateY(${(1 - seg(p, 7.2, 7.6)) * 110 - k * 14}vh)`;
  $('#fb').style.cssText =
    `opacity:${p >= 7.84 ? 1 : 0};transform:translateY(${-k * 14 - seg(p, 8.2, 8.6) * 110}vh)`;
  const c = seg(p, 6.15, 6.84) * (1 - seg(p, 6.88, 7.22));
  $$('#career .h').forEach((e, i) => (e.style.transform = `scaleX(${cl(c * 1.5 - i * 0.1)})`));
  $$('#career .w').forEach((e) => (e.style.transform = `scaleY(${c})`));
  const eg = $('#contact .g');
  eg.style.transform = `scaleX(${seg(p, 10.45, 10.95)})`;
  eg.style.bottom = 'auto';
  eg.style.top = H * 0.843 + 'px';
}
// ---- objects: [scroll position, x, y (-1..1 across the screen), height, rotation]
const K = {
  lamp: [
    [0, 0.4, 0.34, 1.0, 0],
    [0.42, 0.4, 0.34, 1.0, 0],
    [1.0, 0.66, -0.1, 0.98, 0.04],
    [1.55, 0.8, -0.42, 0.96, 0.08],
    [1.95, 0.92, -0.95, 0.95, 0.12],
    [2.5, 1.2, -2.4, 0.95, 0.16],
    [2.6, 1.2, -2.4, 0.3, 0],
    [9.9, 0.62, -1.9, 0.3, 0],
    [11, 0.66, 0.336, 0.35, 0],
  ],
  vinyl: [],
  plant: [
    [0.85, -0.62, 3.3, 1.5],
    [1.5, -0.66, 1.62, 1.6],
    [2.35, -0.7, -2.6, 1.8],
  ],
  keys: [
    [5.9, -1.0, 3.2, 1.05],
    [6.86, -1.05, 0.84, 1.0],
    [7.35, -0.95, -2.9, 1.1],
  ],
  cup: [
    [5.95, 0.86, 2.4, 0.62],
    [6.86, 0.88, 1.04, 0.62],
    [7.4, 0.82, -1.9, 0.62],
  ],
  board: [
    [8.15, 0, 2.6, 1.06],
    [9.0, 0, 0.34, 1.12],
    [9.65, 0, -2.4, 1.2],
  ],
  king: [
    [8.35, -0.74, 3.0, 0.85, -0.3],
    [9.0, -0.8, 0.62, 0.85, -0.08],
    [9.6, -0.86, -3.2, 0.85, 0.25],
  ],
  knight: [
    [8.2, 0.72, 1.9, 0.32, 0.5],
    [9.0, 0.74, -0.42, 0.32, 0.12],
    [9.6, 0.78, -1.9, 0.32, -0.3],
  ],
  queen: [
    [8.4, 0.38, 1.9, 0.2, -0.4],
    [9.0, 0.44, -0.62, 0.2, -0.12],
    [9.7, 0.42, -1.7, 0.2, 0.3],
  ],
};
// where the record sits while projects play; the tonearm is placed from it
const recAt = () => {
  const a = W / H;
  if (nar_()) return [-0.42, 0.92 + Math.max(0, a - 0.7) * 1.6, Math.min(1.25, a * 1.32) / 0.62];
  if (a < 1.35) return [-0.72, 0.44, a * 0.66];
  const z = Math.min(1.22, a * 0.7);
  return [-0.74 + 0, 0.06, z];
};
const placeRec = () => {
  const [x, y, z] = recAt(),
    fz = nar_() ? 0.98 : W / H < 1.1 ? 0.58 : 0.8;
  K.vinyl = [
    [1.75, x - 0.35, 2.6, z * 0.95],
    [2.87, x, y + 0.04, z],
    [5.795, x + 0.02, y - 0.04, z],
    [6.5, -1.3, -2.2, z * 0.95],
    [7.05, 0.0, 2.5, 0.7],
    [7.6, 0, 0.05, fz],
    [8.15, 0, -0.05, fz],
    [8.65, 0.5, -2.7, 0.9],
  ];
};
const at = (k, p) => {
  const a = K[k],
    n = a.length;
  if (p <= a[0][0]) return a[0].slice(1);
  if (p >= a[n - 1][0]) return a[n - 1].slice(1);
  let i = 0;
  while (p > a[i + 1][0]) i++;
  const h = (i) => a[i + 1][0] - a[i][0],
    m = (i, j) => ((a[i + 1][j] ?? 0) - (a[i][j] ?? 0)) / h(i),
    D = (i, j) => {
      if (i == 0) return m(0, j);
      if (i == n - 1) return m(n - 2, j);
      const x = m(i - 1, j),
        y = m(i, j);
      return x * y <= 0 ? 0 : (2 * x * y) / (x + y);
    },
    u = (p - a[i][0]) / h(i),
    w = u * u * (3 - 2 * u);
  return Array.from({ length: Math.max(...a.map((x) => x.length)) - 1 }, (_, q) => {
    const j = q + 1;
    return (
      (a[i][j] ?? 0) * (1 - w) +
      (a[i + 1][j] ?? 0) * w +
      h(i) * (D(i, j) * u * (1 - u) ** 2 - D(i + 1, j) * u * u * (1 - u))
    );
  });
};
// ---- webgl
function ctx(id, vs, fs, alpha) {
  const c = $(id),
    g = c.getContext('webgl2', { alpha, antialias: false, premultipliedAlpha: true }),
    pr = g.createProgram();
  for (const [t, s] of [
    [g.VERTEX_SHADER, vs],
    [g.FRAGMENT_SHADER, fs],
  ]) {
    const x = g.createShader(t);
    g.shaderSource(x, s);
    g.compileShader(x);
    if (!g.getShaderParameter(x, g.COMPILE_STATUS)) throw Error(id + g.getShaderInfoLog(x));
    g.attachShader(pr, x);
  }
  g.linkProgram(pr);
  if (!g.getProgramParameter(pr, g.LINK_STATUS)) throw Error(g.getProgramInfoLog(pr));
  g.useProgram(pr);
  g.bindVertexArray(g.createVertexArray());
  const L = {};
  return {
    c,
    g,
    u: (n, ...v) => {
      L[n] ??= g.getUniformLocation(pr, n);
      g['uniform' + v.length + 'f'](L[n], ...v);
    },
    i: (n, v) => {
      L[n] ??= g.getUniformLocation(pr, n);
      g.uniform1i(L[n], v);
    },
  };
}
const Wa = ctx(
    '#wall',
    '#version 300 es\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}',
    WALL,
    false,
  ),
  Ob = ctx('#obj', VS, OBJF, true),
  G = Ob.g;
G.enable(G.BLEND);
let W, H, DPR;
function size() {
  DPR = Math.min(devicePixelRatio, 1.5);
  W = innerWidth;
  H = innerHeight;
  for (const q of [Wa, Ob]) {
    q.c.width = W * DPR;
    q.c.height = H * DPR;
    q.c.style.width = W + 'px';
    q.c.style.height = H + 'px';
    q.g.viewport(0, 0, W * DPR, H * DPR);
  }
}
size();
placeRec();
addEventListener('resize', () => {
  size();
  placeRec();
  layout();
});
const S = {},
  Lt = {};
const tex = async (blob) => {
  const m = await createImageBitmap(blob, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }),
    t = G.createTexture();
  G.bindTexture(G.TEXTURE_2D, t);
  G.pixelStorei(G.UNPACK_COLORSPACE_CONVERSION_WEBGL, G.NONE);
  G.texImage2D(G.TEXTURE_2D, 0, G.RGB8, G.RGB, G.UNSIGNED_BYTE, m);
  G.generateMipmap(G.TEXTURE_2D);
  G.texParameteri(G.TEXTURE_2D, G.TEXTURE_MIN_FILTER, G.LINEAR_MIPMAP_LINEAR);
  G.texParameteri(G.TEXTURE_2D, G.TEXTURE_WRAP_S, G.CLAMP_TO_EDGE);
  G.texParameteri(G.TEXTURE_2D, G.TEXTURE_WRAP_T, G.CLAMP_TO_EDGE);
  m.close?.();
  return t;
};
['W', 'C', 'X', 'D', 'La', 'Lb', 'Z'].forEach((n, i) => Ob.i(n, i));
const bind = (i, t) => {
  G.activeTexture(G.TEXTURE0 + i);
  G.bindTexture(G.TEXTURE_2D, t);
};
let mouse = [-9, -9],
  mv = [0, 0],
  cur = null,
  ci = 0,
  sp = 0,
  warmV = 0,
  coolV = 1,
  lit = false,
  endOff = false,
  spin = 0,
  last = 0,
  tnow = 0,
  lampBox = null;
function draw(k, [x, y, s, rot = 0], o = {}) {
  const q = S[k];
  if (!q || s <= 0) return;
  const shown_ = calm ? 1 : cl((tnow - q.t) / 0.5);
  const m = o.depth ?? 0.5,
    small = nar_() ? 0.62 : 1;
  let h = s * H * small,
    w = h * q.a;
  const px = W / 2 + (x * W) / 2 + (calm ? 0 : -mv[0] * m * 34),
    py = H / 2 + (y * H) / 2 + (calm ? 0 : -mv[1] * m * 24);
  const piv = o.piv || [0.5, 0.5];
  if (py + h * 1.2 < 0 || py - h * 1.2 > H || px + w * 1.2 < 0 || px - w * 1.2 > W) return [px, py, h];
  [q.w, q.c, q.x, q.d].forEach((t, i) => bind(i, t));
  const D = DPR;
  Ob.u('res', W * D, H * D);
  Ob.u('half_', (w * D) / 2, (h * D) / 2);
  Ob.u('piv', ...piv);
  Ob.u('rs', Math.cos(rot), Math.sin(rot));
  Ob.u('fx', o.fx ?? 1);
  Ob.u('flipd', (o.fx ?? 1) < 0 ? -1 : 1);
  Ob.u('gls', o.glass ?? 0);
  Ob.u('fe', Math.max(0.0001, o.fe ?? 0));
  Ob.u('sub', ...(o.sub || [0, 0, 1, 1]));
  if (o.kind >= 4) {
    const C = o.kind == 4 ? CB : CT;
    bind(6, q.z);
    Ob.u('cr', ...q.f);
    Ob.u('tn', C.tx, C.ty);
    Ob.u('foc', C.foc);
    Ob.u('Lc', ...boardLight([px, py, w, h], q.f, C));
    if (o.kind == 5) {
      C.hom(q.f).forEach((v, i) => Ob.u('H' + i, ...v));
      Ob.u('spin', o.spin);
      Ob.u('lm', o.lm);
      bind(4, Lt[o.la]);
      bind(5, Lt[o.lb]);
    }
  }
  Ob.u('px', 1 / q.a / h, 1 / h);
  if (o.shadow) {
    G.blendFunc(G.ZERO, G.ONE_MINUS_SRC_ALPHA);
    const dx = px - lampP[0] * H,
      dy = py - lampP[1] * H,
      L = Math.hypot(dx, dy) || 1;
    Ob.i('kind', 1);
    Ob.u('grow', o.sub ? 1 : 1.28);
    Ob.u(
      'pos',
      (px + (dx / L) * h * 0.07 * warmV + h * 0.03 * coolV) * D,
      (py + (dy / L) * h * 0.07 * warmV + h * 0.05) * D,
    );
    Ob.u('blur', o.sub ? h * 0.02 : h * 0.055);
    Ob.u('op', o.shadow * shown_);
    G.drawArrays(G.TRIANGLE_STRIP, 0, 4);
  }
  G.blendFunc(G.ONE, G.ONE_MINUS_SRC_ALPHA);
  Ob.i('kind', o.kind || 0);
  Ob.u('grow', o.blur ? 1.1 : 1);
  Ob.u('pos', px * D, py * D);
  Ob.u('cur', cur[0] * D, cur[1] * D);
  Ob.u('ci', ci * (o.ci ?? 1));
  Ob.u('warm', o.warm ?? warmV);
  Ob.u('cool', o.cool ?? coolV);
  Ob.u('gain', o.gain || 1);
  Ob.u('blur', (o.blur || 0) * H);
  Ob.u('op', (o.op ?? 1) * shown_);
  Ob.u('time', calm ? 1 : tnow % 600);
  if (o.kind == 2) {
    Ob.u('pos0', px * D, py * D);
    Ob.u('size0', h * D);
    Ob.u('spin', spin);
    Ob.u('lm', o.lm);
    Ob.u('lampd', (lampP[0] * H - px || 1) * D, (lampP[1] * H - py) * D);
    bind(4, Lt[o.la]);
    bind(5, Lt[o.lb]);
  }
  G.drawArrays(G.TRIANGLE_STRIP, 0, 4);
  return [px, py, h];
}
// a small light floating just above the pieces, exactly under the pointer
const scene = (c, t, lens, ar, k, o) => {
  const n = (v) => {
      const l = Math.hypot(...v);
      return v.map((x) => x / l);
    },
    x = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    f = n(t.map((v, i) => v - c[i])),
    r = n(x(f, [0, 0, 1]));
  return {
    c,
    f,
    r,
    u: x(r, f),
    k,
    tx: 18 / lens,
    ty: (18 / lens) * ar,
    ...o,
    // maps a point in the picture to a point on the record, so the label can turn in perspective
    hom(q) {
      const [X, Y, Z] = this.rec,
        s = this,
        d = (i) => {
          const a = s.r[i] * s.tx,
            b = s.u[i] * s.ty;
          return [2 * q[2] * a, -2 * q[3] * b, s.f[i] + a * (2 * q[0] - 1) + b * (1 - 2 * q[1])];
        },
        x = d(0),
        y = d(1),
        z = d(2),
        h = Z - c[2];
      return [x.map((v, i) => (c[0] - X) * z[i] + h * v), y.map((v, i) => (c[1] - Y) * z[i] + h * v), z];
    },
  };
};
const CB = scene([-0.16, -0.6, 0.27], [0, -0.02, 0.016], 47, 1080 / 1920, 1, {
    foc: 0.036,
    lift: 0.084,
    far: 0.95,
  }),
  CT = scene([0.38, -4.3, 1.3], [0.38, 0, 1.17], 40, 0.5, 4, {
    foc: 0,
    front: -0.56,
    far: 4.1,
    rec: [1.008, -0.221, 0.7345],
  });
const boardLight = ([px, py, w, h], f, C) => {
  const gx = f[0] + ((cur[0] - px) / w + 0.5) * f[2],
    gy = f[1] + ((cur[1] - py) / h + 0.5) * f[3],
    nx = (gx * 2 - 1) * C.tx,
    ny = (1 - 2 * gy) * C.ty,
    dz = nx * C.r[2] + ny * C.u[2] + C.f[2];
  let t =
    C.front != null
      ? (C.front - C.c[1]) / (nx * C.r[1] + ny * C.u[1] + C.f[1])
      : dz < -0.05
        ? (C.lift - C.c[2]) / dz
        : C.far;
  t = cl(t, C.far * 0.3, C.far) / C.k;
  return [nx * t, ny * t, -t];
};
let inl = 0,
  lampP = [1.2, 0.6],
  lampS = 1,
  hovT = -9,
  recPx = null,
  armR = -0.55;
// the tonearm: turn it until the needle sits at the wanted distance from the centre
const ARM = { px: 0.432, py: -0.391, h: 1.302, nx: -0.038, ny: 0.32 },
  armAngle = (R) => {
    let a = -0.62,
      b = 0.85;
    for (let i = 0; i < 18; i++) {
      const m = (a + b) / 2,
        c = Math.cos(m),
        s = Math.sin(m),
        x = ARM.px + (ARM.nx * c - ARM.ny * s) * ARM.h,
        y = ARM.py + (ARM.nx * s + ARM.ny * c) * ARM.h;
      if (Math.hypot(x, y) > R) a = m;
      else b = m;
    }
    return (a + b) / 2;
  };
const EDGE = [0.4785, 0.4135, 0.3462, 0.2821, 0.2115];
let anim = null,
  wrote = 0,
  shown = -1;
const ICONS = ['email', 'github', 'linkedin'],
  links = $$('#contact a'),
  hov = [0, 0, 0],
  hoverT = [0, 0, 0];
links.forEach((a, i) => {
  const on = () => {
      hoverT[i] = 1;
    },
    off = () => (hoverT[i] = 0);
  a.onpointerenter = a.onfocus = on;
  a.onpointerleave = a.onblur = off;
});
// ---- scrolling as in version 8: the browser scrolls, one even pace all the way, and the picture follows softly
const STOPS = [0.42, 1.55, ...PROJECTS.map((q, i) => FIRST + i * PD), 6.86 - GAP, 9 - GAP, 9.84 - GAP, END],
  NAMES = ['Start', 'Welcome', ...PROJECTS, 'Career', 'Chess', 'Music', 'Contact'],
  PACE = 0.95;
let lampOn = false,
  away = false,
  vh = 0;
const toP = (v) => cl(STOPS[0] + v / (H * PACE), 0, END),
  yOf = (p) => (p - STOPS[0]) * H * PACE;
const layout = () => {
  const p = vh ? STOPS[0] + scrollY / (vh * PACE) : 0;
  vh = H;
  $('#scroll').style.height = yOf(END) + H + 'px';
  if (p > STOPS[0]) scrollTo(0, yOf(p));
  wake = performance.now();
};
// one scroll, swipe or key press travels one section, on one curve: speeds up once, slows down once
let glide = null,
  idx = 0,
  gp = 0,
  gv = 0,
  gt = 0,
  quiet = 0,
  lastW = 0,
  acc = 0,
  used = false,
  ld = 0,
  wake = 0;
const near = (p) => STOPS.reduce((b, v, i) => (Math.abs(v - p) < Math.abs(STOPS[b] - p) ? i : b), 0);
const go = (i) => {
  i = cl(i, 0, STOPS.length - 1);
  const a = sp,
    b = STOPS[i],
    f = Math.sign(b - a),
    n = near(a),
    rest = Math.abs(STOPS[n] - a) < 0.03;
  if (!glide && Math.abs(b - a) < 0.01) return;
  const first = rest && n == 0,
    fl = rest && ((n == CAREER && i == CAREER + 1) || (n == CAREER + 1 && i == CAREER));
  if (first) lampOn = away = true;
  reveal();
  idx = i;
  glide = {
    a,
    b,
    f,
    v: glide ? gv : 0,
    keys: fl ? FLIP(f > 0) : null,
    t0: performance.now(),
    d: calm ? 1 : fl ? 4900 : Math.min(3000, (first ? 1500 : 1250) + 750 * Math.abs(b - a)),
  };
  gt = 0;
};
// Side A holds, the record turns, Side B holds: [seconds, position], joined without a jolt
const FLIP = (fwd) => {
  const K_ = fwd
      ? [
          [0, 6.86],
          [1.0, 7.55],
          [1.8, 7.65],
          [2.5, 8.05],
          [3.55, 8.17],
          [4.9, 9],
        ]
      : [
          [0, 9],
          [1.15, 8.17],
          [2.2, 8.05],
          [2.9, 7.65],
          [3.7, 7.55],
          [4.9, 6.86],
        ],
    n = K_.length,
    h = [],
    m = [],
    D = [];
  for (let i = 0; i < n - 1; i++) {
    h[i] = K_[i + 1][0] - K_[i][0];
    m[i] = (K_[i + 1][1] - K_[i][1]) / h[i];
  }
  D[0] = m[0] * 0.25;
  D[n - 1] = 0;
  for (let i = 1; i < n - 1; i++) D[i] = 2 / (1 / m[i - 1] + 1 / m[i]);
  return (t) => {
    let i = 0;
    while (i < n - 2 && t > K_[i + 1][0]) i++;
    const u = cl((t - K_[i][0]) / h[i]),
      a = u * u * (3 - 2 * u);
    return (
      K_[i][1] * (1 - a) +
      K_[i + 1][1] * a +
      h[i] * (D[i] * u * (1 - u) ** 2 - D[i + 1] * u * u * (1 - u)) -
      GAP
    );
  };
};
const step = (d) => {
  const i = glide
    ? idx + d
    : d > 0
      ? STOPS.findIndex((v) => v > sp + 0.03)
      : STOPS.findLastIndex((v) => v < sp - 0.03);
  if (i >= 0 && i < STOPS.length) go(i);
};
const gliding = (ms) => {
  if (!glide) return;
  const g = glide,
    k = cl((ms - g.t0) / g.d),
    o = gp;
  gp =
    g.keys && !calm
      ? g.keys(k * 4.9)
      : g.a + (g.b - g.a) * k * k * (6 - 8 * k + 3 * k * k) + g.v * g.d * k * (1 - k) ** 4;
  gv = gt ? (gp - o) / Math.max(1, ms - gt) : g.v;
  gt = ms;
  wake = ms;
  scrollTo(0, yOf(gp));
  if (k >= 1) {
    glide = null;
    quiet = ms + 500;
  }
};
addEventListener(
  'wheel',
  (e) => {
    if (!live() || zoomed() || e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    const dy = e.deltaMode == 1 ? e.deltaY * 40 : e.deltaMode == 2 ? e.deltaY * H : e.deltaY;
    if (!dy) return;
    e.preventDefault();
    const now = performance.now(),
      d = Math.sign(dy),
      k = glide ? (now - glide.t0) / glide.d : 1;
    if (now - lastW > 110 || d != ld) {
      acc = 0;
      used = false;
    }
    lastW = now;
    ld = d;
    acc += Math.abs(dy);
    if (!used) {
      if (acc >= 12 && (k > 0.6 || (d != glide.f && k > 0.1))) {
        used = true;
        step(d);
      }
    } else if (!glide && now > quiet && Math.abs(dy) >= 60) step(d);
  },
  { passive: false },
);
addEventListener('keydown', (e) => {
  if (!live() || e.target.closest?.('video')) return;
  if (e.ctrlKey || e.metaKey || e.altKey || (e.key == ' ' && e.target.closest?.('button,a'))) return;
  const d = { ArrowDown: 1, PageDown: 1, ' ': e.shiftKey ? -1 : 1, ArrowUp: -1, PageUp: -1 }[e.key];
  if (e.key == 'Home' || e.key == 'End') {
    e.preventDefault();
    go(e.key == 'Home' ? 0 : 99);
  } else if (d) {
    e.preventDefault();
    if (!e.repeat && (!glide || d != glide.f || performance.now() - glide.t0 > glide.d * 0.6)) step(d);
  }
});
let t0_ = null;
addEventListener(
  'touchstart',
  (e) => {
    wake = performance.now();
    t0_ = e.touches.length == 1 ? [e.touches[0].clientX, e.touches[0].clientY, e.target] : null;
  },
  { passive: true },
);
addEventListener(
  'touchmove',
  (e) => {
    if (!live() || e.touches.length > 1 || zoomed()) return;
    if (e.cancelable) e.preventDefault();
    if (!t0_) return;
    const x = e.touches[0].clientX - t0_[0],
      y = e.touches[0].clientY - t0_[1];
    if (Math.max(Math.abs(x), Math.abs(y)) < 26) return;
    if (Math.abs(x) > Math.abs(y)) {
      const i = shots.findIndex((m) => m.contains(t0_[2]));
      if (i >= 0) turn(i, x < 0 ? 1 : -1);
    } else if (!glide || -Math.sign(y) != glide.f || performance.now() - glide.t0 > glide.d * 0.6)
      step(-Math.sign(y));
    t0_ = null;
  },
  { passive: false },
);
$('#ticks').innerHTML = NAMES.map(
  (n, i) => `<button tabindex="-1" aria-label="${n}" title="${n}"><i></i></button>`,
).join('');
$$('#ticks button').forEach((b, i) => (b.onclick = () => go(i)));
// tabbing to something in another section takes you there
addEventListener('focusin', (e) => {
  wake = performance.now();
  const L = e.target.closest?.('.L');
  if (!live() || !L || !e.target.matches(':focus-visible')) return;
  const i = SECTIONS.indexOf(L);
  if (i >= 0 && i != (glide ? idx : near(sp))) go(i);
});

// ---- the light you carry: colour, wall [strength, spread, core, beam], objects [strength, height, spread], how fast it follows
const HINT = 0.05,
  LI = [0, [1, 0.5, 0.19], [1, 0.03, 1, 0], [1, 0.16, 0.012], 11];
const warmAt = (p) => {
  let w = p < 7 ? (p > 1 || lampOn ? 1 : 0) : 1 - seg(p, 7.72, 7.98);
  if (p > 9) w = seg(p, 10.22, 10.76) * (endOff ? 0 : 1);
  return w;
};
function frame(ms) {
  gliding(ms);
  if (
    touch &&
    !glide &&
    ms - wake > 2500 &&
    [0, 1, CAREER + 1, CAREER + 3].some((i) => Math.abs(STOPS[i] - sp) < 0.004) &&
    Math.abs(scrollY - yOf(sp)) < 2
  ) {
    last = ms / 1000;
    requestAnimationFrame(frame);
    return;
  }
  const t = ms / 1000,
    dt = Math.min(0.05, t - last || 0.016);
  last = t;
  tnow = t;
  const e = (k) => (calm ? 1 : 1 - Math.exp(-dt * k)),
    old = sp;
  sp = glide ? gp : last && sp ? sp + (toP(scrollY) - sp) * e(6.5) : toP(scrollY);
  const a = glide ? away : scrollY > 4;
  if (a != away) {
    away = a;
    lampOn = a;
    if (a) reveal();
  }
  const p = at4(sp);
  warmV += (warmAt(p) - warmV) * e(p < 1.2 || p > 9.8 ? 4.5 : 14);
  coolV = mix(0.95, 0.1, warmV);
  const br = calm ? 1 : 1 + 0.012 * Math.sin(t * 2.3) + 0.008 * Math.sin(t * 5.1);
  const lb_ = lampBox && !roomBox && (p < 1.2 || p > 10.7) ? lampBox : null,
    inside =
      lb_ &&
      mouse[0] >= 0 &&
      ((((mouse[0] - lb_[0]) / lb_[2]) * 2 - 1) ** 2 +
        ((mouse[1] - lb_[1] - lb_[3] * 0.22) / (lb_[3] * 0.25)) ** 2 <
        1 ||
        (Math.abs(mouse[0] - lb_[0] - lb_[2] / 2) < lb_[2] * 0.19 &&
          mouse[1] > lb_[1] + lb_[3] * 0.2 &&
          mouse[1] < lb_[1] + lb_[3]));
  inl += ((inside ? 1 : 0) - inl) * e(inside ? 5 : 7);
  const mt = inside
    ? [lb_[0] + lb_[2] / 2, lb_[1] + lb_[3] * 0.3]
    : mouse[0] < 0
      ? [W * 0.3, H * 0.62]
      : mouse;
  cur = cur ? [cur[0] + (mt[0] - cur[0]) * e(LI[4]), cur[1] + (mt[1] - cur[1]) * e(LI[4])] : mt;
  ci += ((mouse[0] < 0 ? 0 : mix(1, 0.16, warmV)) - ci) * e(4);
  mv[0] += ((mouse[0] < 0 ? 0 : mouse[0] / W - 0.5) - mv[0]) * e(4);
  mv[1] += ((mouse[0] < 0 ? 0 : mouse[1] / H - 0.5) - mv[1]) * e(4);
  const turning = (p > 1.8 && p < 6.6) || p > 9.2;
  if (!calm) spin += dt * (turning || p > 7 ? 1.5 : 0) + cl((sp - old) * 2.6, -dt * 5, dt * 5);
  else spin = p * 2.6;
  const la = at('lamp', p),
    lx = W / 2 + (la[0] * W) / 2,
    ly = H / 2 + (la[1] * H) / 2 - la[2] * H * 0.12;
  lampP = [cl(lx / H, -0.2, W / H + 0.12), cl(ly / H, -0.18, 1.3)];
  lampS = p > 9 ? mix(1, 0.42, seg(p, 10.0, 10.6)) : 1;
  const fl =
    LI[5] && !calm
      ? 1 + 0.1 * Math.sin(t * 9.7) * Math.sin(t * 3.1) + 0.07 * Math.sin(t * 17.3 + 2 * Math.sin(t * 5))
      : 1;
  for (const q of [Wa, Ob]) {
    q.u('lc', ...LI[1].map((v) => v * fl));
    q.u('lk', ...LI[2]);
    q.u('lo', ...LI[3], 0);
  }
  Wa.u('res', W * DPR, H * DPR);
  Wa.u('warm', warmV * br);
  Wa.u('cool', coolV);
  Wa.u('time', calm ? 1 : t % 600);
  Wa.u('p', p);
  Wa.u('ci', ci * 0.9 * (1 - inl));
  Wa.u('ls', lampS);
  Wa.u('lamp', ...lampP);
  Wa.u('cur', cur[0] / H, cur[1] / H);
  Wa.g.drawArrays(Wa.g.TRIANGLES, 0, 3);
  G.clearColor(0, 0, 0, 0);
  G.clear(G.COLOR_BUFFER_BIT);
  const w0 = warmV;
  recPx = null;
  if ((p > 1.7 && p < 6.6) || (p > 7 && p < 8.7)) {
    const v = at('vinyl', p),
      flip = p > 7,
      cs = flip ? Math.cos(Math.PI * seg(p, 7.62, 8.06)) : 1,
      b = p > 7.84,
      fx = Math.abs(cs) < 0.02 ? 0.02 : cs,
      small = nar_() ? 0.62 : 1;
    const tr = Math.max(0, (sp - FIRST) / PD),
      i = cl(Math.floor(tr), 0, N - 1),
      fr = tr - i,
      mv_ = i < N - 1 ? seg(fr, 0.08, 0.92) : 0,
      play = flip ? 0 : seg(p, 2.25, 2.85) * (1 - seg(p, 5.82, 6.25)),
      lift = Math.max(Math.sin(Math.PI * mv_), 1 - play > 0.02 && play > 0.02 ? Math.sin(Math.PI * play) : 0);
    const R_ = (n) => mix(EDGE[n] - 0.009, EDGE[n + 1] + 0.016, 0.28),
      Rn = mix(R_(i), R_(Math.min(N - 1, i + 1)), mv_);
    const c = draw('vinyl', [v[0], v[1], v[2], 0], {
      kind: 2,
      la: b ? 'b' : 'a',
      lb: b ? 'b' : 'a',
      lm: 0,
      fx,
      shadow: 0.55,
      depth: 0.5,
    });
    if (!flip && c) {
      recPx = c;
      const Z = c[2],
        a = mix(-0.55, armAngle(Rn), play);
      draw(
        'arm',
        [
          (c[0] + ARM.px * Z - W / 2 + mv[0] * W * 0 + (calm ? 0 : ((mv[0] * W) / W) * 17)) / (W / 2),
          (c[1] + ARM.py * Z - H / 2 + (calm ? 0 : mv[1] * 12) - lift * Z * 0.012) / (H / 2),
          ((ARM.h * Z) / H / small) * (1 + lift * 0.022),
          a,
        ],
        { piv: [0.5, 0.4], gain: 2.4, shadow: 0.42 * (1 - lift * 0.35), depth: 0.5 },
      );
    }
  }
  roomBox = null;
  if (p > 9.15 && p < 10.43) music(p, t, dt);
  else {
    pick = -1;
    roomW = 0;
    came = 0;
  }
  if (p > 5.85 && p < 7.35 && W / H > 1.05)
    draw('keys', at('keys', p), { shadow: 0.5, depth: 1.5, gain: 1.5 });
  if (p > 5.9 && p < 7.4) {
    const a = at('cup', p);
    if (!nar_() && W / H < 1.35) ((a[0] += 0.1), (a[1] += 0.24));
    const r = draw('cup', a, { shadow: 0.5, depth: 1, gain: 1.5 });
    if (r) draw('steam', [a[0] - 0.06, a[1] - a[2] * 0.98, a[2] * 0.95], { kind: 3, depth: 1, op: 0.8 });
  }
  if (p > 8.1 && p < 9.7) {
    draw('board', at('board', p), { kind: 4, depth: 0.4, gain: 1 });
    draw('queen', at('queen', p), { shadow: 0.3, depth: 1, cool: 1.2 });
    const kn = at('knight', p);
    if (nar_()) ((kn[0] += 0.02), (kn[1] += 0.2));
    draw('knight', kn, { shadow: 0.35, depth: 1.6, cool: 2.6 });
    draw('king', at('king', p), { blur: 0.012, depth: 3, cool: 0.95 });
  }
  if (p < 2.6 || p > 9.95) {
    const a = at('lamp', p);
    if (W / H < 1.35 && !nar_() && p < 2) ((a[0] += 0.2), (a[1] += 0.06));
    if (nar_() && p > 9) ((a[0] = 0.56), (a[2] *= 0.86), (a[1] = Math.min(a[1] + 0.18, 0.69 - 0.62 * a[2])));
    if (W / H < 1 && !nar_() && p > 9) ((a[1] += a[2] * 0.25), (a[2] *= 0.75), (a[0] -= 0.04));
    const LK = 'lamp';
    const r = draw(LK, a, {
      warm: warmV * br + HINT * inl * (1 - warmV) * br,
      cool: coolV * 1.5,
      depth: 0.9,
      shadow: p < 2 ? 0.45 : 0,
      gain: 1.15,
      glass: touch ? 0 : 1,
      ci: 1 - inl,
    });
    if (r) {
      const q = r[2] * S[LK].a;
      lampBox = [r[0] - q / 2, r[1] - r[2] / 2, q, r[2]];
    }
  } else lampBox = null;
  if (p > 0.8 && p < 2.4 && !nar_()) draw('plant', at('plant', p), { blur: 0.013, depth: 3.2, gain: 0.8 });
  if (p > 10.4) {
    const nar = nar_(),
      X0 = nar ? [-0.74, -0.35, 0.04] : [-0.3, -0.02, 0.26],
      cs = nar ? 0.136 : Math.min(0.21, (W / H) * 0.13);
    links.forEach((a, i) => {
      const q = seg(p, 10.46 + i * 0.05, 10.88 + i * 0.05);
      hov[i] += (hoverT[i] - hov[i]) * e(12);
      const SN = ICONS[i];
      const fh = (TEXTURES[SN].f[3] / 0.62) * cs,
        h = cs * H * (nar ? 0.62 : 1),
        y = 0.686 - fh * (nar ? 0.62 : 1) + (1 - q) * 0.95 - hov[i] * 0.05;
      draw(SN, [X0[i], y, fh, (1 - q) * (i - 1 || 0.6) * 0.5 + hov[i] * (i % 2 ? 0.07 : -0.07)], {
        shadow: 0.45 * q,
        depth: 0.35,
        gain: 2.1 + hov[i] * 1.3,
        warm: warmV * br * (0.55 + 0.45 * q),
        cool: coolV * (1.25 + hov[i] * 0.9),
      });
      a.style.cssText = `left:${W / 2 + (X0[i] * W) / 2 - h * 0.6}px;width:${h * 1.2}px;top:${H * 0.843 - h}px;height:${h}px;opacity:${seg(p, 10.7, 10.88)}`;
    });
  }
  if (roomBox) lampBox = roomBox;
  const lb = $('#lampbtn');
  if (lampBox && (p < 1.2 || p > 9.9 || roomBox)) {
    lb.style.cssText = `display:block;left:${lampBox[0]}px;top:${lampBox[1]}px;width:${lampBox[2]}px;height:${lampBox[3] * 0.62}px`;
  } else lb.style.display = 'none';
  texts(p, sp);
  const now_ = glide ? idx : near(sp);
  if (now_ != shown) {
    shown = now_;
    mark(now_);
    $$('#ticks button').forEach((b, i) =>
      i == now_ ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'),
    );
  }
  const pi = (sp - P0) / PD;
  plays(sp > P0 - 0.05 && sp < P0 + N * PD - 0.1 ? cl(Math.floor(pi + 0.1), 0, N - 1) : -1);
  requestAnimationFrame(frame);
}
// ---- the listening corner: one picture of the room, with the sleeves on the ledges as separate pieces
const ALB = $$('#al li').map((e) => [$('b', e).textContent, $('span', e).textContent]);
let roomOn = true,
  roomW = 0,
  roomBox = null,
  pick = -1,
  said = -1,
  mspin = 0,
  came = 0;
const up = [0, 0, 0, 0, 0],
  hit = [];
function music(p, t, dt) {
  const a = W / H,
    nar = tall(),
    sq = !nar && a < 1.4,
    e = (k) => (calm ? 1 : 1 - Math.exp(-dt * k)),
    inn = (1 - seg(p, 9.16, 9.83)) * 1.1 - seg(p, 9.85, 10.42) * 1.12,
    h = (nar ? W * 1.27 : sq ? H * 0.8 : Math.max(H, W / 1.98)) * 1.026 * (1 + 0.05 * Math.abs(inn)),
    cx = nar
      ? 0.675
      : sq
        ? mix(0.585, 0.655, cl((a - 0.8) / 0.4))
        : a < 1.5
          ? mix(0.655, 0.47, cl((a - 0.8) / 0.9))
          : Math.max(0.47, Math.min(0.5, W / h / 4));
  const P_ = nar ? 'phone-' : '',
    X = (u) => W / 2 + (u - cx) * h * 2,
    Y_ = (v) => H - h * (0.987 - v) + Math.max(0, h * 0.974 - H) * 0.9 + inn * H;
  const put = (n, dx, dy, sc, rot, o) => {
    n = P_ + n;
    if (!S[n]) return;
    const f = S[n].f,
      c = (((f[3] * h) / H) * sc) / (nar_() ? 0.62 : 1);
    return draw(
      n,
      [(X(f[0] + f[2] / 2 + dx) - W / 2) / (W / 2), (Y_(f[1] + f[3] / 2 + dy) - H / 2) / (H / 2), c, rot],
      { depth: 0.5, ...o },
    );
  };
  roomW += ((roomOn && p > 9.5 ? 1 : 0) - roomW) * e(3.2);
  const fl = calm ? 1 : 1 + 0.01 * Math.sin(t * 2.1),
    warm = (0.07 + roomW * (P_ ? 1.75 : 0.95)) * fl,
    cool = coolV * mix(1.25, P_ ? 0.5 : 0.8, roomW);
  mspin += calm ? 0 : dt * roomW * 3.4;
  came = p > 9.66 && p < 10.05 ? came + dt : 0;
  put('room', 0, 0, 1, 0, {
    kind: 5,
    la: 's1',
    lb: 's1',
    lm: 0,
    spin: mspin,
    warm,
    cool,
    fe: nar || sq ? 0.22 : cl(Math.abs(inn) * 3) * 0.2,
  });
  roomBox =
    Math.abs(inn) < 0.3
      ? P_
        ? [X(0.508), Y_(0.55), X(0.622) - X(0.508), (Y_(0.8) - Y_(0.55)) / 0.62]
        : [X(0.355), Y_(0.55), X(0.45) - X(0.355), (Y_(0.79) - Y_(0.55)) / 0.62]
      : null;
  for (let i = 0; i < 5; i++) {
    const w = came && !calm ? Math.max(0, Math.sin(cl((came - 0.25 - i * 0.09) / 0.5) * Math.PI)) * 0.35 : 0;
    up[i] += ((pick == i ? 1 : 0) - up[i]) * e(11);
    const u = Math.max(up[i], w),
      q = put('sleeve' + (i + 1), 0, -0.02 * u, 1 + 0.085 * u, -0.022 * u * (i % 2 ? -1 : 1), {
        depth: 0.5 + 0.35 * u,
        warm: warm * (1.15 + 0.75 * up[i]),
        cool: cool * (1 + 0.25 * up[i]),
        shadow: 0.5 * u,
      });
    if (q) {
      const b = (q[2] * S[P_ + 'sleeve' + (i + 1)].a) / 2;
      hit[i] = [q[0] - b, q[1] - q[2] / 2, b * 2, q[2]];
    }
  }
  if (said != pick) {
    if (pick >= 0) {
      $('#al .now b').textContent = ALB[pick][0];
      $('#al p').textContent = ALB[pick][1];
    }
    $('#al').classList.toggle('on', pick >= 0);
    said = pick;
  }
  $('#music').style.transform = `translateY(${inn * H * 0.9}px)`;
  const c = $('#al');
  c.style.left = X(nar ? 0.655 : 0.489) + 'px';
  c.style.top = Y_(nar ? 0.56 : 0.572) - inn * H * 0.9 + 'px';
}
// ---- pointer on the record and the sleeve
const track = (e) => {
  if (!recPx || at4(sp) < P0 - 0.1 || e.target.closest?.('a,button,.fr')) return -9;
  const R = Math.hypot(e.clientX - recPx[0], e.clientY - recPx[1]) / recPx[2];
  for (let i = 0; i < N; i++) if (R <= EDGE[i] && R > EDGE[i + 1]) return i;
  return -9;
};
const onSleeve = (e) =>
  at4(sp) > 9.55 && at4(sp) < 10.1 && !e.target.closest?.('a')
    ? hit.findIndex(
        (b) =>
          b && e.clientX > b[0] && e.clientX < b[0] + b[2] && e.clientY > b[1] && e.clientY < b[1] + b[3],
      )
    : -1;
addEventListener('pointermove', (e) => {
  hovT = track(e);
  document.documentElement.style.cursor = hovT >= 0 ? 'pointer' : '';
  pick = onSleeve(e);
});
addEventListener('click', (e) => {
  const i = track(e);
  if (i >= 0) go(2 + i);
  else pick = onSleeve(e);
});
shots.forEach((m, i) => {
  const n = $$(':scope > :not(noscript)', m).length;
  if (n < 2) m.style.cursor = 'default';
  else m.onclick = (e) => e.target.closest('video')?.controls || turn(i, 1);
  $$('.car button', m.parentNode).forEach((b, k) => (b.onclick = () => turn(i, k ? 1 : -1)));
});
$('#lampbtn').onclick = () => {
  wake = performance.now();
  if (sp < 1.2) lampOn = !lampOn;
  else if (roomBox) roomOn = !roomOn;
  else if (at4(sp) > 9.9) endOff = !endOff;
};
const mark = (i) => {
  const k = i < 2 ? -1 : i < CAREER ? 0 : [1, 2, 2, 3][i - CAREER],
    b = $$('nav.top a'),
    m = $('nav.top i');
  b.forEach((x, j) => (j == k ? x.setAttribute('aria-current', 'true') : x.removeAttribute('aria-current')));
  if (k >= 0) {
    if (!m.classList.contains('on')) {
      m.style.transition = 'opacity .5s';
    } else m.style.transition = '';
    m.style.left = b[k].offsetLeft + 'px';
    m.style.width = b[k].offsetWidth + 'px';
  }
  m.classList.toggle('on', k >= 0);
};
addEventListener('resize', () => mark(shown));
document.fonts?.ready.then(() => mark(shown));
const LINKS = {
  '#projects': 2,
  '#career': CAREER,
  '#side-b': CAREER + 1,
  '#music': CAREER + 2,
  '#contact': CAREER + 3,
};
$$('nav.top a').forEach(
  (b) =>
    (b.onclick = (e) => {
      if (!live()) return;
      e.preventDefault();
      const i = LINKS[b.hash];
      go(i);
      SECTIONS[i].focus({ preventScroll: true }); // Tab continues from here
    }),
);
// the element of every stop, in order
const SECTIONS = [
  $('#hero'),
  $('#say'),
  ...$$('.pr'),
  ...['career', 'side-b', 'music', 'contact'].map((k) => $('#' + k)),
];
SECTIONS.forEach((x) => (x.tabIndex = -1));
addEventListener('hashchange', () => live() && location.hash in LINKS && go(LINKS[location.hash]));
history.scrollRestoration = 'manual';
layout();
// throws when the browser blocks site data
const stored = (v) => {
  try {
    const old = sessionStorage.getItem('section');
    sessionStorage.setItem('section', v);
    return old;
  } catch {}
};
const back =
  ['reload', 'back_forward'].includes(performance.getEntriesByType('navigation')[0]?.type) && stored('');
addEventListener('pagehide', () => live() && stored(near(sp)));
scrollTo(0, yOf(STOPS[back || LINKS[location.hash] || 0] ?? STOPS[0]));
// phones may take the graphics memory back while the page is hidden: start over in the same section
for (const { c } of [Wa, Ob]) {
  c.addEventListener('webglcontextlost', (e) => e.preventDefault());
  c.addEventListener('webglcontextrestored', () => {
    stored(near(sp));
    location.reload();
  });
}
// zoomed in with two fingers: let the browser pan
const zoomed = () => visualViewport?.scale > 1.01;
visualViewport?.addEventListener(
  'resize',
  () => (document.documentElement.style.touchAction = zoomed() ? 'auto' : ''),
);
addEventListener('pointermove', (e) => {
  if (e.pointerType != 'touch') mouse = [e.clientX, e.clientY];
});
addEventListener('pointerdown', () => (wake = performance.now()));

// ---- record labels, drawn here so they follow the content
const canvas = (size, paint) => {
  const c = Object.assign(document.createElement('canvas'), { width: size, height: size }),
    x = c.getContext('2d');
  paint(x);
  return c;
};
const sideA = () =>
  canvas(768, (x) => {
    x.fillStyle = '#cf5f2c';
    x.fillRect(0, 0, 768, 768);
    x.strokeStyle = x.fillStyle = '#fbe9cd';
    for (const [r, w] of [
      [368, 2.5],
      [357, 1.2],
      [118, 1.5],
    ]) {
      x.lineWidth = w;
      x.beginPath();
      x.arc(384, 384, r, 0, 7);
      x.stroke();
    }
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    const put = (t, px, cx, cy) => {
      x.font = `700 ${px}px Instrument,sans-serif`;
      x.fillText(t, cx, cy);
    };
    put('Side A', 85, 384, 168);
    put('33', 55, 165, 386);
    put(String(new Date().getFullYear()), 40, 602, 386);
    PROJECTS.forEach((n, i) => put(`${i + 1}  ${n}`, 30, 384, 534 + i * 37));
  });
const roomLabel = () =>
  canvas(256, (x) => {
    x.fillStyle = '#d9652b';
    x.fillRect(0, 0, 256, 256);
    x.fillStyle = '#f4e3c1';
    x.beginPath();
    x.arc(128, 128, 128, Math.PI, 0);
    x.fill();
  });

// ---- loading: the lamp first, then everything in the order you meet it
const base = document.body.dataset.textures,
  get = async (f, tries = 3) => {
    try {
      const r = await fetch(base + f + '?v=' + document.body.dataset.version);
      if (!r.ok) throw Error(`${f}: ${r.status}`);
      return r;
    } catch (e) {
      if (tries < 2) throw e;
      await new Promise((ok) => setTimeout(ok, 1500));
      return get(f, tries - 1);
    }
  };
const jobs = {},
  load = (k) =>
    (jobs[k] ??= (async () => {
      const m = TEXTURES[k],
        b = await (await get(k + '.bin')).arrayBuffer();
      let at = 0;
      const [w, c, x, d, z] = await Promise.all(
        m.sizes.map((n) => tex(new Blob([b.slice(at, (at += n))], { type: 'image/webp' }))),
      );
      S[k] = { a: m.a, f: m.f, w, c, x, d, z, t: performance.now() / 1000 };
      if (k == 'cup') S.steam = { ...S.cup, a: 0.5 };
      wake = performance.now();
    })().catch((e) => {
      delete jobs[k];
      console.warn(e);
    }));
const roomParts = () => {
  const n = tall() ? 'phone-' : '';
  return [n + 'room', ...[1, 2, 3, 4, 5].map((i) => n + 'sleeve' + i)];
};
addEventListener('resize', () => {
  if (jobs[roomParts()[0]] || jobs.board) roomParts().forEach(load);
});
const labels = async () => {
  await document.fonts.load('700 40px Instrument').catch(() => {});
  // a label that fails leaves its record blank, never the rest of the page
  await Promise.all(
    Object.entries({
      a: async () => sideA(),
      s1: async () => roomLabel(),
      b: async () => (await get('label-b.webp')).blob(),
    }).map(async ([k, make]) => {
      try {
        Lt[k] = await tex(await make());
      } catch (e) {
        console.warn(e);
      }
    }),
  );
};
window.started = true;
requestAnimationFrame(frame);
await load('lamp');
reveal();
await Promise.all([labels(), load('arm'), load('plant')]);
await load('vinyl');
for (const group of [
  ['keys', 'cup'],
  ['board', 'king', 'knight', 'queen'],
  null, // the room: portrait or landscape, decided when its turn comes
  ['email', 'github', 'linkedin'],
])
  await Promise.all((group ?? roomParts()).map(load));
