// Build for the transaction-journey diorama: one long workbench with six stations that a
// bitcoin transaction (the orange token) travels through while the page scrolls.
//
//   01 FIRMA           the private key turns in the wallet, a pen signs the payment slip, the wallet checks
//                      the signature and the packer turns the signed slip into the token
//   02 MEMPOOL         a glass-fronted pool: ours rides a lift to the springboard, dives in and
//                      comes back up to the depth its fee rate buys (higher sat/vB floats higher)
//   03 SELECCIÓN       the miner's gantry crane lifts the nine highest fee rates out of the pool, dearest
//                      first, into the block crate; the crate rolls to the rig, the rest keep floating
//   04 PROOF OF WORK   a slot machine: each pull of the lever changes the nonce and the reels stop on a new
//                      hash; when it starts with enough zeros the ram lowers the lid and seals the crate
//   05 BLOQUE          the sealed crate rolls up to block 839,999; its "previous block" tag matches that
//                      block's hash, a chain drops between them and the news ripples out to the nodes
//   06 CONFIRMACIONES  a winch lowers blocks 840,001…840,005 onto ours, each chained to the one below; a
//                      board counts the confirmations and its padlock shuts at six
//
//   node src/figures/journey/build.mjs                  writes out/diorama.html + out/scene.json
//   node src/figures/journey/build.mjs --preview f.html also writes a standalone page (whole bench, tokens
//                                                       in the bin, no live code) for line checks
//
// Every number comes from model.mjs. The page script (src/scripts/txJourneySim.ts) moves the
// prebuilt parts by writing transforms on refs; nothing here is rebuilt per frame.
// Drawing kit: ../kit (copied from the MIT-licensed "anatomy" skill, see ../kit/LICENSE).
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import * as k from "../kit/iso-kit.mjs";
import * as G from "../kit/lathe.mjs";
import * as M from "./model.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, "out");
const previewAt = process.argv.indexOf("--preview");

const P = { origin: [0, 0], scale: 1, azimuth: 58, elevation: 30 };
const at = (point) => k.iso(point, P);
const S = (paths, style) => k.solidSvg(paths, style);
const L = (d, style) => k.lineSvg(d, style);
const D = (points, style) => k.dotsSvg(points, style);
const depth = (x, y, z = 0) => k.depthOf([x, y, z], P);
const byDepth = (points) => [...points].sort((a, b) => depth(a[0], a[1]) - depth(b[0], b[1]));
const r1 = (v) => Math.round(v * 100) / 100;
const r4 = (v) => Math.round(v * 10000) / 10000;
const pt = (p) => p.map(r1);
const faceY = (y) => `<g transform="${k.sideMatrix([0, y], 0, P, "left")}">`; // local (x, -z) on the plane y
const faceX = (x) => `<g transform="${k.sideMatrix([x, 0], 0, P, "right")}">`; // local (-y, -z) on the plane x
const onFaceY = (y, points, closed = false) => k.pathOf(points.map(([x, z]) => at([x, y, z])), closed);
const onFaceX = (x, points, closed = false) => k.pathOf(points.map(([y, z]) => at([x, y, z])), closed);
const discAlong = (o, axis, s0, s1, r) => G.disc(s0, s1, r, G.frameAlong(o, axis), P);

// ---------------------------------------------------------------- world plan (z up)
const BENCH = { x: -62, y: -50, w: 1192, d: 112, r: 10 };
const BENCH_H = 10;
const FOOT_H = 6;

// tokens: every transaction is a 12 × 10 tile
const TILE = { w: 12, d: 10, h: 3.2 };
const PITCH = 13;

// 01 press
const WALLET = { x: -52, y: -39, w: 104, d: 9, r: 2, top: 72 };
const WALLET_FACE = WALLET.y + WALLET.d;
const KEY_WIN = { x0: -47, x1: -2, z0: 36, z1: 61 };
const SIG_WIN = { x0: 2, x1: 47, z0: 36, z1: 61 };
const KEYHOLE = [38, WALLET_FACE, 26];
const BED = { x: -50, y: -20, w: 78, d: 38, r: 1.5 };
const BED_TOP = 6;
const SLIP = { x: -49, y: -16, w: 52, d: 30, r: 0.6 };
const SLIP_TOP = BED_TOP + 0.4;
const PACKER = { x: 28, y: -20, w: 34, d: 38, r: 2, h: 16 };
const OUTLET = { x0: 37.5, x1: 54.5, z0: 0.4, z1: 6 };
const OUT_X = 46;
const SLIP_RUN = PACKER.x - SLIP.x + 2; // until the whole slip is inside
const PEN_HOME = [20, 0]; // where the pen is drawn and parked
const PEN_LIFT = 4;
const OUT_TILE = [OUT_X, 1, 1.2]; // the token, still inside the packer
// the pen's route: a looping scrawl along the signature line, as [x, y] on the slip
const SCRAWL = (() => {
  const knots = [[30, 24.6], [32, 19.6], [33.4, 18.4], [33.6, 21], [32, 25], [31.2, 23.4], [34, 21.6], [35.6, 22], [34.8, 24.4], [36.4, 24], [37.6, 21.8], [37.4, 24.2], [39, 22], [39.8, 24.2], [41, 21.4], [42, 18.8], [41.6, 23.6], [43, 24.2], [44.2, 22], [43.6, 24.2], [45.2, 23.8], [47.6, 21.4], [48.4, 22.4], [44, 25.6], [36, 26.2], [33, 25.6]];
  const out = [];
  for (let i = 0; i < knots.length - 1; i++) {
    const [a, b, c, d] = [knots[Math.max(0, i - 1)], knots[i], knots[i + 1], knots[Math.min(knots.length - 1, i + 2)]];
    for (let j = 0; j < 7; j++) {
      const u = j / 7;
      out.push([0, 1].map((n) => 0.5 * (2 * b[n] + (c[n] - a[n]) * u + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * u * u + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * u ** 3)));
    }
  }
  return [...out, knots[knots.length - 1]].map(([u, v]) => [r1(SLIP.x + u), r1(SLIP.y + v)]);
})();

// track from the packer to the pool lift
const TRACK = { x: -36, y: 24, w: 133, d: 16, r: 2 };
const TRACK_Z = 1.2;
const TRACK_Y = 32;

// 02 mempool: a raised pool with glass front and right walls
const POOL = { x: 125, y: -16, w: 80, d: 60, r: 0.5 };
const POOL_FLOOR = 3;
const POOL_TOP = 43.6; // top of the coping
const COPING = 1.4; // thin, so the front rim never hides a token behind the glass
const RIM = 2.8; // coping width
const WATER = 34; // surface height
const WALL = 1.6;
const LEVEL_LOW = 3.6; // tile bottom at 1 sat/vB, resting on the floor
const LEVEL_SPAN = 30.2; // from there up to 48 sat/vB, which breaks the surface
const levelOf = (rate) => LEVEL_LOW + LEVEL_SPAN * M.buoyancyOf(rate);
const LIFT_X = 104;
const BOARD = { x: 112.6, y: 27.5, w: 29, d: 9, r: 0.8 };
const BOARD_TOP = 48;
const FULCRUM_X = POOL.x + 1;

// crates (blocks)
const CRATE = { w: 122, d: 14, h: 17, floor: 1.4, wall: 1.6, lip: 3.4, rail: 3, lid: 1.6 };
const CRATE_Z = 4; // base height when it rolls on the chain rail
const STACK_PITCH = CRATE.h + CRATE.lid + 2.5;
const LOAD_X = 216; // where the crane fills the crate, beside the pool
const RIG_X = 420;
const DEST_X = 700;
const CRATE_RUN = DEST_X - RIG_X;
const crateSlotX = (x0, q) => x0 + CRATE.w - CRATE.wall - (q + 0.5) * PITCH;
const CHAIN_GAP = 22; // room for the chain between two blocks
const PREV_X = [DEST_X + 2 * (CRATE.w + CHAIN_GAP), DEST_X + CRATE.w + CHAIN_GAP]; // 839,998 then 839,999
const WHEEL_R = 1.25;
const WHEEL_Y = 5.2;

// 03 crane: a beam behind the pool and the crate, a jib that runs along it, a trolley on the jib
const BEAM = { x: 112, y: -34, w: 246, d: 6, r: 0.8 };
const BEAM_Z = [64, 70];
const JIB_Z = 72;
const JIB_HOME = [338, -18]; // where the trolley is drawn, and where it waits during step 2
const SIGN = { x: 230, y: -33.4, w: 92, d: 3.4, r: 0.8, z0: 25, z1: 60 };

// 04 rig
const PANEL = { x: 384, y: -36, w: 164, d: 10, r: 2 };
const PANEL_TOP = 106;
const PANEL_FRONT = PANEL.y + PANEL.d;
const NONCE_DIGITS = 10;
const ODO_WIN = { x0: 424, x1: 534, z0: 83, z1: 93.5 };
const REELS = 6;
const REEL_WIN = { x0: 396, x1: 534, z0: 54, z1: 78 };
const REEL_LINE = 15; // height of one symbol on a reel
const LCD_WIN = { x0: 392, x1: 449, z0: 35, z1: 42 };
const ZERO_WIN = { x0: 494, x1: 540, z0: 28, z1: 44 };
const LEVER = { x: PANEL.x + PANEL.w, y: PANEL.y + PANEL.d / 2, z: 56, out: 5, arm: 27 };
// the lid press is mounted low, under the reels
const ARM = { x: 472, y: PANEL_FRONT, w: 18, d: 33, r: 2 };
const ARM_Z = [46, 52];
const RAM = [RIG_X + CRATE.w / 2, 0];
const GLAND_BOTTOM = 43;
const LID_LIFT = 13;
const LID_REST = CRATE_Z + CRATE.h + LID_LIFT; // bottom of the hanging lid
const CROSS_TOP = LID_REST + CRATE.lid + 2.4;

// 05 nodes: [x, y, stand height]; the ones behind the rail stand on posts to clear the blocks
const NODES = [[676, 45, 0], [716, 45, 0], [756, 45, 0], [798, 45, 0], [842, 45, 0], [886, 45, 0], [930, 45, 0], [738, -36, 25], [802, -36, 25], [866, -36, 25], [930, -36, 25]];
const NODE = { w: 22, d: 5, h: 14 };
const NEWS_FROM = [DEST_X + CRATE.w / 2, 0];
const nodeDistance = ([x, y]) => Math.hypot(x - NEWS_FROM[0], y - NEWS_FROM[1]);

// 06 stack
const RULER = { x: 685, y: -18, w: 7, d: 5, r: 0.5 };
// the confirmations board stands to the left of the stack
const BOARD6 = { x: 574, y: -31, w: 98, d: 3.4, r: 0.8, z0: 44, z1: 112 };
const WINCH_TOP = 235; // blocks come down from here, above the top of the view
const RULER_TOP = CRATE_Z + 6 * STACK_PITCH + 6;

// ---------------------------------------------------------------- small parts
const screws = (points, z, size = 0.45) => D(points.map(([x, y]) => at([x, y, z])), { size });
function plateOn(plan, z, h, opts = {}) {
  return S(k.slabOf(plan, z, h, P, opts.steps ?? 3, opts.bevel ?? 0.4), { tone: opts.tone ?? "mid", crease: opts.crease, inner: opts.inner });
}
const insetGroove = (plan, z, by = 1.6, tone = "faint") => L(k.planOutline(k.insetPlan(plan, by), z, P, 3), { tone });

// a token tile; x, y is the footprint centre, z the bottom
function tileSvg(x, y, z, { mine = false, simple = false, quiet = false, wet = false } = {}) {
  const plan = { x: x - TILE.w / 2, y: y - TILE.d / 2, w: TILE.w, d: TILE.d, r: 1.2 };
  const top = z + TILE.h;
  const out = [];
  if (mine) {
    out.push(S(k.slabOf(plan, z, TILE.h, P, 2, 0.4), { tone: "hi", lit: true, crease: "lo" }));
    out.push(L(k.planOutline(k.insetPlan(plan, 1), top, P, 2), { tone: "lo" }));
    // a round mark, and the amount the slip carried
    out.push(`<g>${L(k.ring(x - 2.6, y - 2, 1.5, top, P, 20), { tone: "lo" })}${D([at([x - 2.6, y - 2, top])], { size: 0.45, tone: "hi" })}</g>`);
    out.push(`<text class="jny-amount" data-amount transform="${k.topMatrix([x, y], top, P, "x")}" x="0.6" y="3.4" font-size="3.1" text-anchor="middle">0.005</text>`);
  } else {
    out.push(S(k.slabOf(plan, z, TILE.h, P, 2, simple ? 0 : 0.4), { tone: simple || quiet ? "mid" : "hi", crease: "lo", className: wet ? "jny-wet" : undefined }));
    if (!simple) out.push(L(k.planOutline(k.insetPlan(plan, 1), top, P, 2), { tone: "faint" }));
  }
  return out.join("");
}
// ---------------------------------------------------------------- bench
function bench() {
  const out = [`<path class="iso-halo" d="${k.haloOf(BENCH, -BENCH_H - FOOT_H, BENCH_H, P)}"/>`];
  const feet = [];
  for (const x of [BENCH.x + 22, 230, 520, 810, BENCH.x + BENCH.w - 22]) for (const y of [BENCH.y + 16, BENCH.y + BENCH.d - 16]) feet.push([x, y]);
  for (const [x, y] of byDepth(feet)) {
    out.push(S(k.cylinder(x, y, 7, -BENCH_H - FOOT_H, 1.6, P, 28), { tone: "lo" }));
    out.push(S(k.cylinder(x, y, 5.4, -BENCH_H - FOOT_H + 1.6, FOOT_H - 1.6, P, 28), { tone: "mid" }));
  }
  // panel joints run edge to edge across the top and down the front face
  const joints = [92, 222, 556, 664, 1010];
  const jointLines = joints
    .map((x) => k.segment([x, BENCH.y + BENCH.d, 0], [x, BENCH.y + BENCH.d, -BENCH_H], P))
    .join("");
  out.push(S(k.slabOf(BENCH, -BENCH_H, BENCH_H, P, 8, 1.6), { tone: "mid", inner: L(k.sideSeam(BENCH, -BENCH_H + 3.4, P, 8), { tone: "faint" }) + L(jointLines, { tone: "faint" }) }));
  out.push(L(joints.map((x) => k.lineOnTop([x, BENCH.y], [x, BENCH.y + BENCH.d], 0, P)).join(""), { tone: "faint" }));
  out.push(L(k.planOutline(k.insetPlan(BENCH, 5), 0, P), { tone: "lo" }));
  // an optical-table hole grid: tapped mounting holes every 14 units
  const holes = k.dotGrid(BENCH.x + 16, BENCH.y + 14, Math.floor((BENCH.w - 32) / 14) + 1, Math.floor((BENCH.d - 28) / 14) + 1, 14, 0, P);
  out.push(`<g class="jny-holes">${D(holes, { size: 0.75, tone: "lo" })}</g>`);
  // cable duct along the back edge linking the stations, with a junction box at each
  const duct = { x: BENCH.x + 14, y: BENCH.y + 3, w: BENCH.w - 28, d: 6, r: 1.2 };
  const lids = [];
  for (let x = duct.x + 60; x < duct.x + duct.w - 20; x += 60) lids.push(k.lineOnTop([x, duct.y], [x, duct.y + duct.d], 4, P));
  out.push(S(k.slabOf(duct, 0, 4, P, 3, 0.4), { tone: "mid", inner: L(k.sideSeam(duct, 1.4, P, 3), { tone: "faint" }) }));
  out.push(L(lids.join(""), { tone: "faint" }));
  out.push(screws(lids.length ? Array.from({ length: lids.length + 1 }, (_, i) => [duct.x + 30 + i * 60, duct.y + 3]) : [], 4, 0.38));
  for (const x of [0, 165, 324, 481, 640, 760]) {
    const box = { x: x - 7, y: duct.y - 1, w: 14, d: 8, r: 1 };
    out.push(S(k.slabOf(box, 4, 6, P, 2, 0.4), { tone: "mid" }));
    out.push(L(k.planOutline(k.insetPlan(box, 1.4), 10, P, 2), { tone: "faint" }));
    out.push(D([at([x + 4, box.y + box.d, 8])], { size: 0.55, tone: "hi" }));
    out.push(D([at([x - 4.5, box.y + 1.8, 10]), at([x + 4.5, box.y + 1.8, 10])], { size: 0.36 }));
  }
  const corners = k.corners(BENCH, 10);
  out.push(L(corners.map(([x, y]) => k.ring(x, y, 2.2, 0, P, 16)).join(""), { tone: "lo" }));
  out.push(screws(corners, 0, 0.5));
  out.push(screws(joints.flatMap((x) => [[x - 4, BENCH.y + 9], [x + 4, BENCH.y + 9], [x - 4, BENCH.y + BENCH.d - 9], [x + 4, BENCH.y + BENCH.d - 9]]), 0, 0.42));
  // station plates along the front edge, each engraved with its step number
  [[0, "01"], [165, "02"], [324, "03"], [481, "04"], [610, "05"], [760, "06"]].forEach(([x, label]) => {
    const plan = { x: x - 9, y: BENCH.y + BENCH.d - 8.6, w: 18, d: 6.4, r: 1 };
    out.push(plateOn(plan, 0, 0.8, { tone: "lo", crease: "none" }));
    out.push(insetGroove(plan, 0.8, 1, "faint"));
    out.push(`<text class="iso-face-text jny-engrave" transform="${k.topMatrix([x - 5.8, plan.y + 5], 0.8, P, "x")}" font-size="3.6">${label}</text>`);
    out.push(screws([[plan.x + 1.8, plan.y + 3.5], [plan.x + plan.w - 1.8, plan.y + 3.5]], 0.8, 0.36));
  });
  // chain rail: two bars from the loading bay to the far end
  for (const y of [-WHEEL_Y, WHEEL_Y]) {
    const bar = { x: LOAD_X - 4, y: y - 0.8, w: BENCH.x + BENCH.w - 12 - (LOAD_X - 4), d: 1.6, r: 0.6 };
    out.push(plateOn(bar, 0, 1.5, { bevel: 0.3 }));
  }
  const sleepers = [];
  for (let x = LOAD_X + 4; x < BENCH.x + BENCH.w - 14; x += 24) sleepers.push(x);
  out.push(screws(sleepers.flatMap((x) => [[x, -WHEEL_Y], [x, WHEEL_Y]]), 1.5, 0.35));
  out.push(S(k.slabOf({ x: BENCH.x + BENCH.w - 16, y: -9, w: 4, d: 18, r: 1 }, 0, 6, P, 3, 0.4), { tone: "mid" }));
  return out.join("");
}

// ---------------------------------------------------------------- 01 wallet, pen and packer
function signClips() {
  // the slip disappears where it enters the packer; the token shows through the outlet
  const slip = [[-90, -60], [PACKER.x, -60], [PACKER.x, 60], [-90, 60]].map(([x, y]) => at([x, y, SLIP_TOP]));
  const fy = PACKER.y + PACKER.d;
  const outlet = [[OUTLET.x0, -1], [OUTLET.x1, -1], [OUTLET.x1, OUTLET.z1], [OUTLET.x0, OUTLET.z1], [OUTLET.x0, 3.4], [OUTLET.x0 - 4, -1]]; // the last corner: the token's side once it is past the face
  const floor = [[-40, fy], [130, fy], [130, 90], [-40, 90]].map(([x, y]) => at([x, y, 0]));
  return `<clipPath id="jny-slip-clip"><path d="${k.pathOf(slip, true)}"/></clipPath><clipPath id="jny-outlet-clip"><path d="${onFaceY(fy, outlet, true)}"/><path d="${k.pathOf(floor, true)}"/></clipPath>`;
}
function walletCabinet() {
  const W = WALLET;
  const out = [`<path class="iso-halo" d="${k.haloOf(W, 0, 7, P)}"/>`];
  out.push(S(k.slabOf(W, 0, W.top, P, 4, 0.8), { tone: "mid", inner: L(k.sideSeam(W, 8, P, 4), { tone: "faint" }) }));
  out.push(insetGroove(W, W.top, 2));
  const l = KEY_WIN.x0 + 4;
  const m = SIG_WIN.x0 + 4;
  out.push(
    `${faceY(WALLET_FACE)}<text class="jny-miner" x="${KEY_WIN.x0}" y="-64" font-size="6.4">WALLET</text>` +
      `<path class="jny-void" d="${rectPath(KEY_WIN)}"/><text class="jny-board-note" x="${l}" y="-54.6" font-size="3.6">CLAVE PRIVADA</text><text class="jny-board" data-key-text x="${l}" y="-45.8" font-size="5.8">BLOQUEADA</text><text class="jny-board-note" x="${l}" y="-39" font-size="3.2">NUNCA SALE DE AQUÍ</text>` +
      `<path class="jny-void" d="${rectPath(SIG_WIN)}"/><text class="jny-board-note" x="${m}" y="-54.6" font-size="3.6">FIRMA</text><text class="jny-board" data-sig-text x="${m}" y="-46.8" font-size="4.7">—</text><text class="jny-board-sub jny-redo" data-sig-state x="${m}" y="-39.2" font-size="4.2">SIN FIRMAR</text><g data-sig-check><path class="jny-check" d="M${m + 18} -41.2l1.8 2l3.4 -4.2"/></g>` +
      `<path class="iso-line" data-tone="mid" d="${rectPath(KEY_WIN)}${rectPath(SIG_WIN)}"/></g>`,
  );
  out.push(D([[W.x + 2, W.top - 2], [W.x + W.w - 2, W.top - 2], [W.x + 2, 11], [W.x + W.w - 2, 28]].map(([x, z]) => at([x, WALLET_FACE, z])), { size: 0.45 }));
  // lock plate around the keyhole, and the bar the pen's arm runs along
  const [kx, ky, kz] = KEYHOLE;
  out.push(S(discAlong([kx, ky, kz], [0, 1, 0], 0, 1.2, 6.4), { tone: "mid" }));
  out.push(S(discAlong([kx, ky + 1.2, kz], [0, 1, 0], 0, 1.4, 3.4), { tone: "hi" }));
  const rail = { x: W.x + 2, y: WALLET_FACE, w: 78, d: 4, r: 0.6 };
  out.push(S(k.slabOf(rail, 18, 5, P, 2, 0.4), { tone: "mid" }));
  out.push(L(onFaceY(rail.y + rail.d, [[rail.x, 20.5], [rail.x + rail.w, 20.5]]), { tone: "faint" }));
  return out.join("");
}
function signingBed() {
  const out = [];
  out.push(S(k.slabOf(BED, 0, BED_TOP, P, 4, 0.6), { tone: "mid", inner: L(k.sideSeam(BED, 2, P, 4), { tone: "faint" }) }));
  for (const y of [BED.y + 1.2, BED.y + BED.d - 2.6]) out.push(S(k.slabOf({ x: BED.x + 1.4, y, w: BED.w - 1.4, d: 1.4, r: 0.4 }, BED_TOP, 1, P, 2), { tone: "lo", crease: "none" }));
  // the slip: what is being signed
  const put = (u, v, size, text, className = "", attr = "", anchor = "start") =>
    `<text class="jny-slip ${className}"${attr} transform="${k.topMatrix([SLIP.x + u, SLIP.y + v], SLIP_TOP, P, "x")}" font-size="${size}" text-anchor="${anchor}">${text}</text>`;
  const line = k.lineOnTop([SLIP.x + 29, SLIP.y + 26.8], [SLIP.x + 49, SLIP.y + 26.8], SLIP_TOP, P);
  const slip = [
    S(k.slabOf(SLIP, BED_TOP, SLIP_TOP - BED_TOP, P, 2), { tone: "hi", crease: "none", className: "jny-paper" }),
    L(k.planOutline(k.insetPlan(SLIP, 1.1), SLIP_TOP, P, 2), { tone: "lo" }),
    put(3.4, 5.4, 2.9, "PAGO"),
    put(48.6, 5.4, 2.3, `TX ${M.TX_ID}`, "", "", "end"),
    put(3.2, 13.4, 7, "0.005 BTC", "jny-slip-amt", " data-amount-btc"),
    put(3.4, 19, 2.3, `PARA ${M.TO_ADDR}`),
    put(3.4, 23.4, 2.3, "COMISIÓN 12 sat/vB", "", " data-slip-fee"),
    `<path class="jny-sign-line" d="${line}"/>`,
    put(3.4, 27.2, 2.3, "FIRMA DEL DUEÑO"),
    `<path class="jny-ink" data-ink d=""/>`,
  ].join("");
  out.push(`<g clip-path="url(#jny-slip-clip)"><g data-slip>${slip}</g></g>`);
  return out.join("");
}
// the pen's arm slides along the wallet's rail; the pen slides along the arm
function penArm() {
  const [px, py] = PEN_HOME;
  const ax = px - 4;
  const arm = [
    S(k.slabOf({ x: ax - 4.5, y: WALLET_FACE + 4, w: 9, d: 4, r: 0.8 }, 16.5, 8, P, 3, 0.4), { tone: "mid" }),
    S(k.slabOf({ x: ax - 1.6, y: WALLET_FACE + 8, w: 3.2, d: 38, r: 0.5 }, 18, 3, P, 2, 0.3), { tone: "mid" }),
    D([at([ax - 3, WALLET_FACE + 8, 22.5]), at([ax + 3, WALLET_FACE + 8, 22.5])], { size: 0.4 }),
  ];
  const tip = at([px, py, SLIP_TOP]);
  const shoulder = [at([px - 1.2, py, 11]), at([px + 1.2, py, 11])];
  const block = { x: ax + 1.6, y: py - 3, w: 4.8, d: 6, r: 0.8 };
  const pen = [
    `<g data-pen-lift><path class="jny-nib" d="${k.pathOf([tip, ...shoulder], true)}"/>${S(k.cylinder(px, py, 1.5, 11, 6, P, 20), { tone: "hi" })}</g>`,
    S(k.slabOf(block, 16, 7, P, 3, 0.4), { tone: "hi", crease: "lo" }),
    // guide sleeve, seen while the pen is up
    S(k.cylinder(px, py, 1.1, 23, PEN_LIFT + 0.5, P, 16), { tone: "mid" }),
    `<g data-pen-lift>${S(k.cylinder(px, py, 1.5, 23, 9, P, 20), { tone: "hi", lit: true })}${S(k.cylinder(px, py, 1.1, 32, 1.4, P, 16), { tone: "mid" })}</g>`,
  ];
  return `<g data-pen-arm>${arm.join("")}</g><g data-pen>${pen.join("")}</g>`;
}
function packer() {
  const B = PACKER;
  const fy = B.y + B.d;
  const out = [];
  out.push(S(k.slabOf(B, 0, B.h, P, 4, 0.8), { tone: "mid", inner: L(k.sideSeam(B, B.h - 3, P, 4), { tone: "faint" }) }));
  out.push(insetGroove(B, B.h, 2.4), screws(k.corners(B, 4.2), B.h, 0.45));
  for (let i = 0; i < 4; i++) out.push(L(k.planOutline({ x: B.x + 9, y: B.y + 11 + i * 4.6, w: B.w - 18, d: 1.8, r: 0.9 }, B.h, P, 4), { tone: "lo" }));
  out.push(`${faceY(fy)}<path class="jny-void" d="${rectPath(OUTLET)}"/><path class="iso-line" data-tone="mid" d="${rectPath(OUTLET)}"/><text class="jny-rig-label" x="${OUT_X}" y="-8.6" font-size="2.9" text-anchor="middle">TX FIRMADA</text><circle class="jny-led" data-packer-led cx="${B.x + 4}" cy="-9.6" r="1"/></g>`);
  // chute from the outlet to the track
  out.push(S(k.slabOf({ x: OUTLET.x0 - 0.5, y: fy, w: OUTLET.x1 - OUTLET.x0 + 1, d: TRACK.y - fy, r: 0.2 }, 0, TRACK_Z, P, 2), { tone: "lo" }));
  return out.join("");
}

// ---------------------------------------------------------------- track
function track() {
  const out = [];
  out.push(S(k.slabOf(TRACK, 0, TRACK_Z, P, 3, 0.4), { tone: "lo" }));
  out.push(L(k.lineOnTop([TRACK.x, TRACK_Y], [TRACK.x + TRACK.w, TRACK_Y], TRACK_Z, P), { tone: "faint" }));
  // the rear guide has a gap where the token comes in from the packer
  const [g0, g1] = [TRACK.x + 4, TRACK.x + TRACK.w - 4];
  for (const [x0, x1, y] of [[g0, OUTLET.x0 - 0.5, TRACK.y + 1], [OUTLET.x1 + 0.5, g1, TRACK.y + 1], [g0, g1, TRACK.y + TRACK.d - 2.6]]) {
    const g = { x: x0, y, w: x1 - x0, d: 1.6, r: 0.5 };
    out.push(S(k.slabOf(g, TRACK_Z, 1.8, P, 2, 0.3), { tone: "mid" }));
  }
  for (const x of [TRACK.x]) {
    const stop = { x, y: TRACK.y, w: 4, d: TRACK.d, r: 1 };
    out.push(S(k.slabOf(stop, 0, 5, P, 3, 0.4), { tone: "mid" }));
    out.push(screws([[x + 2, TRACK.y + 3], [x + 2, TRACK.y + TRACK.d - 3]], 5, 0.4));
  }
  return out.join("");
}

// ---------------------------------------------------------------- 02 pool
// Where every waiting token floats (x, y); its height is levelOf(rate). High payers sit toward
// the back so the surface stays readable and the cheap ones show low through the front glass.
const MINE_SPOT = [150, TRACK_Y];
const SPOT_OF = { 52: [148, -8.6], 38: [177, 3], 30: [163, -8.4], 22: [134.4, 3.6], 17: [192, 4], 14: [163.4, 16.4], 9: [191, 16.6], 8: [134.6, 15.6], 5: [177, 16], 4: [178, 33.6], 3: [192.6, 34.4], 2: [134, 34.6] };
const OTHER_SPOTS = M.OTHERS.map((rate) => SPOT_OF[rate]);
// below every rate the block can reach, so they are still waiting after the selection
const SUNK = [[134.6, -8.6, 1.5], [148.6, 3.4, 1], [162.6, 3.8, 1.4], [148.2, 15.6, 1]];

const INNER = { x0: POOL.x + WALL, x1: POOL.x + POOL.w - WALL, y0: POOL.y + WALL, y1: POOL.y + POOL.d - WALL };
const face = (points, className) => `<path class="${className}" d="${k.pathOf(points.map(at), true)}"/>`;
const tube = (points, width = 1.5) => {
  const d = k.pathOf(points.map(at));
  return `<path class="jny-tube" stroke-width="${width + 0.5}" d="${d}"/><path class="jny-tube jny-tube-in" stroke-width="${width}" d="${d}"/>`;
};
const copingBar = (x, y, w, d) => {
  const plan = { x, y, w, d, r: 0.5 };
  return S(k.slabOf(plan, POOL_TOP - COPING, COPING, P, 2, 0.4), { tone: "mid" });
};
const cornerPost = (x, y) => S(k.slabOf({ x: x - 1.2, y: y - 1.2, w: 2.4, d: 2.4, r: 0.4 }, POOL_FLOOR, POOL_TOP - COPING - POOL_FLOOR, P, 2), { tone: "mid" });
const LADDER_X = [179, 188];

// lift: a mast behind the track's end and a platform level with the track
const MAST = { x: LIFT_X - 5, y: 18.5, w: 10, d: 4, r: 0.8 };
const MAST_TOP = BOARD_TOP + 10;
function lift() {
  const out = [];
  const base = { x: LIFT_X - 8, y: 15, w: 16, d: 9, r: 1.2 };
  out.push(S(k.slabOf(base, 0, 2, P, 3, 0.4), { tone: "mid" }));
  out.push(screws(k.corners(base, 1.8), 2, 0.4));
  out.push(S(k.slabOf(MAST, 2, MAST_TOP - 2, P, 3, 0.5), { tone: "mid" }));
  // the rack the carriage climbs
  const fy = MAST.y + MAST.d;
  const teeth = [];
  for (let z = 6; z < MAST_TOP - 3; z += 2) teeth.push(onFaceY(fy, [[LIFT_X - 1.6, z], [LIFT_X + 1.6, z]]));
  out.push(L(teeth.join(""), { tone: "lo" }));
  out.push(L(onFaceY(fy, [[LIFT_X - 1.6, 4], [LIFT_X + 1.6, 4], [LIFT_X + 1.6, MAST_TOP - 2], [LIFT_X - 1.6, MAST_TOP - 2]], true), { tone: "mid" }));
  out.push(S(discAlong([LIFT_X, fy - 2, MAST_TOP + 2.6], [0, 1, 0], -1, 1, 2.6), { tone: "mid" }));
  out.push(
    `<g data-lift>${[
      S(k.slabOf({ x: LIFT_X - 4, y: fy, w: 8, d: 1.6, r: 0.4 }, 0.6, 7, P, 2, 0.3), { tone: "mid" }),
      D([[-2.6, 6.2], [2.6, 6.2]].map(([dx, z]) => at([LIFT_X + dx, fy + 1.6, z])), { size: 0.4 }),
      S(k.slabOf({ x: LIFT_X - 6.8, y: fy + 1.6, w: 14, d: 14, r: 1 }, 0, TRACK_Z, P, 3, 0.3), { tone: "hi", crease: "lo" }),
    ].join("")}</g>`,
  );
  return out.join("");
}

function poolBack() {
  const out = [`<path class="iso-halo" d="${k.haloOf(POOL, 0, 20, P)}"/>`];
  const base = { x: POOL.x - 3, y: POOL.y - 3, w: POOL.w + 6, d: POOL.d + 6, r: 1.6 };
  out.push(S(k.slabOf(base, 0, POOL_FLOOR, P, 4, 0.5), { tone: "mid", inner: L(k.sideSeam(base, 1.2, P, 4), { tone: "faint" }) }));
  const { x0, x1, y0, y1 } = INNER;
  const top = POOL_TOP - COPING;
  // tiled lining: floor, back wall and left wall
  out.push(face([[x0, y0, POOL_FLOOR], [x1, y0, POOL_FLOOR], [x1, y1, POOL_FLOOR], [x0, y1, POOL_FLOOR]], "jny-lining jny-lining-floor"));
  out.push(face([[x0, y0, POOL_FLOOR], [x1, y0, POOL_FLOOR], [x1, y0, top], [x0, y0, top]], "jny-lining"));
  out.push(face([[x0, y0, POOL_FLOOR], [x0, y1, POOL_FLOOR], [x0, y1, top], [x0, y0, top]], "jny-lining jny-lining-side"));
  const grid = [];
  const nx = 16;
  const ny = 12;
  const nz = 7;
  for (let i = 1; i < nx; i++) {
    const x = x0 + ((x1 - x0) * i) / nx;
    grid.push(k.segment([x, y0, top], [x, y0, POOL_FLOOR], P), k.segment([x, y0, POOL_FLOOR], [x, y1, POOL_FLOOR], P));
  }
  for (let i = 1; i < ny; i++) {
    const y = y0 + ((y1 - y0) * i) / ny;
    grid.push(k.segment([x0, y, top], [x0, y, POOL_FLOOR], P), k.segment([x0, y, POOL_FLOOR], [x1, y, POOL_FLOOR], P));
  }
  for (let i = 1; i < nz; i++) {
    const z = POOL_FLOOR + ((top - POOL_FLOOR) * i) / nz;
    grid.push(k.pathOf([[x0, y1, z], [x0, y0, z], [x1, y0, z]].map(at)));
  }
  out.push(`<path class="jny-grid" d="${grid.join("")}"/>`);
  // the darker band of tiles every pool has at its waterline
  out.push(face([[x0, y0, WATER - 2], [x1, y0, WATER - 2], [x1, y0, WATER + 1.4], [x0, y0, WATER + 1.4]], "jny-band"));
  out.push(face([[x0, y0, WATER - 2], [x0, y1, WATER - 2], [x0, y1, WATER + 1.4], [x0, y0, WATER + 1.4]], "jny-band"));
  // floor drain
  out.push(L(k.ring(170, 26, 3.2, POOL_FLOOR, P, 28) + k.ring(170, 26, 2, POOL_FLOOR, P, 20), { tone: "lo" }));
  // ladder, the part under water
  const ly = y0 + 3;
  for (const x of LADDER_X) out.push(tube([[x, ly, 9], [x, ly, WATER]]));
  for (const z of [12, 18, 24, 30]) out.push(tube([[LADDER_X[0], ly, z], [LADDER_X[1], ly, z]], 1.1));
  return out.join("");
}
function poolSurface() {
  const { x0, x1, y0, y1 } = INNER;
  return `${face([[x0, y0, WATER], [x1, y0, WATER], [x1, y1, WATER], [x0, y1, WATER]], "jny-surface")}<path class="jny-waves" data-waves d=""/><g data-splash></g>`;
}
function poolRim() {
  const out = [];
  out.push(copingBar(POOL.x - RIM / 2, POOL.y - RIM / 2, POOL.w + RIM, RIM));
  out.push(copingBar(POOL.x - RIM / 2, POOL.y + RIM / 2, RIM, POOL.d - RIM));
  const y = INNER.y0 + 3;
  for (const x of LADDER_X) {
    const arc = Array.from({ length: 9 }, (_, i) => {
      const a = (Math.PI * i) / 8;
      return [x, y - 4 + 4 * Math.cos(a), POOL_TOP + 5 + 4 * Math.sin(a)];
    });
    out.push(tube([[x, y, WATER], ...arc, [x, y - 8, POOL_TOP]]));
  }
  return out.join("");
}
// springboard: a stand on the coping, a roller fulcrum and the plank
function springboard() {
  const out = [];
  const foot = { x: FULCRUM_X - 3, y: BOARD.y - 1, w: 6, d: BOARD.d + 2, r: 0.6 };
  out.push(S(k.slabOf(foot, POOL_TOP, 1, P, 2, 0.2), { tone: "mid" }));
  for (const y of [BOARD.y, BOARD.y + BOARD.d - 1.6]) out.push(S(k.slabOf({ x: FULCRUM_X - 1.4, y, w: 2.8, d: 1.6, r: 0.3 }, POOL_TOP + 1, 1.8, P, 2), { tone: "mid" }));
  out.push(S(discAlong([FULCRUM_X, BOARD.y, BOARD_TOP - 2.6], [0, 1, 0], 0, BOARD.d, 1.2), { tone: "mid" }));
  const grip = [];
  for (let x = FULCRUM_X + 4; x < BOARD.x + BOARD.w - 1; x += 1.6) grip.push(k.lineOnTop([x, BOARD.y + 1.2], [x, BOARD.y + BOARD.d - 1.2], BOARD_TOP, P));
  out.push(
    `<g data-board>${S(k.slabOf(BOARD, BOARD_TOP - 1.4, 1.4, P, 3, 0.3), { tone: "hi", crease: "lo" })}${L(k.planOutline(k.insetPlan(BOARD, 1.2), BOARD_TOP, P, 3), { tone: "lo" })}${L(grip.join(""), { tone: "lo" })}${screws([[FULCRUM_X, BOARD.y + 2.4], [FULCRUM_X, BOARD.y + BOARD.d - 2.4]], BOARD_TOP, 0.45)}</g>`,
  );
  return out.join("");
}
// depth gauge engraved on the front glass: one mark per doubling of the fee rate
const GAUGE_RATES = [3, 6, 12, 24, 48];
function poolFront() {
  const out = [];
  const { x0, x1, y0, y1 } = INNER;
  const gx = POOL.x + POOL.w;
  const gy = POOL.y + POOL.d;
  const top = POOL_TOP - COPING;
  // the water seen through the glass
  out.push(face([[x1, y0, POOL_FLOOR], [x1, y1, POOL_FLOOR], [x1, y1, WATER], [x1, y0, WATER]], "jny-water jny-water-side"));
  out.push(face([[x0, y1, POOL_FLOOR], [x1, y1, POOL_FLOOR], [x1, y1, WATER], [x0, y1, WATER]], "jny-water"));
  out.push(`<path class="jny-waterline" d="${k.pathOf([[x0, y1, WATER], [x1, y1, WATER], [x1, y0, WATER]].map(at))}"/>`);
  // reflections on the panes, corner to edge
  for (const [a, w] of [[26, 9], [39, 3.5]]) out.push(face([[POOL.x + a, gy, POOL_FLOOR], [POOL.x + a + w, gy, POOL_FLOOR], [POOL.x + a + w + 17, gy, top], [POOL.x + a + 17, gy, top]], "jny-glass"));
  out.push(cornerPost(gx - 0.4, POOL.y + 0.4), cornerPost(POOL.x + 0.4, gy - 0.4), cornerPost(gx - 0.4, gy - 0.4));
  // gauge
  const zOf = (rate) => levelOf(rate) + TILE.h / 2;
  const tx = POOL.x + 3.4;
  const marks = [];
  for (let i = 0; i <= 16; i++) {
    const rate = 3 * 2 ** (i / 4);
    marks.push(onFaceY(gy, [[tx, zOf(rate)], [tx + (i % 4 ? 1.6 : 3.4), zOf(rate)]]));
  }
  out.push(L(onFaceY(gy, [[tx, zOf(3)], [tx, zOf(48)]]) + marks.join(""), { tone: "mid" }));
  out.push(faceY(gy));
  for (const rate of GAUGE_RATES) out.push(`<text class="jny-depth" x="${tx + 4.6}" y="${r1(-zOf(rate) + 1.15)}" font-size="3.5"${M.RATES.includes(rate) ? ` data-depth="${rate}"` : ""}>${rate}</text>`);
  out.push(`<text class="jny-depth jny-depth-unit" x="${tx}" y="${r1(-zOf(3) + 6)}" font-size="2.9">sat/vB</text>`);
  out.push(`</g>`);
  // the pointer sits at 0 height and follows the user's token
  out.push(`<g data-depth-pointer style="opacity:0">${face([[tx - 4, gy, -1.9], [tx - 0.4, gy, 0], [tx - 4, gy, 1.9]], "jny-pointer")}</g>`);
  out.push(copingBar(gx - RIM / 2, POOL.y + RIM / 2, RIM, POOL.d - RIM));
  out.push(copingBar(POOL.x - RIM / 2, gy - RIM / 2, POOL.w + RIM, RIM));
  const joints = [0.25, 0.5, 0.75].map((f) => POOL.x + POOL.w * f);
  out.push(L(joints.map((x) => k.lineOnTop([x, gy - RIM / 2], [x, gy + RIM / 2], POOL_TOP, P)).join(""), { tone: "faint" }));
  out.push(screws([...joints.flatMap((x) => [[x - 1.6, gy], [x + 1.6, gy]]), [POOL.x, gy], [gx, gy], [gx, POOL.y]], POOL_TOP, 0.4));
  return out.join("");
}

// ---------------------------------------------------------------- 03 crane
function craneFrame() {
  const out = [];
  const [z0, z1] = BEAM_Z;
  const my = BEAM.y + BEAM.d / 2;
  for (const x of [BEAM.x + 5, BEAM.x + BEAM.w - 5]) {
    const foot = { x: x - 8, y: my - 7, w: 16, d: 14, r: 1.4 };
    out.push(`<path class="iso-halo" d="${k.haloOf(foot, 0, 6, P)}"/>`);
    out.push(S(k.slabOf(foot, 0, 2.4, P, 3, 0.4), { tone: "mid" }), screws(k.corners(foot, 2), 2.4, 0.45));
    const col = { x: x - 3, y: my - 2.6, w: 6, d: 5.2, r: 0.8 };
    out.push(S(k.slabOf(col, 2.4, z0 - 2.4, P, 3, 0.4), { tone: "mid", inner: L([16, 34, 52].map((z) => k.sideSeam(col, z, P, 3)).join(""), { tone: "faint" }) }));
    out.push(D([10, 25, 43, 58].map((z) => at([x, col.y + col.d, z])), { size: 0.42 }));
  }
  // the miner's board hangs from the beam
  for (const x of [SIGN.x + 12, SIGN.x + SIGN.w - 12]) out.push(S(k.slabOf({ x: x - 1.2, y: my - 1.2, w: 2.4, d: 2.4, r: 0.4 }, SIGN.z1, z0 - SIGN.z1, P, 2), { tone: "mid" }));
  out.push(S(k.slabOf(SIGN, SIGN.z0, SIGN.z1 - SIGN.z0, P, 3, 0.5), { tone: "mid" }));
  const fy = SIGN.y + SIGN.d;
  const cx = SIGN.x + SIGN.w / 2;
  const wx = [SIGN.x + 4, SIGN.x + SIGN.w - 4];
  const win = `M${wx[0]} ${-SIGN.z1 + 12}L${wx[1]} ${-SIGN.z1 + 12}L${wx[1]} ${-SIGN.z0 - 3}L${wx[0]} ${-SIGN.z0 - 3}Z`;
  const cells = Array.from({ length: M.BLOCK_SLOTS }, (_, i) => `<rect class="jny-cell" data-cell x="${r1(wx[0] + 4 + i * 6)}" y="${-SIGN.z0 - 9.6}" width="4.8" height="4.4" rx=".5"/>`).join("");
  out.push(
    `${faceY(fy)}<text class="jny-miner" x="${wx[0] + 0.5}" y="${-SIGN.z1 + 8.8}" font-size="7.4">MINERO</text><text class="jny-miner-sub" x="${wx[1] - 0.5}" y="${-SIGN.z1 + 8.6}" font-size="4.2" text-anchor="end">BLOQUE ${M.HEIGHT}</text><path class="jny-void" d="${win}"/><text class="jny-board" data-board-fee x="${wx[0] + 4}" y="${-SIGN.z1 + 22}" font-size="8">MAYOR COMISIÓN</text>${cells}<text class="jny-board-sub" data-board-count x="${wx[1] - 3.5}" y="${-SIGN.z0 - 5.2}" font-size="5.2" text-anchor="end">0 / ${M.BLOCK_SLOTS}</text><path class="iso-line" data-tone="mid" d="${win}"/></g>`,
  );
  out.push(D([[SIGN.x + 1.8, SIGN.z1 - 1.8], [SIGN.x + SIGN.w - 1.8, SIGN.z1 - 1.8], [SIGN.x + 1.8, SIGN.z0 + 1.6], [SIGN.x + SIGN.w - 1.8, SIGN.z0 + 1.6]].map(([x, z]) => at([x, fy, z])), { size: 0.45 }));
  // box beam with stiffeners and a running rail on top
  const ribs = [];
  for (let x = BEAM.x + 12; x < BEAM.x + BEAM.w - 4; x += 12) ribs.push(onFaceY(BEAM.y + BEAM.d, [[x, z0], [x, z1]]));
  out.push(S(k.slabOf(BEAM, z0, z1 - z0, P, 3, 0.5), { tone: "mid", inner: L(ribs.join(""), { tone: "faint" }) }));
  out.push(S(k.slabOf({ x: BEAM.x + 4, y: my - 1, w: BEAM.w - 8, d: 2, r: 0.3 }, z1, 0.8, P, 2), { tone: "mid" }));
  for (const x of [BEAM.x + 2, BEAM.x + BEAM.w - 6]) out.push(S(k.slabOf({ x, y: BEAM.y + 0.6, w: 4, d: BEAM.d - 1.2, r: 0.5 }, z1, 3.4, P, 2, 0.3), { tone: "mid" }));
  return out.join("");
}
// the jib runs along x on the beam; its trolley runs along y and pays out the cable
function craneJib() {
  const [x, y] = JIB_HOME;
  const my = BEAM.y + BEAM.d / 2;
  const carriage = { x: x - 7, y: my - 4, w: 14, d: 8, r: 1 };
  const jib = { x: x - 2, y: -47, w: 4, d: 91, r: 0.6 };
  const ticks = [];
  for (let v = -20; v < 42; v += 6) ticks.push(k.lineOnTop([jib.x, v], [jib.x + jib.w, v], JIB_Z + 3.4, P));
  const trolley = { x: x - 3.8, y: y - 3.6, w: 7.6, d: 7.2, r: 0.8 };
  return `<g data-jib>${[
    S(k.slabOf({ x: x - 5, y: -48, w: 10, d: 8, r: 0.8 }, JIB_Z - 3, 9, P, 3, 0.5), { tone: "mid" }),
    S(k.slabOf(carriage, BEAM_Z[1] + 0.8, JIB_Z - BEAM_Z[1] - 0.8, P, 3, 0.2), { tone: "mid" }),
    `<g data-trolley>${S(k.slabOf(trolley, JIB_Z - 3, 4.6, P, 3, 0.4), { tone: "hi", crease: "lo" })}${D([at([x - 2.2, y + 3.6, JIB_Z - 1]), at([x + 2.2, y + 3.6, JIB_Z - 1])], { size: 0.42 })}</g>`,
    S(k.slabOf(jib, JIB_Z, 3.4, P, 2, 0.4), { tone: "hi", crease: "lo", inner: L(k.sideSeam(jib, JIB_Z + 1.2, P, 2), { tone: "faint" }) }),
    L(ticks.join(""), { tone: "faint" }),
  ].join("")}</g>`;
}
// suction head and cable, drawn with the cup's face at the origin; the page script moves two
// copies between the painter's slots (under water, above it, inside the crate, in the air)
function hook(name) {
  return `<g data-hook="${name}" style="display:none"><path class="jny-cable" data-cable d=""/>${[
    S(k.cylinder(0, 0, 3.6, 0, 1, P, 24), { tone: "mid" }),
    S(k.cylinder(0, 0, 2.2, 1, 3, P, 20, 0.3), { tone: "hi", crease: "lo" }),
    S(k.cylinder(0, 0, 0.9, 4, 1.4, P, 12), { tone: "mid", crease: "none" }),
  ].join("")}</g>`;
}

// ---------------------------------------------------------------- crates
function crateParts(x0, z0, { label, lidOn = true, contents = "", sealed = true }) {
  const plan = { x: x0, y: -CRATE.d / 2, w: CRATE.w, d: CRATE.d, r: 1 };
  const top = z0 + CRATE.h;
  const y0 = plan.y;
  const y1 = plan.y + plan.d;
  const back = [];
  const front = [];
  // wheels under the floor
  const wheel = (x, y) => S(discAlong([x, y, z0 - 2.5 + WHEEL_R], [0, 1, 0], -0.6, 0.6, WHEEL_R), { tone: "mid" });
  for (const x of [x0 + 14, x0 + CRATE.w - 14]) back.push(wheel(x, -WHEEL_Y));
  for (const x of [x0 + 14, x0 + CRATE.w - 14]) back.push(wheel(x, WHEEL_Y));
  back.push(S(k.slabOf({ x: x0 + 6, y: -6.4, w: CRATE.w - 12, d: 12.8, r: 0.6 }, z0 - 1.3, 1.3, P, 2), { tone: "lo" }));
  back.push(S(k.slabOf(plan, z0, CRATE.floor, P, 3, 0.3), { tone: "mid" }));
  const backWall = { x: x0, y: y0, w: CRATE.w, d: CRATE.wall, r: 0.5 };
  back.push(S(k.slabOf(backWall, z0 + CRATE.floor, CRATE.h - CRATE.floor, P, 2, 0.3), { tone: "mid", inner: L(k.sideSeam(backWall, z0 + CRATE.h - CRATE.rail, P, 2), { tone: "faint" }) }));
  const leftEnd = { x: x0, y: y0 + CRATE.wall, w: CRATE.wall, d: CRATE.d - 2 * CRATE.wall, r: 0.3 };
  back.push(S(k.slabOf(leftEnd, z0 + CRATE.floor, CRATE.h - CRATE.floor, P, 2, 0.3), { tone: "mid" }));
  back.push(contents);
  const rightEnd = { x: x0 + CRATE.w - CRATE.wall, y: y0 + CRATE.wall, w: CRATE.wall, d: CRATE.d - 2 * CRATE.wall, r: 0.3 };
  front.push(S(k.slabOf(rightEnd, z0 + CRATE.floor, CRATE.h - CRATE.floor, P, 2, 0.3), { tone: "mid" }));
  // front: low lip, top rail and posts leave a long window onto the tokens
  const lip = { x: x0, y: y1 - CRATE.wall, w: CRATE.w, d: CRATE.wall, r: 0.5 };
  front.push(S(k.slabOf(lip, z0 + CRATE.floor, CRATE.lip, P, 2, 0.3), { tone: "mid" }));
  const inner = x0 + CRATE.w - CRATE.wall;
  const posts = [
    { x: x0, w: 3.2 },
    { x: x0 + CRATE.w - 3.2, w: 3.2 },
  ].map((p) => ({ ...p, y: y1 - CRATE.wall, d: CRATE.wall, r: 0.3 }));
  for (const p of posts) front.push(S(k.slabOf(p, z0 + CRATE.floor + CRATE.lip, CRATE.h - CRATE.floor - CRATE.lip - CRATE.rail, P, 2), { tone: "mid", crease: "none" }));
  const rail = { x: x0, y: y1 - CRATE.wall, w: CRATE.w, d: CRATE.wall, r: 0.5 };
  front.push(S(k.slabOf(rail, top - CRATE.rail, CRATE.rail, P, 2, 0.3), { tone: "mid" }));
  front.push(D([x0 + 1.6, x0 + CRATE.w - 1.6].flatMap((x) => [at([x, y1, top - 1.5]), at([x, y1, z0 + CRATE.floor + 1.7])]), { size: 0.4 }));
  // label plate with the block height
  const lx = x0 + CRATE.w / 2;
  front.push(S(k.slabOf({ x: lx - 8, y: y1, w: 16, d: 0.5, r: 0.2 }, top - CRATE.rail + 0.3, CRATE.rail - 0.6, P, 2), { tone: "lo" }));
  front.push(`<text class="iso-face-text jny-height" transform="${k.sideMatrix([lx, y1 + 0.5], top - 0.95, P, "left")}" font-size="1.9" text-anchor="middle">${label}</text>`);
  // coupler brackets on both ends
  front.push(S(k.slabOf({ x: x0 + CRATE.w, y: -2, w: 4, d: 4, r: 0.6 }, z0 + 6, 2, P, 2, 0.3), { tone: "mid" }));
  front.push(S(k.cylinder(x0 + CRATE.w + 2, 0, 0.8, z0 + 8, 1.6, P, 12), { tone: "hi" }));
  const lid = lidOn ? lidSvg(x0, top, sealed) : "";
  return { back: back.join(""), front: front.join(""), lid };
}
function lidSvg(x0, z, sealed = true) {
  const plan = { x: x0, y: -CRATE.d / 2, w: CRATE.w, d: CRATE.d, r: 1 };
  const out = [S(k.slabOf(plan, z, CRATE.lid, P, 3, 0.4), { tone: "mid" })];
  out.push(L(k.planOutline(k.insetPlan(plan, 2), z + CRATE.lid, P, 3), { tone: "faint" }));
  const sx = x0 + CRATE.w - 22;
  out.push(S(k.cylinder(sx, 0, 3.4, z + CRATE.lid, 0.9, P, 28, 0.3), { tone: sealed ? "hi" : "mid", crease: "lo" }));
  out.push(L(k.ring(sx, 0, 2, z + CRATE.lid + 0.9, P, 24), { tone: "lo" }));
  out.push(screws([[x0 + 3, -4], [x0 + 3, 4], [x0 + CRATE.w - 3, -4], [x0 + CRATE.w - 3, 4]], z + CRATE.lid, 0.4));
  return out.join("");
}
// oval links between the pins of two blocks, lying flat and standing up in turn
function chainSvg(xRight, z0, attr = "") {
  const from = xRight - CHAIN_GAP + 2;
  const span = CHAIN_GAP - 4;
  const n = 5;
  const pitch = span / (n - 1);
  const half = pitch / 2 + 1.5;
  const z = z0 + 8.9;
  const links = [];
  for (let i = 0; i < n; i++) {
    const cx = from + i * pitch;
    const pts = Array.from({ length: 24 }, (_, j) => {
      const a = (j / 24) * Math.PI * 2;
      const u = cx + half * Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.7;
      const v = 1.8 * Math.sin(a);
      return i % 2 ? [u, 0, z + v] : [u, v, z];
    });
    const d = k.pathOf(pts.map(at), true);
    links.push(`<path class="jny-tube" stroke-width="1.9" d="${d}"/><path class="jny-tube jny-tube-in jny-chain" stroke-width="1.15" d="${d}"/>`);
  }
  return `<g${attr}>${links.join("")}</g>`;
}
// a tag on the front of a block: what it is and the tail of the hash
function hashTag(x, z0, title, hash, attr = "") {
  const y = CRATE.d / 2;
  const w = 37;
  const z = z0 + 4.6;
  const plan = { x, y, w, d: 1, r: 0.4 };
  return `<g${attr}>${S(k.slabOf(plan, z, 12, P, 2, 0.3), { tone: "mid" })}${faceY(y + 1)}<text class="jny-tag-title" x="${x + w / 2}" y="${r1(-z - 8)}" font-size="3" text-anchor="middle">${title}</text><text class="jny-tag" x="${x + w / 2}" y="${r1(-z - 2.2)}" font-size="5.4" text-anchor="middle">…${hash.slice(-8)}</text></g>${D([at([x + 1.4, y + 1, z + 10.6]), at([x + w - 1.4, y + 1, z + 10.6])], { size: 0.36 })}</g>`;
}
// 05 a node: a small computer whose screen shows the height of the chain it holds
function nodeSvg([x, y, lift], i) {
  const out = [];
  const z = lift + 3;
  if (lift) {
    out.push(S(k.slabOf({ x: x - 5, y: y - 4, w: 10, d: 8, r: 1 }, 0, 1.6, P, 3, 0.3), { tone: "mid" }));
    out.push(S(k.cylinder(x, y, 1.4, 1.6, lift - 1.6, P, 16), { tone: "mid" }));
  }
  const foot = { x: x - 7, y: y - 4, w: 14, d: 8, r: 1 };
  out.push(S(k.slabOf(foot, lift, 1.6, P, 3, 0.3), { tone: "mid" }));
  out.push(S(k.slabOf({ x: x - 2, y: y - 1.4, w: 4, d: 2.8, r: 0.4 }, lift + 1.6, 1.4, P, 2), { tone: "mid", crease: "none" }));
  const plan = { x: x - NODE.w / 2, y: y - NODE.d / 2, w: NODE.w, d: NODE.d, r: 0.8 };
  out.push(S(k.slabOf(plan, z, NODE.h, P, 3, 0.5), { tone: "hi", crease: "lo" }));
  // antenna on the back corner
  const ax = x + NODE.w / 2 - 2.4;
  out.push(S(k.cylinder(ax, y - 1, 0.35, z + NODE.h, 6, P, 8), { tone: "mid", crease: "none" }));
  const [bx, by] = at([ax, y - 1, z + NODE.h + 6.4]);
  out.push(`<circle class="jny-led" cx="${r1(bx)}" cy="${r1(by)}" r="1"/>`);
  const win = { x0: plan.x + 1.5, x1: plan.x + NODE.w - 1.5, z0: z + 1.6, z1: z + NODE.h - 1.6 };
  out.push(`${faceY(plan.y + NODE.d)}<path class="jny-screen" d="${rectPath(win)}"/><text class="jny-node-label" x="${win.x0 + 1.2}" y="${r1(-win.z1 + 3.5)}" font-size="2.9">NODO ${i + 1}</text><path class="jny-check" d="M${win.x1 - 4.4} ${r1(-win.z1 + 2.5)}l1.1 1.2l2 -2.4"/><text class="jny-node-height" data-node-height x="${x}" y="${r1(-win.z0 - 1.9)}" font-size="4.8" text-anchor="middle">${M.HEIGHT - 1}</text></g>`);
  return `<g data-node="${i}">${out.join("")}</g>`;
}
const nodesSvg = (back) => NODES.map((n, i) => [n, i]).filter(([n]) => n[2] > 0 === back).sort((a, b) => a[0][0] - b[0][0]).map(([n, i]) => nodeSvg(n, i)).join("");
function newsSvg() {
  return `<clipPath id="jny-bench-clip"><path d="${k.planOutline(k.insetPlan(BENCH, 1.6), 0, P)}"/></clipPath><g clip-path="url(#jny-bench-clip)">${[0, 1, 2].map(() => `<path class="jny-news" data-news d=""/>`).join("")}</g>`;
}
function leftBracket(x0, z0) {
  return S(k.slabOf({ x: x0 - 4, y: -2, w: 4, d: 4, r: 0.6 }, z0 + 6, 2, P, 2, 0.3), { tone: "mid" }) + S(k.cylinder(x0 - 2, 0, 0.8, z0 + 8, 1.6, P, 12), { tone: "hi" });
}
function filledTiles(x0, z0) {
  const list = [];
  for (let q = M.BLOCK_SLOTS - 1; q >= 0; q--) list.push(tileSvg(crateSlotX(x0, q), 0, z0 + CRATE.floor, { simple: true }));
  return list.join("");
}

// ---------------------------------------------------------------- 04 rig
const HEX = "0123456789abcdef";
const rectPath = ({ x0, x1, z0, z1 }) => `M${x0} ${-z1}L${x1} ${-z1}L${x1} ${-z0}L${x0} ${-z0}Z`;
// a raised bezel on the cabinet's front around a window; returns the plane its face lies on
function bezel(out, win, by = 2, d = 1.6) {
  const plan = { x: win.x0 - by, y: PANEL_FRONT, w: win.x1 - win.x0 + 2 * by, d, r: 0.5 };
  out.push(S(k.slabOf(plan, win.z0 - by, win.z1 - win.z0 + 2 * by, P, 2, 0.4), { tone: "mid" }));
  const fy = PANEL_FRONT + d;
  out.push(D([[win.x0 - by / 2, win.z1 + by / 2], [win.x1 + by / 2, win.z1 + by / 2], [win.x0 - by / 2, win.z0 - by / 2], [win.x1 + by / 2, win.z0 - by / 2]].map(([x, z]) => at([x, fy, z])), { size: 0.36 }));
  return fy;
}
function rigBack() {
  const out = [];
  out.push(`<path class="iso-halo" d="${k.haloOf(PANEL, 0, 20, P)}"/>`);
  const seams = [12, 24].map((z) => k.sideSeam(PANEL, z, P, 3)).join("");
  out.push(S(k.slabOf(PANEL, 0, PANEL_TOP, P, 3, 0.8), { tone: "mid", inner: L(seams, { tone: "faint" }) }));
  out.push(insetGroove(PANEL, PANEL_TOP, 2.4));
  out.push(D([[PANEL.x + 3, 6], [PANEL.x + PANEL.w - 3, 6], [PANEL.x + 3, 103], [PANEL.x + PANEL.w - 3, 103]].map(([x, z]) => at([x, PANEL_FRONT, z])), { size: 0.45 }));
  // marquee bulbs run along the top and down both sides of the front
  const bulbs = [];
  for (let z = 44.4; z < 95; z += 7.6) bulbs.push([PANEL.x + 4.5, z]);
  for (let x = PANEL.x + 4.5; x < PANEL.x + PANEL.w - 3; x += 9.7) bulbs.push([x, 99.5]);
  for (let z = 90; z > 48; z -= 7.6) bulbs.push([PANEL.x + PANEL.w - 4.5, z]);
  out.push(`<g data-bulbs>${bulbs.map(([x, z]) => { const [cx, cy] = at([x, PANEL_FRONT, z]); return `<circle class="jny-bulb" cx="${r1(cx)}" cy="${r1(cy)}" r="1.25"/>`; }).join("")}</g>`);
  // vents on the right face
  const vents = [];
  for (let i = 0; i < 5; i++) {
    const y = PANEL.y + 2 + i * 1.3;
    vents.push(onFaceX(PANEL.x + PANEL.w, [[y, 14], [y + 0.5, 14], [y + 0.5, 36], [y, 36]], true));
  }
  out.push(L(vents.join(""), { tone: "faint" }));

  // nonce counter: what the miner changes on each try
  let fy = bezel(out, ODO_WIN);
  const wheelW = (ODO_WIN.x1 - ODO_WIN.x0) / NONCE_DIGITS;
  const LH = ODO_WIN.z1 - ODO_WIN.z0;
  const wheels = [];
  for (let i = 0; i < NONCE_DIGITS; i++) {
    const cx = ODO_WIN.x0 + (i + 0.5) * wheelW;
    const digits = Array.from({ length: 11 }, (_, d) => `<text x="${r1(cx)}" y="${r1(-ODO_WIN.z0 - LH * 0.22 + d * LH)}" text-anchor="middle">${d % 10}</text>`).join("");
    wheels.push(`<g data-wheel="${i}">${digits}</g>`);
  }
  const bars = (win, n) => Array.from({ length: n - 1 }, (_, i) => { const x = r1(win.x0 + ((i + 1) * (win.x1 - win.x0)) / n); return `M${x} ${-win.z1}L${x} ${-win.z0}`; }).join("");
  out.push(
    `${faceY(PANEL_FRONT)}<text class="jny-rig-label" x="396" y="${r1(-ODO_WIN.z0 - 3)}" font-size="6">NONCE</text></g>`,
    `${faceY(fy)}<clipPath id="jny-odo-clip"><path d="${rectPath(ODO_WIN)}"/></clipPath><path class="jny-void" d="${rectPath(ODO_WIN)}"/><g clip-path="url(#jny-odo-clip)" class="jny-digits" font-size="8">${wheels.join("")}</g><path class="iso-line" data-tone="lo" d="${bars(ODO_WIN, NONCE_DIGITS)}"/><path class="iso-line" data-tone="mid" d="${rectPath(ODO_WIN)}"/></g>`,
  );

  // reels: the first symbols of the hash
  fy = bezel(out, REEL_WIN, 2.6, 2.4);
  const reelW = (REEL_WIN.x1 - REEL_WIN.x0) / REELS;
  const mid = -(REEL_WIN.z0 + REEL_WIN.z1) / 2;
  // strip rows -1..17 so the window stays full while the reel wraps round
  const reels = Array.from({ length: REELS }, (_, i) => {
    const cx = r1(REEL_WIN.x0 + (i + 0.5) * reelW);
    const rows = Array.from({ length: 19 }, (_, row) => { const v = (row + 15) % 16; return `<text x="${cx}" y="${r1(mid + 5.1 + (row - 1) * REEL_LINE)}" text-anchor="middle"${v === 0 ? ' class="zero"' : ""}>${HEX[v]}</text>`; }).join("");
    return `<g data-reel="${i}">${rows}</g>`;
  }).join("");
  const band = (z0, z1, cls) => `<path class="${cls}" d="${rectPath({ ...REEL_WIN, z0, z1 })}"/>`;
  const arrow = (x, dir) => `<path class="jny-payline" d="M${x} ${mid - 2.4}L${x + dir * 3.2} ${mid}L${x} ${mid + 2.4}Z"/>`;
  out.push(
    `${faceY(fy)}<clipPath id="jny-reel-clip"><path d="${rectPath(REEL_WIN)}"/></clipPath><path class="jny-drum" d="${rectPath(REEL_WIN)}"/><g clip-path="url(#jny-reel-clip)"><g class="jny-reels" data-reels font-size="14">${reels}</g>${band(REEL_WIN.z1 - 5, REEL_WIN.z1, "jny-drum-shade")}${band(REEL_WIN.z0, REEL_WIN.z0 + 5, "jny-drum-shade")}${band(REEL_WIN.z1 - 2.4, REEL_WIN.z1, "jny-drum-shade")}${band(REEL_WIN.z0, REEL_WIN.z0 + 2.4, "jny-drum-shade")}</g><path class="jny-reel-bars" d="${bars(REEL_WIN, REELS)}"/><path class="iso-line" data-tone="mid" d="${rectPath(REEL_WIN)}"/>${arrow(REEL_WIN.x0 - 1.4, 1)}${arrow(REEL_WIN.x1 + 1.4, -1)}</g>`,
  );

  // the whole hash, and how many zeros it starts with
  fy = bezel(out, LCD_WIN, 1.6, 1.4);
  out.push(
    `${faceY(PANEL_FRONT)}<text class="jny-rig-label" x="${LCD_WIN.x0 - 1.6}" y="${-LCD_WIN.z1 - 3.2}" font-size="4">HASH COMPLETO</text></g>`,
    `${faceY(fy)}<path class="jny-void" d="${rectPath(LCD_WIN)}"/><text class="jny-lcd" data-hash x="${LCD_WIN.x0 + 1.4}" y="${r1(-LCD_WIN.z0 - 2.2)}" font-size="3.6"></text><path class="iso-line" data-tone="mid" d="${rectPath(LCD_WIN)}"/></g>`,
  );
  fy = bezel(out, ZERO_WIN, 1.6, 1.4);
  const zx = (ZERO_WIN.x0 + ZERO_WIN.x1) / 2;
  out.push(
    `${faceY(fy)}<path class="jny-void" d="${rectPath(ZERO_WIN)}"/><text class="jny-zero-label" x="${zx}" y="${-ZERO_WIN.z1 + 4.6}" font-size="3.5" text-anchor="middle">CEROS AL INICIO</text><text class="jny-zero" data-zeros x="${zx}" y="${-ZERO_WIN.z0 - 3}" font-size="7.6" text-anchor="middle">0 / ${M.ZEROS}</text><path class="iso-line" data-tone="mid" d="${rectPath(ZERO_WIN)}"/></g>`,
  );
  // the press arm, bracketed to the cabinet under the reels
  out.push(S(k.slabOf({ x: ARM.x - 3, y: PANEL_FRONT, w: ARM.w + 6, d: 2, r: 0.6 }, ARM_Z[0] - 2.4, ARM_Z[1] - ARM_Z[0] + 3.4, P, 2, 0.3), { tone: "mid" }));
  // lever hub on the right face; the arm itself is drawn live
  const hub = [LEVER.x, LEVER.y, LEVER.z];
  out.push(S(discAlong(hub, [1, 0, 0], 0, 1.4, 5), { tone: "mid" }));
  out.push(S(discAlong(hub, [1, 0, 0], 1.4, LEVER.out, 2.8), { tone: "hi", crease: "lo" }));
  out.push(`<path class="jny-tube" stroke-width="2.6" data-lever d=""/><path class="jny-tube jny-tube-in" stroke-width="2" data-lever d=""/><g data-lever-ball class="jny-ball">${S(G.sphereOf([0, 0, 0], 3.8, P), { tone: "hi" })}</g>`);
  return out.join("");
}
function rigFront() {
  const out = [];
  // hanging lid and the cross-head that carries it
  out.push(`<g data-lid-hang>${lidSvg(RIG_X, LID_REST, false)}</g>`);
  const F = G.frameOf([RAM[0], RAM[1], GLAND_BOTTOM], [0, 0, -1], [1, 0, 0], [0, 1, 0]);
  const ROD = G.rodOut(F, 0, GLAND_BOTTOM - CROSS_TOP, 1.9, P, { stroke: LID_LIFT });
  out.push(`<clipPath id="jny-ram-rod"><path d="${ROD.clip}"/></clipPath>`);
  out.push(`<g clip-path="url(#jny-ram-rod)"><g data-ram>${S(ROD.paths, { tone: "mid", crease: "none" })}</g></g>`);
  const cross = { x: RAM[0] - 24, y: -2.4, w: 48, d: 4.8, r: 1.2 };
  const hooks = [RAM[0] - 22, RAM[0] + 20].map((x) => S(k.slabOf({ x, y: -1.2, w: 2, d: 2.4, r: 0.4 }, LID_REST + CRATE.lid, CROSS_TOP - 2.4 - LID_REST - CRATE.lid, P, 2), { tone: "mid", crease: "none" })).join("");
  out.push(`<g data-ram>${hooks}${S(k.slabOf(cross, CROSS_TOP - 2.4, 2.4, P, 3, 0.4), { tone: "mid" })}${screws([[cross.x + 2.4, 0], [cross.x + cross.w - 2.4, 0]], CROSS_TOP, 0.4)}</g>`);
  out.push(S(k.cylinder(RAM[0], RAM[1], 3.6, GLAND_BOTTOM, ARM_Z[0] - GLAND_BOTTOM, P, 28), { tone: "mid" }));
  out.push(S(k.slabOf(ARM, ARM_Z[0], ARM_Z[1] - ARM_Z[0], P, 3, 0.6), { tone: "mid", inner: L(k.sideSeam(ARM, ARM_Z[0] + 2, P, 3), { tone: "faint" }) }));
  out.push(insetGroove(ARM, ARM_Z[1], 2));
  out.push(screws(k.corners(ARM, 3), ARM_Z[1], 0.45));
  return out.join("");
}

// ---------------------------------------------------------------- 06 ruler
function ruler() {
  const out = [];
  out.push(S(k.slabOf({ x: RULER.x - 4, y: RULER.y - 3, w: RULER.w + 8, d: 11, r: 1 }, 0, 3, P, 3, 0.4), { tone: "mid" }));
  out.push(S(k.slabOf(RULER, 3, RULER_TOP - 3, P, 2, 0.4), { tone: "hi", crease: "lo" }));
  const fy = RULER.y + RULER.d;
  const minor = [];
  const major = [];
  for (let n = 0; n <= 6; n++) {
    const z0 = CRATE_Z + n * STACK_PITCH;
    major.push(onFaceY(fy, [[RULER.x, z0], [RULER.x + 3.6, z0]]));
    if (n < 6) for (let j = 1; j < 4; j++) minor.push(onFaceY(fy, [[RULER.x, z0 + (j * STACK_PITCH) / 4], [RULER.x + 1.8, z0 + (j * STACK_PITCH) / 4]]));
  }
  out.push(L(minor.join(""), { tone: "lo" }), L(major.join(""), { tone: "mid" }));
  // how deep each level is
  for (let n = 0; n < 6; n++) out.push(`${faceY(fy)}<text class="jny-depth" x="${RULER.x + 4.6}" y="${r1(-(CRATE_Z + (n + 0.5) * STACK_PITCH) + 1.4)}" font-size="4.4" text-anchor="middle" data-level="${n}">${n + 1}</text></g>`);
  return out.join("");
}
function confirmationsBoard() {
  const B = BOARD6;
  const out = [];
  const my = B.y + B.d / 2;
  for (const x of [B.x + 14, B.x + B.w - 14]) {
    const foot = { x: x - 6, y: my - 5, w: 12, d: 10, r: 1.2 };
    out.push(S(k.slabOf(foot, 0, 2, P, 3, 0.4), { tone: "mid" }), screws(k.corners(foot, 1.8), 2, 0.4));
    out.push(S(k.slabOf({ x: x - 2, y: my - 1.6, w: 4, d: 3.2, r: 0.5 }, 2, B.z0 - 2, P, 2), { tone: "mid" }));
  }
  out.push(S(k.slabOf(B, B.z0, B.z1 - B.z0, P, 3, 0.5), { tone: "mid" }));
  const fy = B.y + B.d;
  const win = { x0: B.x + 4, x1: B.x + B.w - 4, z0: B.z0 + 4, z1: B.z1 - 13 };
  const l = win.x0 + 5;
  const px = win.x1 - 14; // padlock centre
  const pz = -win.z1 + 17;
  const cells = Array.from({ length: 6 }, (_, i) => `<rect class="jny-cell" data-conf-cell x="${r1(l + i * 8.6)}" y="${-win.z1 + 25}" width="7" height="3.6" rx=".6"/>`).join("");
  out.push(
    `${faceY(fy)}<text class="jny-miner" x="${win.x0}" y="${-B.z1 + 9.2}" font-size="7.4">CONFIRMACIONES</text><path class="jny-void" d="${rectPath(win)}"/><text class="jny-board" data-confs x="${l}" y="${-win.z1 + 19}" font-size="17">0 / 6</text>${cells}<g class="jny-lock"><path data-shackle class="jny-shackle" d="M${px - 4.6} ${pz}v-5a4.6 4.6 0 0 1 9.2 0v5"/><rect x="${px - 7.4}" y="${pz - 1}" width="14.8" height="11.6" rx="1.6"/><circle cx="${px}" cy="${pz + 3.8}" r="1.5"/><path class="jny-keyhole" d="M${px} ${pz + 4}v3.2"/></g><text class="jny-board-note" x="${l}" y="${-win.z0 - 11.4}" font-size="5">PARA BORRARLA HAY QUE</text><text class="jny-board-sub jny-redo" data-redo x="${l}" y="${-win.z0 - 4}" font-size="5.8"></text><path class="iso-line" data-tone="mid" d="${rectPath(win)}"/></g>`,
  );
  out.push(D([[B.x + 1.8, B.z1 - 1.8], [B.x + B.w - 1.8, B.z1 - 1.8], [B.x + 1.8, B.z0 + 1.8], [B.x + B.w - 1.8, B.z0 + 1.8]].map(([x, z]) => at([x, fy, z])), { size: 0.45 }));
  return out.join("");
}
// the winch's spreader bar sits on a block's lid and hangs from two cables
function spreaderSvg(z) {
  const cx = DEST_X + CRATE.w / 2;
  const bar = { x: cx - 34, y: -1.8, w: 68, d: 3.6, r: 0.8 };
  const pads = [cx - 30, cx + 26].map((x) => S(k.slabOf({ x, y: -2.6, w: 4, d: 5.2, r: 0.6 }, z, 2, P, 2, 0.2), { tone: "mid" })).join("");
  const cables = [cx - 24, cx + 24].map((x) => `<path class="jny-cable" d="${k.segment([x, 0, z + 4.6], [x, 0, z + 260], P)}"/>`).join("");
  return `${pads}${cables}${S(k.slabOf(bar, z + 2, 2.6, P, 3, 0.4), { tone: "hi", crease: "lo" })}`;
}
// the same chain, upright, between the couplers of two stacked blocks
function upChainSvg(z0, attr) {
  const x = DEST_X + CRATE.w + 2;
  const from = z0 + 10.5;
  const n = 5;
  const pitch = (STACK_PITCH - 3.4) / (n - 1);
  const half = pitch / 2 + 1.5;
  const links = Array.from({ length: n }, (_, i) => {
    const cz = from + i * pitch;
    const d = k.pathOf(Array.from({ length: 24 }, (_, j) => {
      const a = (j / 24) * Math.PI * 2;
      const u = cz + half * Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.7;
      const v = 1.8 * Math.sin(a);
      return at(i % 2 ? [x, v, u] : [x + v, 0, u]);
    }), true);
    return `<path class="jny-tube" stroke-width="1.9" d="${d}"/><path class="jny-tube jny-tube-in jny-chain" stroke-width="1.15" d="${d}"/>`;
  });
  return `<g class="linked"${attr}>${links.join("")}</g>`;
}
function rulerSlider() {
  const plan = { x: RULER.x - 1.4, y: RULER.y - 1.4, w: RULER.w + 2.8, d: RULER.d + 2.8, r: 0.2 };
  return `<g data-slider>${S(k.slabOf(plan, CRATE_Z + STACK_PITCH - 1.5, 3, P, 2, 0.3), { tone: "hi", crease: "lo", inner: L(k.sideSeam(plan, CRATE_Z + STACK_PITCH, P, 2), { tone: "lo" }) })}</g>`;
}

// ---------------------------------------------------------------- tokens and their journeys
// containers: press, air (drawn over everything), hop (bin), rail, crate (rides with the crate)
const tiles = M.OTHERS.map((rate, id) => ({ id, rate, mine: false, spot: OTHER_SPOTS[id] }));
tiles.push({ id: M.OTHERS.length, rate: 12, mine: true, spot: MINE_SPOT });
const MINE = M.OTHERS.length;
const LIFT = POOL_TOP + 7; // clears the pool's coping

// stage values of the dive, shared with the page script through scene.json
const DIVE = { lift0: 1.05, lift1: 1.16, tip: 1.25, apex: 1.31, deep: 1.46, rest: 1.64 };

// the crane's shift: one trip per token, dearest first. The first trip and the user's are slow
// enough to follow; s values of each trip come out per fee choice.
const SHIFT = [2.16, 2.86];
const TRIP = { over: 0.24, grip: 0.37, up: 0.52, across: 0.76, drop: 0.88 };
const HEAD_HIGH = LIFT + TILE.h; // height of the suction cup while travelling
function tripsFor(rate) {
  const picks = M.queueOf(rate).slice(0, M.BLOCK_SLOTS);
  const weight = picks.map((t, q) => (t.mine ? 3 : q === 0 ? 2.4 : 1));
  const unit = (SHIFT[1] - SHIFT[0]) / weight.reduce((a, b) => a + b, 0);
  let s = SHIFT[0];
  return picks.map((t, q) => {
    const from = s;
    const len = weight[q] * unit;
    s += len;
    const when = Object.fromEntries(Object.entries(TRIP).map(([name, f]) => [name, from + f * len]));
    return { id: t.id, rate: t.rate, mine: t.mine, q, end: s, ...when };
  });
}

function pathsFor(tile, rate) {
  const queue = M.queueOf(rate);
  const q = queue.findIndex((t) => (tile.mine ? t.mine : !t.mine && t.id === tile.id));
  const hop = [tile.spot[0], tile.spot[1], levelOf(tile.mine ? rate : tile.rate)];
  const crate = [crateSlotX(LOAD_X, q), 0, CRATE_Z + CRATE.floor];
  const w = [];
  if (tile.mine) {
    // the platform and the plank carry it; its drop is one move so it enters the water at speed
    w.push({ s: 0.8, p: OUT_TILE, c: "press" }, { s: 0.91, p: [OUT_X, TRACK_Y, TRACK_Z], c: "press" });
    w.push({ s: DIVE.lift0, p: [LIFT_X, TRACK_Y, TRACK_Z], c: "air" }, { s: DIVE.lift1, p: [LIFT_X, TRACK_Y, BOARD_TOP], c: "air" });
    w.push({ s: DIVE.tip, p: [BOARD.x + BOARD.w - TILE.w / 2, TRACK_Y, BOARD_TOP], c: "air" });
    w.push({ s: DIVE.apex, p: [hop[0], hop[1], BOARD_TOP + 9], c: "air" });
    w.push({ s: DIVE.deep, p: [hop[0], hop[1], Math.max(LEVEL_LOW + 0.4, hop[2] - 12)], c: "hop" }, { s: DIVE.rest, p: hop, c: "hop" });
  } else w.push({ s: 0, p: hop, c: "hop" });
  const trip = tripsFor(rate)[q];
  if (trip) {
    w.push({ s: trip.grip, p: hop, c: "hop" }, { s: trip.up, p: [hop[0], hop[1], LIFT], c: "hop" });
    w.push({ s: trip.across, p: [crate[0], 0, LIFT], c: "air" }, { s: trip.drop, p: crate, c: "crate" });
  }
  return { q, w: w.map((x) => ({ s: r4(x.s), p: pt(x.p), c: x.c })) };
}
const journeys = tiles.map((tile) => M.RATES.map((r) => pathsFor(tile, r)));
const picked = (tile) => journeys[tile.id].some((j) => j.q < M.BLOCK_SLOTS);
// the suction cup's own path, on the same waypoints as the token it carries
const crane = M.RATES.map((rate) => {
  const trips = tripsFor(rate);
  const w = [{ s: SHIFT[0], p: pt([...JIB_HOME, HEAD_HIGH]), c: "air", id: -1 }];
  for (const trip of trips) {
    const [x, y] = tiles[trip.id].spot;
    const slot = crateSlotX(LOAD_X, trip.q);
    const add = (s, p, c) => w.push({ s: r4(s), p: pt(p), c, id: trip.id });
    add(trip.over, [x, y, HEAD_HIGH], "air");
    add(trip.grip, [x, y, levelOf(trip.rate) + TILE.h], "hop");
    add(trip.up, [x, y, HEAD_HIGH], "hop");
    add(trip.across, [slot, 0, HEAD_HIGH], "air");
    add(trip.drop, [slot, 0, CRATE_Z + CRATE.floor + TILE.h], "crate");
    add(trip.end, [slot, 0, HEAD_HIGH], "crate");
  }
  // let go of the crate before it rolls away, then go back to the parking place
  const last = w[w.length - 1];
  w.push({ ...last, s: r4(last.s + 0.005), c: "air", id: -1 }, { s: r4(last.s + 0.08), p: w[0].p, c: "air", id: -1 });
  return { w, trips: trips.map((t) => ({ id: t.id, rate: t.rate, mine: t.mine, from: r4(t.over - TRIP.over * ((t.end - t.over) / (1 - TRIP.over))), grip: r4(t.grip), drop: r4(t.drop) })) };
});
const MID = M.RATES.indexOf(12); // others are built at their MEDIA place and shifted live

// one instance of a tile per container, built at a home position and translated live
const instances = [];
function instance(tile, c, home, variant = "") {
  const key = `${tile.id}:${c}${variant}`;
  instances.push({ key, tile: tile.id, c: c + variant, home: pt(home) });
  return `<g data-ti="${key}" style="display:none">${tileSvg(home[0], home[1], home[2], { mine: tile.mine, quiet: c === "hop" && tile.rate < 14, wet: true })}</g>`;
}

// press: the user's token on its way out of the packer
const pressTile = instance(tiles[MINE], "press", OUT_TILE);
// pool: every token at its spot and depth, plus the sunk ones that stay, sorted far to near
const poolItems = [
  ...tiles.map((t) => {
    const z = levelOf(t.rate);
    return { x: t.spot[0], y: t.spot[1], svg: instance(t, "hop", [t.spot[0], t.spot[1], z]) };
  }),
  ...SUNK.map(([x, y, rate]) => ({ x, y, svg: tileSvg(x, y, levelOf(rate), { quiet: true, wet: true }) })),
].sort((a, b) => depth(a.x, a.y) - depth(b.x, b.y));
// the part of a token above the surface is drawn again over the water, clipped at the waterline
const surfacing = tiles.filter(picked).sort((a, b) => depth(...a.spot) - depth(...b.spot));
function aboveWater(tile) {
  const [x, y] = tile.spot;
  const plan = { x: x - TILE.w / 2, y: y - TILE.d / 2, w: TILE.w, d: TILE.d, r: 1.2 };
  const id = `jny-above-${tile.id}`;
  const z = levelOf(tile.rate);
  const clip = k.slabOf(k.insetPlan(plan, -0.3), WATER, 60, P, 3).fill;
  const ringAt = `<g data-waterline="${tile.id}" style="display:none"><path class="jny-ripple" d="${k.planOutline(k.insetPlan(plan, -1.3), WATER, P, 4)}"/></g>`;
  return `${ringAt}<clipPath id="${id}"><path d="${clip}"/></clipPath><g clip-path="url(#${id})"><g data-surf="${tile.id}" style="display:none">${tileSvg(x, y, z, { mine: tile.mine, wet: true })}</g></g>`;
}
// crate
const crateItems = [];
tiles.forEach((t) => {
  if (t.mine) M.RATES.forEach((r, i) => crateItems.push({ x: crateSlotX(LOAD_X, journeys[MINE][i].q), svg: instance(t, "crate", [crateSlotX(LOAD_X, journeys[MINE][i].q), 0, CRATE_Z + CRATE.floor], r) }));
  else if (picked(t)) crateItems.push({ x: crateSlotX(LOAD_X, journeys[t.id][MID].q), svg: instance(t, "crate", [crateSlotX(LOAD_X, journeys[t.id][MID].q), 0, CRATE_Z + CRATE.floor]) });
});
crateItems.sort((a, b) => a.x - b.x);
// air: one free instance per token, drawn last
const airTiles = tiles.filter(picked).map((t) => instance(t, "air", [0, 0, 0])).join("");

// ---------------------------------------------------------------- assemble in painter's order
const mineCrate = crateParts(LOAD_X, CRATE_Z, { label: String(M.HEIGHT), lidOn: false, contents: crateItems.map((i) => i.svg).join("") });
const prev = M.PREV.map((h, i) => crateParts(PREV_X[i], CRATE_Z, { label: String(h), contents: filledTiles(PREV_X[i], CRATE_Z) }));
const stack = M.NEXT.map((h, i) => {
  const z0 = CRATE_Z + (i + 1) * STACK_PITCH;
  const c = crateParts(DEST_X, z0, { label: String(h), contents: filledTiles(DEST_X, z0) });
  const tag = hashTag(DEST_X + CRATE.w - 38, z0, "BLOQUE ANTERIOR", M.NEXT_PREV_HASH[i]);
  return `<g data-stack="${i}" style="display:none">${c.back}${c.front}${tag}${c.lid}</g>${upChainSvg(z0 - STACK_PITCH, ` data-up-chain="${i}" style="display:none"`)}<g data-winch="${i}" style="display:none">${spreaderSvg(z0 + CRATE.h + CRATE.lid)}</g>`;
});

const body = [
  bench(),
  walletCabinet(),
  signingBed(),
  penArm(),
  packer(),
  `<g data-key></g>`,
  newsSvg(),
  craneFrame(),
  track(),
  `<g clip-path="url(#jny-outlet-clip)">${pressTile}</g>`,
  lift(),
  poolBack(),
  poolItems.map((i) => i.svg).join(""),
  poolSurface(),
  poolRim(),
  surfacing.filter((t) => !t.mine).map(aboveWater).join(""),
  springboard(),
  aboveWater(tiles[MINE]),
  `<clipPath id="jny-hook-clip"><rect data-hook-cut x="-2000" y="-2000" width="6000" height="4000"/></clipPath><g clip-path="url(#jny-hook-clip)" data-hook-above></g>`,
  poolFront(),
  rigBack(),
  nodesSvg(true),
  confirmationsBoard(),
  ruler(),
  `<g data-crate>${mineCrate.back}${mineCrate.front}<g data-lid-crate style="display:none">${lidSvg(LOAD_X, CRATE_Z + CRATE.h, true)}</g>${hashTag(LOAD_X + CRATE.w - 38, CRATE_Z, "BLOQUE ANTERIOR", M.PREV_HASH, ' data-tag-new style="display:none"')}</g>`,
  rigFront(),
  [1, 0].map((i) => `${prev[i].back}${prev[i].front}${prev[i].lid}${leftBracket(PREV_X[i], CRATE_Z)}${i === 1 ? chainSvg(PREV_X[1], CRATE_Z, " data-link") + hashTag(PREV_X[1] + 1, CRATE_Z, `HASH DE ${M.HEIGHT - 1}`, M.PREV_HASH, " data-tag-prev") : chainSvg(PREV_X[0], CRATE_Z)}`).join(""),
  rulerSlider(),
  stack.join(""),
  nodesSvg(false),
  `<g data-air>${airTiles}</g><g data-hook-air>${hook("a")}${hook("b")}</g>`,
  craneJib(),
];

// ---------------------------------------------------------------- camera boxes per station
const boxOf = (points) => {
  const flat = points.map(at);
  const xs = flat.map((p) => p[0]);
  const ys = flat.map((p) => p[1]);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return [r1(x), r1(y), r1(Math.max(...xs) - x), r1(Math.max(...ys) - y)];
};
const cube = (x0, y0, z0, x1, y1, z1) => [[x0, y0, z0], [x1, y0, z0], [x0, y1, z0], [x1, y1, z0], [x0, y0, z1], [x1, y0, z1], [x0, y1, z1], [x1, y1, z1]];
const STATIONS = [
  { wide: cube(-52, -38, 0, 62, 38, 72), tall: cube(-50, -36, 0, 54, 24, 72) },
  { wide: cube(92, -18, 0, 210, 48, 58), tall: cube(112, -18, 0, 208, 47, 54) },
  { wide: cube(122, -34, 0, 350, 46, 76), tall: cube(128, -30, 0, 338, 44, 74) },
  { wide: cube(378, -36, 0, 562, 10, 108), tall: cube(384, -36, 4, 556, 8, 106) },
  { wide: cube(652, -38, 0, 944, 50, 40), tall: cube(744, -38, 0, 912, 50, 40) },
  { wide: cube(572, -34, 0, 832, 46, CRATE_Z + 6 * STACK_PITCH + 6), tall: cube(590, -34, 0, 830, 30, CRATE_Z + 6 * STACK_PITCH + 6) },
].map((s) => ({ wide: boxOf(s.wide), tall: boxOf(s.tall) }));

const all = boxOf([...k.boxCorners(BENCH, -BENCH_H - FOOT_H, 0), [DEST_X, 0, RULER_TOP + 10], [0, -38, WALLET.top]]);
const pad = 40;
const VIEW = [all[0] - pad, all[1] - pad, all[2] + 2 * pad, all[3] + 2 * pad].map(r1);

const ax = (v) => pt(k.axisVector(P, v));
const scene = {
  view: VIEW,
  axes: { x: ax([1, 0, 0]), y: ax([0, 1, 0]), z: ax([0, 0, 1]) },
  stations: STATIONS,
  tiles: tiles.map((t) => ({ id: t.id, mine: t.mine, journeys: journeys[t.id].map((j) => j.w), ranks: journeys[t.id].map((j) => j.q + 1) })),
  instances,
  pool: {
    mine: MINE,
    spot: MINE_SPOT,
    water: WATER,
    tile: TILE,
    inner: INNER,
    boardTop: BOARD_TOP,
    trackZ: TRACK_Z,
    fulcrum: pt(at([FULCRUM_X, TRACK_Y, BOARD_TOP]))[0],
    pointer: r1(TILE.h / 2),
    dive: DIVE,
    surf: surfacing.map((t) => ({ id: t.id, top: r1(levelOf(t.rate) + TILE.h) })),
  },
  rates: M.RATES,
  sign: {
    run: SLIP_RUN,
    top: SLIP_TOP,
    home: PEN_HOME,
    lift: PEN_LIFT,
    scrawl: SCRAWL,
    keyhole: pt(at([KEYHOLE[0], KEYHOLE[1] + 2.6, KEYHOLE[2]])),
    // what the wallet shows for each amount and fee: the ends of a real signature
    signatures: Object.fromEntries(M.AMOUNTS.flatMap((a) => M.RATES.map((r) => [`${a}|${r}`, M.signatureOf(a, r).replace(/^(.{6}).*(.{6})$/, "$1…$2")]))),
  },
  lidLift: LID_LIFT,
  crateRun: CRATE_RUN,
  crateHaul: RIG_X - LOAD_X,
  crane: { home: JIB_HOME, jibZ: JIB_Z, slots: M.BLOCK_SLOTS, shifts: crane },
  stackPitch: r1(STACK_PITCH),
  // how far above its place each block starts, so all of them come in from out of view
  stackDrops: M.NEXT.map((_, i) => r1(WINCH_TOP - (i + 1) * STACK_PITCH)),
  linkDrop: 16,
  vsize: M.VSIZE,
  news: { from: NEWS_FROM, height: M.HEIGHT, reach: r1(Math.max(...NODES.map(nodeDistance)) + 6), nodes: NODES.map((n) => r1(nodeDistance(n))) },
  odoLine: r1(ODO_WIN.z1 - ODO_WIN.z0),
  pow: {
    zeros: M.ZEROS,
    reels: REELS,
    reelLine: REEL_LINE,
    win: M.NONCE_WIN,
    lever: LEVER,
    // the first three nonces and the winner stop on the reels; the rest only flash past
    stops: [0, 1, 2, M.NONCE_WIN].map((n) => ({ n, h: M.hashOf(n) })),
    blur: Array.from({ length: 24 }, (_, i) => M.hashOf(Math.round(3 * (M.NONCE_WIN / 3) ** ((i + 0.5) / 24)))),
  },
};
if (scene.pow.stops.filter((t) => M.validOf(t.n)).length !== 1) throw new Error("only the winning nonce may be valid");

// ---------------------------------------------------------------- styles (scoped to .jny)
const CSS = `
.jny.iso{--anatomy-paper:#0b0c0f;--anatomy-face:#7a4306;--anatomy-top:#1b1e25;
--anatomy-shade-0:#0e1014;--anatomy-shade-1:#121419;--anatomy-shade-2:#15181e;--anatomy-shade-3:#191c23;
--anatomy-lit:#ffb85c;--anatomy-lit-top:#f7931a;--anatomy-lit-shade:#b8650c;
--anatomy-hi:#e4e2dc;--anatomy-mid:#6c707b;--anatomy-lo:#3b3f48;--anatomy-faint:#262a32;
--anatomy-halo:#000;--anatomy-halo-opacity:.85;--anatomy-dot:#e4e2dc;
--anatomy-mono:var(--font-data),ui-monospace,monospace}
.jny[data-diorama]{position:absolute;inset:0}
.jny .away{display:none}.jny .iso-svg{position:absolute;top:0;left:0;width:100%;height:100%;transform-origin:0 0;overflow:visible}
.jny .iso-solid[data-lit]>.iso-shade[data-shade="0"]{fill:#8f4e08}
.jny .iso-solid[data-lit]>.iso-shade[data-shade="1"]{fill:#a95c0a}
.jny .iso-solid[data-lit]>.iso-shade[data-shade="2"]{fill:#c06a0d}
.jny .iso-solid[data-lit]>.iso-shade[data-shade="3"]{fill:#d27610}
.jny [data-mine]{filter:drop-shadow(0 0 3px rgba(247,147,26,.55))}
.jny .jny-amount{fill:#2a1704;font-family:var(--anatomy-mono);font-weight:700;letter-spacing:-.02em}
.jny .jny-slip{fill:#4a4c53;font-family:var(--anatomy-mono);letter-spacing:.02em}
.jny .jny-slip-amt{fill:#1d1f24;font-weight:700}
.jny .jny-engrave{fill:var(--anatomy-mid);font-weight:700}
.jny .jny-height{fill:var(--anatomy-hi);font-weight:500}
.jny .jny-void{fill:#060709;stroke:none}
.jny .jny-paper>.iso-top{fill:#d8d5cb}.jny .jny-paper>.iso-shade{fill:#9e9b92}
.jny .jny-ink{fill:none;stroke:#d2600a;stroke-width:2.2px;stroke-linecap:round;stroke-linejoin:round}
.jny .jny-sign-line{fill:none;stroke:#6d6b64;stroke-width:1px}
.jny .jny-nib{fill:#c9ccd4;stroke:#0b0c0f;stroke-width:1px}
.jny .jny-key{fill:#dcd9d0;fill-rule:evenodd;stroke:#0b0c0f;stroke-width:1px}.jny .jny-key-back{fill:#7d7a72}
.jny .jny-key-shaft{fill:none;stroke:#b8b5ab;stroke-width:2;vector-effect:none;stroke-linecap:butt}
.jny .jny-holes circle{fill:#050608;opacity:.9}
.jny .jny-glass{fill:#fff;opacity:.04;stroke:none}
.jny .jny-lining{fill:#101b33;stroke:none}.jny .jny-lining-floor{fill:#15264a}.jny .jny-lining-side{fill:#0d162b}
.jny .jny-grid{fill:none;stroke:#5b8cff;stroke-opacity:.13;stroke-width:.8px}
.jny .jny-band{fill:#5b8cff;fill-opacity:.2;stroke:none}
.jny .jny-water{fill:#5b8cff;fill-opacity:.13;stroke:none}.jny .jny-water-side{fill-opacity:.2}
.jny .jny-surface{fill:#7fa8ff;fill-opacity:.2;stroke:#a9c4ff;stroke-opacity:.55;stroke-width:1px}
.jny .jny-waterline{fill:none;stroke:#a9c4ff;stroke-opacity:.8;stroke-width:1.3px}
.jny .jny-waves{fill:none;stroke:#c3d6ff;stroke-opacity:.3;stroke-width:1px;stroke-linecap:round}
.jny .jny-ripple{fill:none;stroke:#c3d6ff;stroke-opacity:.6;stroke-width:1px}
.jny .jny-wet>.iso-top{fill:#5d6575}.jny .jny-wet>.iso-shade[data-shade="0"]{fill:#252a35}.jny .jny-wet>.iso-shade[data-shade="1"]{fill:#2d333f}
.jny .jny-wet>.iso-shade[data-shade="2"]{fill:#363d4b}.jny .jny-wet>.iso-shade[data-shade="3"]{fill:#414958}
.jny .jny-drop{fill:#c3d6ff;stroke:none}
.jny .jny-tube{fill:none;stroke:#0b0c0f;stroke-linecap:round;stroke-linejoin:round;vector-effect:none}
.jny .jny-tube-in{stroke:#b9bcc4}
.jny .jny-depth{fill:#dfe7fb;font-family:var(--anatomy-mono);font-weight:500}
.jny .jny-depth.on{fill:#ffb85c;font-weight:700}
.jny .jny-depth-unit{fill:#93a5cf}
.jny .jny-pointer{fill:#f7931a;stroke:none}
.jny .jny-cable{fill:none;stroke:#b9bcc4;stroke-width:1.4px}
.jny .jny-miner{fill:#f7931a;font-family:var(--anatomy-mono);font-weight:700;letter-spacing:.08em}
.jny .jny-miner-sub{fill:#8b8f9c;font-family:var(--anatomy-mono);letter-spacing:.04em}
.jny .jny-board{fill:var(--anatomy-hi);font-family:var(--anatomy-mono);font-weight:700}
.jny .jny-board.mine{fill:#ffb85c}
.jny .jny-board-sub{fill:var(--anatomy-hi);font-family:var(--anatomy-mono);font-weight:500}
.jny .jny-cell{fill:#1b1e25;stroke:#3b3f48;stroke-width:1px}.jny .jny-cell.on{fill:#8b93a5}.jny .jny-cell.mine{fill:#f7931a}
.jny .jny-chain{stroke:#c9ccd4}.jny .linked .jny-chain{stroke:#7df0ae}
.jny .jny-tag-title{fill:#8b8f9c;font-family:var(--anatomy-mono)}
.jny .jny-tag{fill:var(--anatomy-hi);font-family:var(--anatomy-mono);font-weight:700}.jny .linked .jny-tag{fill:#3ddc84}
.jny .jny-screen{fill:#060709;stroke:#3b3f48;stroke-width:1px}.jny .on .jny-screen{fill:#0c2a1b;stroke:#3ddc84}
.jny .jny-node-label{fill:#8b8f9c;font-family:var(--anatomy-mono)}
.jny .jny-node-height{fill:#c9c8c2;font-family:var(--anatomy-mono);font-weight:700}.jny .on .jny-node-height{fill:#3ddc84}
.jny .jny-check{fill:none;stroke:#3ddc84;stroke-width:1.6px;opacity:0}.jny .on .jny-check{opacity:1}
.jny .jny-led{fill:#3b3f48}.jny .on .jny-led{fill:#3ddc84}
.jny .jny-news{fill:none;stroke:#3ddc84;stroke-width:2px}
.jny .jny-board.won,.jny .jny-redo.won{fill:#3ddc84}
.jny .jny-board-note{fill:#8b8f9c;font-family:var(--anatomy-mono)}
.jny .jny-redo{font-weight:700}
.jny .jny-lock rect{fill:#f7931a}.jny .jny-lock circle{fill:#0b0c0f}.jny .jny-keyhole{fill:none;stroke:#0b0c0f;stroke-width:1.4;vector-effect:none}
.jny .jny-shackle{fill:none;stroke:#c9ccd4;stroke-width:2.2;vector-effect:none}
.jny .jny-lock.won rect{fill:#3ddc84}
.jny .jny-cell.safe{fill:#3ddc84}
.jny .jny-digits text{fill:var(--anatomy-hi);font-family:var(--anatomy-mono);font-weight:500}
.jny .jny-lcd{fill:var(--anatomy-hi);font-family:var(--anatomy-mono);letter-spacing:.02em}
.jny .jny-count{fill:var(--anatomy-hi);font-family:var(--anatomy-mono);font-weight:700}
.jny .jny-rig-label{fill:#8b8f9c;font-family:var(--anatomy-mono);font-weight:500;letter-spacing:.06em}
.jny .jny-drum{fill:#dcd9d0;stroke:none}.jny .jny-drum-shade{fill:#0b0c0f;fill-opacity:.42;stroke:none}
.jny .jny-reels text{fill:#1d1f24;font-family:var(--anatomy-mono);font-weight:700}.jny .jny-reels .zero{fill:#d2700a}
.jny .jny-reels.won .zero{fill:#12874a}
.jny .jny-reel-bars{fill:none;stroke:#0b0c0f;stroke-width:2.4px}
.jny .jny-payline{fill:#f7931a;stroke:none}
.jny .jny-bulb{fill:#3a2a14;stroke:#6c4a1c;stroke-width:1px}.jny .jny-bulb.on{fill:#ffb85c;stroke:#f7931a}.jny .won .jny-bulb.on{fill:#7df0ae;stroke:#3ddc84}
.jny .jny-zero-label{fill:#8b8f9c;font-family:var(--anatomy-mono)}
.jny .jny-zero{fill:var(--anatomy-hi);font-family:var(--anatomy-mono);font-weight:700}.jny .jny-zero.won,.jny .jny-lcd.won{fill:#3ddc84}
.jny .jny-ball .iso-fill{fill:#8a877f}.jny .jny-ball .iso-shade[data-shade="0"]{fill:#8a877f}.jny .jny-ball .iso-shade[data-shade="1"]{fill:#a19e95}.jny .jny-ball .iso-shade[data-shade="2"]{fill:#b8b5ab}.jny .jny-ball .iso-shade[data-shade="3"]{fill:#cfccc2}.jny .jny-ball .iso-top{fill:#e4e2dc}
`;

// mark the user's token instances so the glow and the lit tone stay on them alone
const markMine = (html) => html.replace(new RegExp(`data-(ti="${MINE}:|surf="${MINE}")`, "g"), "data-mine data-$1");
const svg = k.figureSvg({
  width: VIEW[2],
  height: VIEW[3],
  label: "Diorama isométrico: un banco de trabajo con seis estaciones por las que viaja tu transacción, la ficha naranja: wallet que firma el pago con una pluma, piscina del mempool donde cada ficha flota según su comisión, grúa del minero que saca primero las que más pagan y llena la caja del bloque, máquina tragamonedas de la prueba de trabajo, cadena de bloques rodeada de nodos que la verifican y pila de bloques encadenados con su contador de confirmaciones.",
  body: `<defs>${signClips()}</defs>${markMine(body.join(""))}`,
  className: "jny-svg",
}).replace(`viewBox="0 0 ${VIEW[2]} ${VIEW[3]}"`, `viewBox="${VIEW.join(" ")}" preserveAspectRatio="none"`);

// The page moves the whole drawing as one layer, so a stroke can't keep a constant width on screen
// by itself (that would lay out every path again on each frame). Widths are in world units instead,
// times --pen, which the page sets once per screen size.
const inWorldUnits = (css) =>
  css
    .replace(/\.iso-svg path,\.iso-svg circle\{vector-effect:non-scaling-stroke\}/, ".iso-svg{stroke-width:calc(1px*var(--pen,.4))}")
    .replace(/--anatomy-weight:([\d.]+)px/g, "--anatomy-weight:calc($1px*var(--pen,.4))")
    .replace(/\{[^{}]*\}/g, (rule) => (rule.includes("vector-effect:none") ? rule : rule.replace(/stroke-width:([\d.]+)(?:px)?(?=[;}])/g, "stroke-width:calc($1px*var(--pen,.4))")));

// "L12.3 4.5L12.8 4.1" -> "l.5-.4": the same polylines in about half the bytes. Steps are taken
// between rounded points, so nothing drifts.
const n10 = (v) => {
  const s = (Math.abs(v) / 10).toString().replace(/^0\./, ".");
  return v < 0 ? `-${s}` : s;
};
const pair = (x, y) => n10(x) + (y < 0 ? "" : " ") + n10(y);
const compactPath = (d) => {
  if (!/^(?:[ML]-?\d+(?:\.\d)? -?\d+(?:\.\d)?|Z)+$/.test(d)) return d;
  let [x, y, sx, sy, out, last] = [0, 0, 0, 0, "", ""];
  for (const [, op, a, b] of d.matchAll(/([MLZ])(?:(-?[\d.]+) (-?[\d.]+))?/g)) {
    if (op === "Z") {
      out += "z";
      [x, y, last] = [sx, sy, "z"];
      continue;
    }
    const [nx, ny] = [Math.round(a * 10), Math.round(b * 10)];
    if (op === "M") {
      out += `M${pair(nx, ny)}`;
      [sx, sy] = [nx, ny];
    } else {
      const step = pair(nx - x, ny - y);
      out += last === "l" ? (step[0] === "-" ? step : ` ${step}`) : `l${step}`;
    }
    [x, y, last] = [nx, ny, op === "M" ? "M" : "l"];
  }
  return out;
};

const fragment = `<div class="jny iso" data-theme="dark" data-diorama><style>${inWorldUnits(k.ISO_CSS.replace(/\.iso\b(?![-\w])/g, ".jny.iso") + CSS)}</style>${svg.replace(/ d="([^"]*)"/g, (_, d) => ` d="${compactPath(d)}"`)}</div>`;
mkdirSync(OUT, { recursive: true });
writeFileSync(join(OUT, "diorama.html"), fragment);
writeFileSync(join(OUT, "scene.json"), JSON.stringify(scene));
console.log("wrote out/diorama.html", (fragment.length / 1024).toFixed(1) + " KB", "· out/scene.json", (JSON.stringify(scene).length / 1024).toFixed(1) + " KB", "·", instances.length, "token instances");

if (previewAt > -1) {
  const file = resolve(process.argv[previewAt + 1] || join(OUT, "preview.html"));
  const page = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Diorama del viaje</title><link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;700&display=swap" rel="stylesheet"><style>html,body{margin:0;background:#0b0c0f;height:100%}.stage{position:relative;width:100vw;height:100vh;overflow:hidden}.jny{position:absolute;inset:0}[data-ti$=":hop"]{display:inline!important}</style></head><body><div class="stage">${fragment}</div></body></html>`;
  writeFileSync(file, page);
  console.log("wrote", file);
}
