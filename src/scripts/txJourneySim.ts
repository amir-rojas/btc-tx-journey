/**
 * Scroll-driven transaction journey, drawn as an isometric workbench diorama.
 *
 * The scene is built once by `src/figures/journey/build.mjs` (an SVG inlined into
 * ViajeBtc.astro, plus `scene.json` with the camera boxes, axis vectors and every token's
 * waypoints). This module only maps scroll progress to a stage value `s` in [0, 6] and
 * writes transforms and text on prebuilt refs; nothing is rebuilt per frame.
 *
 *   s 0..1 FIRMA · 1..2 MEMPOOL · 2..3 SELECCIÓN · 3..4 PROOF OF WORK · 4..5 BLOQUE · 5..6 CONFIRMACIONES
 */

import scene from '../figures/journey/out/scene.json';
import { BEATS, COVER_BEATS, stageOf } from '../data/timeline';
import { chime, isSoundEnabled, primeAudio, setSoundEnabled, tick } from './txSound';

type Vec = [number, number];
type Box = [number, number, number, number];
type Waypoint = { s: number; p: number[]; c: string };
type CraneWaypoint = Waypoint & { id: number };

/** Text and colour of the state lamp in each stage. */
const STATUS: [string, string][] = [
	['Firmando', 'info'],
	['En mempool', 'info'],
	['Seleccionada', 'info'],
	['Minando', 'tx'],
	['En bloque', 'tx'],
	['Confirmada', 'valid'],
];

const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
const sm = (a: number, b: number, x: number) => {
	const t = clamp((x - a) / (b - a), 0, 1);
	return t * t * (3 - 2 * t);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const io = (s: number, a: number, b: number, c: number, d: number) => sm(a, b, s) * (1 - sm(c, d, s));
const f2 = (v: number) => (Math.round(v * 100) / 100).toString();

/** Screen offset (viewBox units) of a world displacement. */
const AX = scene.axes as { x: Vec; y: Vec; z: Vec };
const screenOf = (dx: number, dy: number, dz: number): Vec => [
	AX.x[0] * dx + AX.y[0] * dy + AX.z[0] * dz,
	AX.x[1] * dx + AX.y[1] * dy + AX.z[1] * dz,
];

/** Writes an attribute only when its text changes, so idle frames touch nothing. */
function writer() {
	const last = new WeakMap<Element, Map<string, string>>();
	return (el: Element | null | undefined, name: string, value: string) => {
		if (!el) return;
		let m = last.get(el);
		if (!m) last.set(el, (m = new Map()));
		if (m.get(name) === value) return;
		m.set(name, value);
		if (name === 'text') el.textContent = value;
		else if (name.startsWith('style.')) (el as HTMLElement | SVGElement).style.setProperty(name.slice(6), value);
		else el.setAttribute(name, value);
	};
}

export function init(): void {
	const sim = document.querySelector<HTMLElement>('[data-journey]');
	const stage = sim?.querySelector<HTMLElement>('[data-stage]');
	const diorama = stage?.querySelector<HTMLElement>('[data-diorama]');
	const svg = diorama?.querySelector('svg');
	const hero = sim?.querySelector<HTMLElement>('[data-hero]');
	const heroView = hero?.querySelector<HTMLElement>('[data-hero-view]');
	if (!sim || !stage || !svg || !hero || !heroView) return;

	const panel = stage.querySelector<HTMLElement>('[data-panel]');
	const stageView = stage.querySelector<HTMLElement>('[data-stage-view]');
	const statusEl = stage.querySelector<HTMLElement>('[data-status]');
	const steps = [...stage.querySelectorAll<HTMLElement>('[data-step]')];
	const rails = steps.map((el) => el.querySelector('.rail'));
	if (!panel || !stageView) return;

	const set = writer();
	const q = <T extends Element = SVGGElement>(sel: string) => svg.querySelector<T>(sel);
	const qa = <T extends Element = SVGGElement>(sel: string) => [...svg.querySelectorAll<T>(sel)];
	const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

	// ---- refs ----
	const instEl = new Map<string, SVGGElement>();
	const instHome = new Map<string, number[]>();
	for (const inst of scene.instances) {
		const el = q(`[data-ti="${inst.key}"]`);
		if (el) instEl.set(inst.key, el);
		instHome.set(inst.key, inst.home);
	}
	const shown = new Map<number, string>();
	// 01 wallet and pen
	const sign = scene.sign;
	const slip = q('[data-slip]');
	const slipFee = q<SVGTextElement>('[data-slip-fee]');
	const inkEl = q('[data-ink]');
	const penArmEl = q('[data-pen-arm]');
	const penEl = q('[data-pen]');
	const penLiftEls = qa('[data-pen-lift]');
	const keyEl = q('[data-key]');
	const keyText = q<SVGTextElement>('[data-key-text]');
	const sigText = q<SVGTextElement>('[data-sig-text]');
	const sigState = q<SVGTextElement>('[data-sig-state]');
	const sigCheck = q('[data-sig-check]');
	const packerLed = q('[data-packer-led]')?.parentElement;
	const tagNew = q('[data-tag-new]');
	const tagPrev = q('[data-tag-prev]');
	const nodeEls = scene.news.nodes.map((_, i) => q(`[data-node="${i}"]`));
	const nodeHeights = nodeEls.map((el) => el?.querySelector('[data-node-height]'));
	const newsEls = qa('[data-news]');
	const wheels = qa('[data-wheel]');
	const hashText = q<SVGTextElement>('[data-hash]');
	const reelsEl = q('[data-reels]');
	const reelEls = qa('[data-reel]');
	const zerosEl = q<SVGTextElement>('[data-zeros]');
	const bulbsEl = q('[data-bulbs]');
	const bulbEls = bulbsEl ? [...bulbsEl.children] : [];
	const leverEls = qa('[data-lever]');
	const leverBall = q('[data-lever-ball]');
	const ramEls = qa('[data-ram]');
	const lidHang = q('[data-lid-hang]');
	const lidCrate = q('[data-lid-crate]');
	const crate = q('[data-crate]');
	const link = q('[data-link]');
	const stacks = qa('[data-stack]');
	const slider = q('[data-slider]');
	const upChains = qa('[data-up-chain]');
	const winches = qa('[data-winch]');
	const confCells = qa('[data-conf-cell]');
	const levelEls = qa('[data-level]');
	const redoEl = q<SVGTextElement>('[data-redo]');
	const lockEl = q('.jny-lock');
	const shackleEl = q('[data-shackle]');
	const confs = q<SVGTextElement>('[data-confs]');
	const amountEls = qa<SVGTextElement>('[data-amount]');
	const amountBtcEls = qa<SVGTextElement>('[data-amount-btc]');

	const NS = 'http://www.w3.org/2000/svg';

	// 02 pool
	const pool = scene.pool;
	const surfEl = new Map(pool.surf.map((o) => [o.id, q(`[data-surf="${o.id}"]`)]));
	const waterlineEl = new Map(pool.surf.map((o) => [o.id, q(`[data-waterline="${o.id}"]`)]));
	const liftEl = q('[data-lift]');
	const boardEl = q('[data-board]');
	const wavesEl = q('[data-waves]');
	const splashEl = q('[data-splash]');
	const pointerEl = q('[data-depth-pointer]');
	const depthEls = qa('[data-depth]');
	const rippleEls = [0, 1, 2].map(() => document.createElementNS(NS, 'path'));
	rippleEls.forEach((el) => el.setAttribute('class', 'jny-ripple'));
	const dropEls = Array.from({ length: 10 }, () => document.createElementNS(NS, 'circle'));
	dropEls.forEach((el) => el.setAttribute('class', 'jny-drop'));
	splashEl?.append(...rippleEls, ...dropEls);

	// 03 crane
	const crane = scene.crane;
	const jibEl = q('[data-jib]');
	const trolleyEl = q('[data-trolley]');
	const hookA = q('[data-hook="a"]');
	const hookB = q('[data-hook="b"]');
	const hookAir = q('[data-hook-air]');
	const hookAbove = q('[data-hook-above]');
	const hookCut = q<SVGRectElement>('[data-hook-cut]');
	const boardFee = q<SVGTextElement>('[data-board-fee]');
	const boardCount = q<SVGTextElement>('[data-board-count]');
	const cellEls = qa('[data-cell]');

	// ---- choices from the hero: its radio buttons are the only place where they are kept ----
	const order = hero.querySelector<HTMLFormElement>('[data-order]');
	let monto = 0.005;
	let fee = 12;
	const applyChoices = () => {
		const picked = order && new FormData(order);
		monto = Number(picked?.get('monto') ?? monto);
		fee = Number(picked?.get('fee') ?? fee);
		const a = monto.toFixed(3);
		amountEls.forEach((el) => (el.textContent = a));
		amountBtcEls.forEach((el) => (el.textContent = `${a} BTC`));
		document.querySelectorAll('[data-fact="monto"]').forEach((el) => (el.textContent = `${a} BTC`));
		document.querySelectorAll('[data-fact="comision"]').forEach((el) => (el.textContent = `${(fee * scene.vsize).toLocaleString('en-US')} sat`));
		if (slipFee) slipFee.textContent = `COMISIÓN ${fee} sat/vB`;
		depthEls.forEach((el) => el.classList.toggle('on', Number((el as SVGElement).dataset.depth) === fee));
		wake();
	};

	// ---- layout: the page leaves two gaps, one in the cover and one in the stage, and the camera fills them ----
	let W = 0;
	let H = 0;
	let MOB = false;
	let safe = { x: 0, y: 0, w: 1, h: 1 };
	/** The gap the cover leaves for the wallet, and how much scroll the cover takes. */
	let cover = { x: 0, y: 0, w: 1, h: 1 };
	let coverLen = 1;
	/** Scroll position of the track and its length without the cover, in pixels. */
	let trackTop = 0;
	let trackLen = 1;
	/** Scale the drawing is laid out at. The camera only ever shrinks it, so it stays sharp. */
	let drawn = 0;
	const measure = () => {
		const r = stage.getBoundingClientRect();
		W = r.width;
		H = r.height;
		// portrait tablets (<900px) also use the phone framing, as the canvas version did
		MOB = W < 700 || (W < 900 && H > W);
		const view = stageView.getBoundingClientRect();
		safe = { x: view.left - r.left, y: view.top - r.top, w: view.width, h: view.height };
		const home = hero.getBoundingClientRect();
		const gap = heroView.getBoundingClientRect();
		cover = { x: gap.left - home.left, y: gap.top - home.top, w: gap.width, h: gap.height };
		coverLen = home.height;
		trackTop = sim.offsetTop;
		trackLen = Math.max(1, sim.clientHeight - window.innerHeight - coverLen);
		layOut();
		wake();
	};

	// ---- motion state ----
	/*
	 * The playhead. The scroll says how far to go; the animation gets there at its own rhythm, so a
	 * hard flick of the wheel never turns the machines into a blur. The page itself is never held back.
	 * When the scroll gets too far ahead the picture fades and opens again next to the destination,
	 * like a cut in a film. Everything here is in beats (see data/timeline.ts) and seconds.
	 */
	const TOP_SPEED = 0.95;
	const CUT_BEYOND = 2;
	const CUT_LEAD = 0.3;
	const FADE_OUT = 0.14;
	const FADE_IN = 0.28;
	/** Longest the picture stays dark if the scroll doesn't settle. */
	const DARK_MAX = 0.5;
	let beat = NaN;
	/** False while the browser may still be putting the scroll where the reader left it. */
	let arrived = false;
	let pace = 0;
	let lastGoal = NaN;
	let goalPace = 0;
	let cutting = false;
	let light = 1;
	let dark = 0;

	/** Moves the playhead towards `goal`. Returns true when it jumped instead of playing. */
	const play = (goal: number, dt: number, still: boolean): boolean => {
		if (still || !arrived || Number.isNaN(beat)) {
			[beat, pace, lastGoal, goalPace, cutting, light] = [goal, 0, goal, 0, false, 1];
			return true;
		}
		goalPace += ((goal - lastGoal) / dt - goalPace) * (1 - Math.exp(-dt / 0.08));
		lastGoal = goal;
		// a critically damped follow with a speed limit: it starts and lands softly
		const wanted = clamp((goal - beat) / 0.2, -TOP_SPEED, TOP_SPEED);
		pace += (wanted - pace) * (1 - Math.exp(-dt / 0.05));
		beat += pace * dt;
		if (Math.abs(goal - beat) < 2e-4 && Math.abs(pace) < 2e-3) [beat, pace] = [goal, 0];

		if (Math.abs(goal - beat) > CUT_BEYOND) cutting = true;
		if (!cutting) {
			light = Math.min(1, light + dt / FADE_IN);
			return false;
		}
		light = Math.max(0, light - dt / FADE_OUT);
		dark = light > 0 ? 0 : dark + dt;
		if (light > 0 || (Math.abs(goalPace) > 1.5 && dark < DARK_MAX)) return false;
		const way = Math.sign(goal - beat);
		[beat, pace, cutting] = [goal - way * CUT_LEAD, way * TOP_SPEED, false];
		return true;
	};
	let lastStep = -1;
	let confsBefore = 0;
	let lastT = 0;
	let raf = 0;
	let visible = false;

	const progress = () => clamp((window.scrollY - trackTop - coverLen) / trackLen, 0, 1);
	/** 0 on the cover, 1 once it has scrolled away. */
	const uncovered = () => clamp((window.scrollY - trackTop) / coverLen, 0, 1);

	// one token: where it is (container + world position) at stage s
	const place = <T extends Waypoint>(w: T[], s: number): T => {
		if (s <= w[0].s) return w[0];
		for (let j = 0; j < w.length - 1; j++) {
			const a = w[j];
			const b = w[j + 1];
			if (s < b.s) {
				const u = sm(a.s, b.s, s);
				return { ...b, p: [lerp(a.p[0], b.p[0], u), lerp(a.p[1], b.p[1], u), lerp(a.p[2], b.p[2], u)] };
			}
		}
		return w[w.length - 1];
	};

	const rateIndex = () => Math.max(0, scene.rates.indexOf(fee));

	let bobTime = 0;
	let mineZ = 0;
	let wasUnder = false;
	const keyShaft = document.createElementNS(NS, 'path');
	const keyBack = document.createElementNS(NS, 'path');
	const keyFront = document.createElementNS(NS, 'path');
	keyShaft.setAttribute('class', 'jny-key-shaft');
	keyBack.setAttribute('class', 'jny-key jny-key-back');
	keyFront.setAttribute('class', 'jny-key');
	keyEl?.append(keyShaft, keyBack, keyFront);
	/** The key sticks out of the lock along +y; its flat bow turns with it. */
	const drawKey = (turn: number) => {
		const a = (1 - turn) * (Math.PI / 2);
		const point = (out: number, across: number, thick: number) => {
			const [x, y] = screenOf(across * Math.cos(a) - thick * Math.sin(a), out, across * Math.sin(a) + thick * Math.cos(a));
			return `${f2(sign.keyhole[0] + x)} ${f2(sign.keyhole[1] + y)}`;
		};
		const circle = (r: number, thick: number) =>
			Array.from({ length: 28 }, (_, i) => `${i ? 'L' : 'M'}${point(13 + r * Math.cos((i * Math.PI) / 14), r * Math.sin((i * Math.PI) / 14), thick)}`).join('') + 'Z';
		set(keyShaft, 'd', `M${point(0, 0, 0)}L${point(8.6, 0, 0)}`);
		set(keyBack, 'd', circle(5.4, -0.8) + circle(2.6, -0.8));
		set(keyFront, 'd', circle(5.4, 0.4) + circle(2.6, 0.4));
	};

	// the pen moves at an even speed, so the route is measured by length
	const scrawl = sign.scrawl as Vec[];
	const along = scrawl.reduce<number[]>((sum, p, i) => [...sum, i ? sum[i - 1] + Math.hypot(p[0] - scrawl[i - 1][0], p[1] - scrawl[i - 1][1]) : 0], []);
	const scrawlAt = (u: number): { p: Vec; i: number } => {
		const want = clamp(u, 0, 1) * along[along.length - 1];
		const i = Math.max(1, along.findIndex((v) => v >= want));
		const t = (want - along[i - 1]) / (along[i] - along[i - 1] || 1);
		return { p: [lerp(scrawl[i - 1][0], scrawl[i][0], t), lerp(scrawl[i - 1][1], scrawl[i][1], t)], i };
	};
	const VALID_AT = 0.66;
	let wroteBefore = 0;
	let validBefore = false;
	/** 01: the key unlocks the wallet, the pen signs, the wallet checks it and the slip is packed. */
	const drawSigning = (s: number) => {
		const turn = sm(0.06, 0.16, s);
		drawKey(turn);
		const open = turn >= 1;
		set(keyText, 'text', open ? '••••••••••' : 'BLOQUEADA');
		keyText?.classList.toggle('mine', open);

		const wrote = clamp((s - 0.24) / 0.34, 0, 1);
		const { p, i } = scrawlAt(wrote);
		const come = sm(0.15, 0.22, s);
		const leave = sm(0.6, 0.67, s);
		const there = come * (1 - leave);
		const px = lerp(sign.home[0], p[0], there);
		const py = lerp(sign.home[1], p[1], there);
		const [ax, ay] = screenOf(px - sign.home[0], 0, 0);
		set(penArmEl, 'transform', `translate(${f2(ax)} ${f2(ay)})`);
		const [qx, qy] = screenOf(px - sign.home[0], py - sign.home[1], 0);
		set(penEl, 'transform', `translate(${f2(qx)} ${f2(qy)})`);
		const up = sign.lift * (1 - sm(0.21, 0.24, s) * (1 - sm(0.58, 0.6, s)));
		penLiftEls.forEach((el) => translateZ(el, up));
		const ink = wrote > 0 ? [...scrawl.slice(0, i), p] : [];
		set(inkEl, 'd', ink.map(([x, y], j) => `${j ? 'L' : 'M'}${screenOf(x, y, sign.top).map(f2).join(' ')}`).join(''));
		// scratch of the nib while it writes
		const stroke = Math.floor(wrote * 9);
		if (stroke > wroteBefore && s < 1) tick(1500 + (stroke % 3) * 160, 0.03, 0.01);
		wroteBefore = stroke;

		// the signature shows as it is written, and is checked once it is whole
		const code = (sign.signatures as Record<string, string>)[`${monto}|${fee}`] ?? '';
		const valid = s >= VALID_AT;
		set(sigText, 'text', wrote > 0 ? code.slice(0, Math.max(1, Math.round(code.length * wrote))) : '—');
		set(sigState, 'text', valid ? 'VÁLIDA' : wrote > 0 ? 'FIRMANDO…' : 'SIN FIRMAR');
		for (const el of [sigText, sigState]) el?.classList.toggle('won', valid);
		sigCheck?.classList.toggle('on', valid);
		if (valid && !validBefore && s < 1) tick(990, 0.12, 0.04);
		validBefore = valid;

		const [sx, sy] = screenOf(sign.run * sm(0.7, 0.82, s), 0, 0);
		set(slip, 'transform', `translate(${f2(sx)} ${f2(sy)})`);
		packerLed?.classList.toggle('on', s >= 0.82);
	};

	const drawTokens = (s: number, calm: boolean) => {
		const ri = rateIndex();
		const gripAt = new Map(crane.shifts[ri].trips.map((trip) => [trip.id, trip.grip]));
		for (const t of scene.tiles) {
			const { c, p } = place(t.journeys[ri] as Waypoint[], s);
			const key = `${t.id}:${c}${t.mine && c === 'crate' ? fee : ''}`;
			const prev = shown.get(t.id);
			if (prev !== key) {
				if (prev) set(instEl.get(prev), 'style.display', 'none');
				set(instEl.get(key), 'style.display', 'inline');
				shown.set(t.id, key);
			}
			const home = instHome.get(key) ?? [0, 0, 0];
			const floating = c === 'hop';
			// a slow bob, each token on its own beat; it fades in so the dive and the exit stay exact
			const settled = t.mine ? sm(pool.dive.deep, pool.dive.rest, s) : 1;
			// and it dies out just before the crane takes hold
			const grip = gripAt.get(t.id) ?? 9;
			const loose = 1 - sm(grip - 0.02, grip - 0.004, s);
			const bob = floating && !calm ? 0.45 * settled * loose * Math.sin(bobTime * 1.5 + t.id * 1.7) : 0;
			const z = p[2] + bob;
			const [dx, dy] = screenOf(p[0] - home[0], p[1] - home[1], z - home[2]);
			const move = `translate(${f2(dx)} ${f2(dy)})`;
			set(instEl.get(key), 'transform', move);
			const surf = surfEl.get(t.id);
			if (surf) {
				const out = floating && z + pool.tile.h > pool.water;
				set(surf, 'style.display', out ? 'inline' : 'none');
				set(surf, 'transform', move);
				set(waterlineEl.get(t.id), 'style.display', out && z < pool.water ? 'inline' : 'none');
			}
			if (t.mine) mineZ = z;
		}
	};

	const translateZ = (el: Element | null | undefined, dz: number) => {
		const [x, y] = screenOf(0, 0, dz);
		set(el, 'transform', `translate(${f2(x)} ${f2(y)})`);
	};

	/** The pool's moving parts: lift, springboard, waves, splash and the depth pointer. */
	const drawPool = (s: number) => {
		const d = pool.dive;
		translateZ(liftEl, (pool.boardTop - pool.trackZ) * sm(d.lift0, d.lift1, s));

		// the plank bends under the token, then rings out once it has jumped
		const load = sm(d.lift1, d.tip, s) * (1 - sm(d.tip, d.tip + 0.02, s));
		const after = clamp((s - d.tip - 0.02) / 0.22, 0, 1);
		const bend = 0.06 * load - (after > 0 && after < 1 ? 0.05 * Math.sin(after * 22) * (1 - after) ** 2 : 0);
		set(boardEl, 'transform', `matrix(1 ${bend.toFixed(4)} 0 1 0 ${f2(-bend * pool.fulcrum)})`);

		// waves run wall to wall across the surface
		const { x0, x1, y0, y1 } = pool.inner;
		let waves = '';
		for (let i = 1; i < 8; i++) {
			const y = y0 + ((y1 - y0) * i) / 8;
			for (let j = 0; j <= 28; j++) {
				const x = lerp(x0, x1, j / 28);
				const [px, py] = screenOf(x, y + 0.9 * Math.sin(x * 0.21 + i * 2.1 + bobTime * 0.9), pool.water);
				waves += `${j ? 'L' : 'M'}${f2(px)} ${f2(py)}`;
			}
		}
		set(wavesEl, 'd', waves);

		// splash where the token enters: three rings and a crown of drops, both driven by scroll
		const hit = d.apex + (d.deep - d.apex) * 0.48;
		const [mx, my] = pool.spot;
		rippleEls.forEach((el, i) => {
			const u = clamp((s - hit - i * 0.035) / 0.24, 0, 1);
			const r = 5 + 16 * u;
			let ring = '';
			// a ring stops at the pool walls
			for (let j = 0; j <= 40 && u > 0 && u < 1; j++) {
				const a = (j / 40) * Math.PI * 2;
				const [px, py] = screenOf(clamp(mx + r * Math.cos(a), x0, x1), clamp(my + r * Math.sin(a), y0, y1), pool.water);
				ring += `${j ? 'L' : 'M'}${f2(px)} ${f2(py)}`;
			}
			set(el, 'd', ring);
			set(el, 'style.opacity', f2((1 - u) * sm(0, 0.1, u)));
		});
		const u = clamp((s - hit) / 0.13, 0, 1);
		dropEls.forEach((el, i) => {
			const a = (i / dropEls.length) * Math.PI * 2 + 0.3;
			const r = 6 + (5 + (i % 3) * 2) * u;
			const [px, py] = screenOf(mx + r * Math.cos(a), my + r * Math.sin(a), pool.water + (26 + (i % 4) * 8) * u * (1 - u));
			set(el, 'cx', f2(px));
			set(el, 'cy', f2(py));
			set(el, 'r', f2(0.45 + (i % 3) * 0.18));
			set(el, 'style.display', u > 0 && u < 1 ? 'inline' : 'none');
		});

		translateZ(pointerEl, Math.min(mineZ, pool.water) + pool.pointer);
		set(pointerEl, 'style.opacity', f2(sm(hit, hit + 0.06, s) * (1 - sm(mineGrip(), mineGrip() + 0.02, s))));
		const under = s > hit;
		if (under && !wasUnder && s < 2) tick(190, 0.16, 0.05);
		wasUnder = under;
	};

	const mineGrip = () => crane.shifts[rateIndex()].trips.find((trip) => trip.mine)?.grip ?? 9;
	const moveTo = (parent: Element | null | undefined, el: Element | null) => {
		if (parent && el && el.parentNode !== parent) parent.append(el);
	};
	let loadedBefore = 0;
	/** The miner's crane: jib, trolley, cable and suction head, and the board that says what it takes. */
	const drawCrane = (s: number) => {
		const shift = crane.shifts[rateIndex()];
		const at = place(shift.w as CraneWaypoint[], s);
		const [x, y, z] = at.p;
		const [jx, jy] = screenOf(x - crane.home[0], 0, 0);
		set(jibEl, 'transform', `translate(${f2(jx)} ${f2(jy)})`);
		const [tx, ty] = screenOf(0, y - crane.home[1], 0);
		set(trolleyEl, 'transform', `translate(${f2(tx)} ${f2(ty)})`);

		// The head is drawn where it physically is: right after the token it holds (in the water or in
		// the crate), above the surface behind the front rim, or over everything while it travels.
		const holder = at.c === 'air' ? null : instEl.get(`${at.id}:${at.c}${at.id === pool.mine && at.c === 'crate' ? fee : ''}`);
		if (holder && hookA && holder.nextSibling !== hookA) holder.after(hookA);
		moveTo(at.c === 'hop' ? hookAbove : hookAir, hookB);
		set(hookA, 'style.display', holder ? 'inline' : 'none');
		set(hookB, 'style.display', at.c === 'crate' ? 'none' : 'inline');
		const [hx, hy] = screenOf(x, y, z);
		const cable = `M0 ${f2(AX.z[1] * 5)}L0 ${f2(AX.z[1] * (crane.jibZ - 3 - z))}`;
		for (const el of [hookA, hookB]) {
			set(el, 'transform', `translate(${f2(hx)} ${f2(hy)})`);
			set(el?.firstElementChild, 'd', cable);
		}
		set(hookCut, 'height', f2(2000 + screenOf(x, y, pool.water)[1]));

		// board: the fee rate being taken and the filled places
		const loaded = shift.trips.filter((trip) => s >= trip.drop).length;
		const now = shift.trips.find((trip) => s >= trip.from && s < trip.drop);
		const full = loaded === crane.slots;
		set(boardFee, 'text', full ? 'BLOQUE LLENO' : now ? `${now.rate} sat/vB${now.mine ? ' · TÚ' : ''}` : loaded ? boardFee?.textContent ?? '' : 'MAYOR COMISIÓN');
		boardFee?.classList.toggle('mine', !full && !!now?.mine);
		set(boardCount, 'text', `${loaded} / ${crane.slots}`);
		cellEls.forEach((el, i) => {
			el.classList.toggle('on', i < loaded);
			el.classList.toggle('mine', i < loaded && shift.trips[i].mine);
		});
		if (loaded > loadedBefore && s < 3) tick(shift.trips[loaded - 1].mine ? 880 : 420, 0.05, 0.03);
		loadedBefore = loaded;
	};

	// 04 proof of work. Three spins: two single tries, then the long run that ends on the winner.
	const pow = scene.pow;
	const SPINS = [
		{ from: 3.14, to: 3.25, turns: 2 },
		{ from: 3.31, to: 3.41, turns: 2 },
		{ from: 3.46, to: 3.78, turns: 9 },
	];
	const reelDigit = (stop: number, reel: number) => parseInt(pow.stops[stop].h[reel], 16);
	let spinsDone = 0;
	const drawSlots = (s: number) => {
		const done = SPINS.filter((sp) => s >= sp.to).length;
		const live = SPINS.findIndex((sp) => s >= sp.from && s < sp.to);
		const won = done === SPINS.length;

		// reels: each one stops a little later than the one on its left
		reelEls.forEach((el, i) => {
			let pos = reelDigit(0, i);
			SPINS.forEach((sp, j) => {
				const end = lerp(sp.from, sp.to, 0.55 + (0.45 * (i + 1)) / pow.reels);
				const t = clamp((s - sp.from) / (end - sp.from), 0, 1);
				const way = sp.turns * 16 + ((reelDigit(j + 1, i) - reelDigit(j, i) + 16) % 16);
				pos += way * (1 - (1 - t) ** 2);
			});
			translateY(el, -(pos % 16) * pow.reelLine);
		});

		// nonce: 0, 1, 2, then four thousand million tries in one run
		let nonce = Math.min(done, 2);
		if (live >= 0) {
			const u = clamp((s - SPINS[live].from) / (SPINS[live].to - SPINS[live].from), 0, 1);
			nonce = live < 2 ? live + sm(0, 0.5, u) : u < 0.9 ? 2 * (pow.win / 2) ** (u / 0.9) : pow.win;
		}
		if (won) nonce = pow.win;
		wheels.forEach((el, i) => {
			const p10 = 10 ** (wheels.length - 1 - i);
			const digit = Math.floor(nonce / p10) % 10;
			const roll = Math.max(0, (nonce % p10) - (p10 - 1));
			translateY(el, -(digit + roll) * scene.odoLine);
		});

		// full hash and zero count: readable when the reels are still, flashing past while they run
		const run = live >= 0 ? (s - SPINS[live].from) / (SPINS[live].to - SPINS[live].from) : 0;
		const hash = live >= 0 ? pow.blur[Math.floor(run * (live === 2 ? 24 : 8)) % 24] : pow.stops[done].h;
		const zeros = Math.min(pow.zeros, hash.search(/[^0]/));
		set(hashText, 'text', hash.slice(0, 24) + '…');
		set(zerosEl, 'text', `${zeros} / ${pow.zeros}`);
		for (const el of [hashText, zerosEl, reelsEl, bulbsEl]) el?.classList.toggle('won', won);
		const step = live >= 0 ? Math.floor(run * (live === 2 ? 36 : 9)) : done;
		bulbEls.forEach((el, i) => el.classList.toggle('on', won || (i + step) % 3 === 0));

		// lever: down at the start of each spin, back up on its own
		const pull = SPINS.reduce((m, sp) => Math.max(m, sm(sp.from - 0.04, sp.from + 0.005, s) * (1 - sm(sp.from + 0.02, sp.from + 0.09, s))), 0);
		const a = lerp(0.12, 1.75, pull);
		const L = pow.lever;
		const x = L.x + L.out - 1;
		const tip = [x, L.y + L.arm * Math.sin(a), L.z + L.arm * Math.cos(a)];
		const [ax, ay] = screenOf(x, L.y, L.z);
		const [bx, by] = screenOf(tip[0], tip[1], tip[2]);
		leverEls.forEach((el) => set(el, 'd', `M${f2(ax)} ${f2(ay)}L${f2(bx)} ${f2(by)}`));
		set(leverBall, 'transform', `translate(${f2(bx)} ${f2(by)})`);

		if (done > spinsDone && s < 4) won ? chime() : tick(240, 0.12, 0.04);
		spinsDone = done;
	};

	// 05 block: tags that match, the chain that drops between them, and the news reaching every node
	const LINK_AT = 4.42;
	// each block takes STACK_FOR to come down; the winch is gone before the next one shows
	const STACK_AT = (i: number) => 5.1 + i * 0.15;
	const STACK_FOR = 0.105;
	/** Confirmations at stage s: our own block is the first one. */
	const confirmationsAt = (s: number) => (s < LINK_AT + 0.06 ? 0 : 1 + stacks.filter((_, i) => s >= STACK_AT(i) + STACK_FOR).length);
	let heardBefore = 0;
	const drawChain = (s: number) => {
		// the tag slides down the crate's front as it leaves the machine
		const tag = sm(4.06, 4.14, s);
		set(tagNew, 'style.display', tag > 0 ? 'inline' : 'none');
		set(tagNew, 'style.opacity', f2(tag));
		translateZ(tagNew, 10 * (1 - tag));

		const drop = sm(LINK_AT - 0.04, LINK_AT + 0.06, s);
		set(link, 'style.display', drop > 0 ? 'inline' : 'none');
		set(link, 'style.opacity', f2(Math.min(1, drop * 3)));
		translateZ(link, scene.linkDrop * (1 - drop));
		const linked = drop >= 1;
		for (const el of [tagNew, tagPrev, link]) el?.classList.toggle('linked', linked);

		// three rings run over the bench; a node takes the block when the first one gets to it
		const { from, reach, nodes, height } = scene.news;
		const front = reach * clamp((s - LINK_AT - 0.07) / 0.28, 0, 1.25);
		newsEls.forEach((el, i) => {
			const r = front - i * 13;
			const on = r > 2 && r < reach * 1.2;
			let d = '';
			for (let j = 0; on && j <= 64; j++) {
				const a = (j / 64) * Math.PI * 2;
				const [px, py] = screenOf(from[0] + r * Math.cos(a), from[1] + r * Math.sin(a), 0);
				d += `${j ? 'L' : 'M'}${f2(px)} ${f2(py)}`;
			}
			set(el, 'd', d);
			set(el, 'style.opacity', on ? f2((0.8 - i * 0.22) * (1 - sm(reach * 0.8, reach * 1.2, r))) : '0');
		});
		// in the next stage they follow every block that lands on top
		const tip = height + Math.max(0, confirmationsAt(s) - 1);
		const heard = nodes.filter((r) => front >= r).length;
		nodeEls.forEach((el, i) => {
			const on = front >= nodes[i];
			el?.classList.toggle('on', on);
			set(nodeHeights[i], 'text', String(on ? tip : height - 1));
		});
		if (heard > heardBefore && s < 5) tick(520 + heard * 40, 0.05, 0.025);
		heardBefore = heard;
	};

	/*
	 * The camera. The drawing is laid out once per screen size and then moved as a single layer with a
	 * CSS transform, which the browser does without touching its 5,900 shapes. Changing the viewBox
	 * instead lays all of them out again on every frame.
	 */
	const boxes = () => scene.stations.map((st) => (MOB ? st.tall : st.wide) as Box);
	const fit = (gap: { w: number; h: number }, w: number, h: number) => Math.min(gap.w / w, gap.h / h);

	function layOut(): void {
		const scales = [...boxes().map((b) => fit(safe, b[2], b[3])), fit(cover, boxes()[0][2], boxes()[0][3])];
		const top = Math.max(...scales);
		// the address bar of a phone changes the height a little all the time: not worth a new layout
		if (drawn >= top && drawn < top * 1.08) return;
		drawn = top * 1.03;
		const [, , w, h] = scene.view;
		Object.assign(svg!.style, { width: `${f2(w * drawn)}px`, height: `${f2(h * drawn)}px` });
		// strokes are one pixel wide, on average, over the six stations
		const mean = Math.exp(scales.reduce((sum, k) => sum + Math.log(k), 0) / scales.length);
		diorama!.style.setProperty('--pen', (1 / mean).toFixed(3));
	}

	/*
	 * Machines out of the picture are hidden, so the browser has fewer shapes to go through when
	 * something changes. Parts that travel along the bench are left alone: where they were built says
	 * nothing about where they are.
	 */
	const TRAVELS = ['ti', 'mine', 'air', 'crate', 'jib', 'trolley', 'hook', 'hook-air', 'hook-above', 'lid-hang', 'lid-crate', 'link', 'stack', 'winch', 'up-chain', 'slider', 'splash', 'news', 'lever', 'lever-ball', 'key', 'pen', 'pen-arm', 'pen-lift', 'ink']
		.map((name) => `[data-${name}]`)
		.join();
	// measured on screen: getBBox() would leave out the transform of the part itself
	const toScene = svg.getScreenCTM()!.inverse();
	const scenery = [...svg.children]
		.filter((el): el is SVGGraphicsElement => el instanceof SVGGraphicsElement && !(el instanceof SVGDefsElement) && !el.matches(TRAVELS) && !el.querySelector(TRAVELS))
		.map((el) => {
			const b = el.getBoundingClientRect();
			const start = new DOMPoint(b.left, b.top).matrixTransform(toScene);
			const end = new DOMPoint(b.right, b.bottom).matrixTransform(toScene);
			return { el, from: start.x, to: end.x, top: start.y, bottom: end.y, shown: true };
		})
		.filter((part) => part.to > part.from || part.bottom > part.top);
	let seen: Box = [0, 0, 0, 0];
	const cull = (x: number, y: number, w: number, h: number) => {
		// looked at again only after the camera has used up part of the margin
		const m = w * 0.12;
		if (Math.abs(x - seen[0]) < m / 2 && Math.abs(y - seen[1]) < m / 2 && Math.abs(w - seen[2]) < m / 2) return;
		seen = [x, y, w, h];
		for (const part of scenery) {
			const shown = part.to > x - m && part.from < x + w + m && part.bottom > y - m && part.top < y + h + m;
			if (shown !== part.shown) part.el.classList.toggle('away', !shown);
			part.shown = shown;
		}
	};

	let lastView = [0, 0, 0];
	const camera = (s: number, open: number) => {
		let cs = 0;
		for (let i = 1; i < 6; i++) cs += sm(i - 0.14, i + 0.16, s);
		const i0 = Math.min(4, Math.floor(cs));
		const u = cs - i0;
		const a = boxes()[i0];
		const b = boxes()[i0 + 1];
		const bx = lerp(a[0] + a[2] / 2, b[0] + b[2] / 2, u);
		const by = lerp(a[1] + a[3] / 2, b[1] + b[3] / 2, u);
		const bw = lerp(a[2], b[2], u);
		const bh = lerp(a[3], b[3], u);
		// from the gap in the cover to the middle of the stage
		const o = sm(0.1, 1, open);
		const k = lerp(fit(cover, bw, bh), fit(safe, bw, bh), o);
		const x = lerp(cover.x + cover.w / 2, safe.x + safe.w / 2, o) - (bx - scene.view[0]) * k;
		const y = lerp(cover.y + cover.h / 2, safe.y + safe.h / 2, o) - (by - scene.view[1]) * k;
		// while it travels, the picture is moved as it is; once it stops it is drawn sharp again.
		// Only then: with the camera still, a layer of its own makes the moving parts slower to draw.
		const travels = Math.abs(x - lastView[0]) + Math.abs(y - lastView[1]) > 0.05 || Math.abs(k - lastView[2]) > 1e-5;
		lastView = [x, y, k];
		set(svg, 'style.will-change', travels ? 'transform' : 'auto');
		set(svg, 'style.transform', `translate3d(${f2(x)}px,${f2(y)}px,0) scale(${(k / drawn).toFixed(5)})`);
		cull(scene.view[0] - x / k, scene.view[1] - y / k, W / k, H / k);
	};

	const frame = (tms: number) => {
		raf = 0;
		const dt = lastT ? Math.min(1 / 30, (tms - lastT) / 1000) : 1 / 60;
		lastT = tms;
		const still = reduced.matches;
		const P = progress();
		const goal = P > 0 ? P * BEATS : (uncovered() - 1) * COVER_BEATS;
		const jumped = play(goal, dt, still);
		const now = stageOf(beat);
		const s = Math.max(0, now);
		const open = clamp(now + 1, 0, 1);
		set(diorama, 'style.opacity', f2(light));

		// ---- the panel takes over from the cover ----
		// (with the page itself, not with the playhead: they are part of what is being scrolled)
		panel.classList.toggle('live', uncovered() > 0.8);
		set(hero, 'style.opacity', f2(1 - sm(0.2, 0.7, uncovered())));
		// during a cut the panel follows the scroll, so the reader can see where it is going
		const at = cutting ? Math.max(0, stageOf(goal)) : s;
		const cur = clamp(Math.floor(at), 0, 5);
		// the token is only selected once the crane has hold of it
		let st = STATUS[cur === 2 && at < mineGrip() ? 1 : cur];
		const deep = confirmationsAt(at);
		if (cur === 0 && at >= VALID_AT) st = ['Firmada', 'valid'];
		if (cur === 5 && deep < 6) st = [`${deep} ${deep === 1 ? 'confirmación' : 'confirmaciones'}`, 'tx'];
		set(statusEl, 'text', st[0]);
		set(statusEl, 'class', `tag ${st[1]}`);
		rails.forEach((el, i) => set(el, 'style.--fill', f2(clamp(at - i, 0, 1))));
		if (cur !== lastStep) {
			steps.forEach((el, i) => {
				el.classList.toggle('open', i === cur);
				const link = el.querySelector('a');
				if (i === cur) link?.setAttribute('aria-current', 'step');
				else link?.removeAttribute('aria-current');
			});
			if (lastStep >= 0 && !cutting) tick(600 + cur * 70, 0.07, 0.035);
			lastStep = cur;
		}

		camera(s, open);
		// the water only moves while the pool is in view
		const swimming = !still && s > 0.8 && s < 3.15;
		if (swimming) bobTime += dt;
		drawTokens(s, still);
		drawPool(s);
		drawCrane(s);

		drawSigning(s);

		drawSlots(s);
		// the ram lowers the lid when the winning hash shows, lets go and lifts again
		const ram = -scene.lidLift * sm(3.8, 3.92, s) + scene.lidLift * sm(3.95, 4.04, s);
		ramEls.forEach((el) => translateZ(el, ram));
		translateZ(lidHang, -scene.lidLift * sm(3.8, 3.92, s));
		set(lidHang, 'style.display', s < 3.92 ? 'inline' : 'none');
		set(lidCrate, 'style.display', s >= 3.92 ? 'inline' : 'none');

		// 05 block: the crate rolls down the chain rail and the link drops onto its pin
		// (first haul: from the crane to the rig, once it is full)
		const [cx, cy] = screenOf(scene.crateHaul * sm(2.89, 3.08, s) + scene.crateRun * sm(4.1, LINK_AT - 0.05, s), 0, 0);
		set(crate, 'transform', `translate(${f2(cx)} ${f2(cy)})`);
		drawChain(s);

		// 06 confirmations: five blocks land on top, the ruler counts the depth
		let level = 0;
		stacks.forEach((el, i) => {
			const a = STACK_AT(i);
			const t = clamp((s - a) / STACK_FOR, 0, 1);
			// comes down fast and settles gently
			const up = scene.stackDrops[i] * (1 - t) ** 2;
			set(el, 'style.display', t > 0 ? 'inline' : 'none');
			translateZ(el, up);
			// the winch lets go and climbs back out of view; the chain closes as it leaves
			const away = sm(a + STACK_FOR + 0.004, a + 0.148, s);
			set(winches[i], 'style.display', t > 0 && away < 1 ? 'inline' : 'none');
			translateZ(winches[i], up + scene.stackDrops[i] * away);
			const chained = sm(a + STACK_FOR - 0.004, a + STACK_FOR + 0.02, s);
			set(upChains[i], 'style.display', chained > 0 ? 'inline' : 'none');
			set(upChains[i], 'style.opacity', f2(chained));
			level += sm(0.75, 1, t);
		});
		const n = confirmationsAt(s);
		const safe = n >= 6;
		set(confs, 'text', `${n} / 6`);
		set(redoEl, 'text', n === 0 ? '—' : n === 1 ? 'REHACER 1 BLOQUE' : `REHACER ${n} BLOQUES`);
		for (const el of [confs, redoEl, lockEl]) el?.classList.toggle('won', safe);
		confCells.forEach((el, i) => {
			el.classList.toggle('mine', i < n && !safe);
			el.classList.toggle('safe', safe);
		});
		levelEls.forEach((el, i) => el.classList.toggle('on', i < n));
		set(shackleEl, 'transform', `translate(0 ${f2(-3.4 * (1 - sm(5.8, 5.84, s)))})`);
		if (n > confsBefore && s > 5 && !jumped) safe ? chime() : tick(300 + n * 60, 0.09, 0.04);
		confsBefore = n;
		translateZ(slider, level * scene.stackPitch);

		const busy = swimming || beat !== goal || pace !== 0 || light < 1;
		if (busy && visible) raf = requestAnimationFrame(frame);
		else {
			lastT = 0;
			set(svg, 'style.will-change', 'auto');
		}
	};

	const translateY = (el: Element, dy: number) => set(el, 'transform', `translate(0 ${f2(dy)})`);

	function wake() {
		if (!raf && visible) raf = requestAnimationFrame(frame);
	}

	// only work while the journey is on screen
	new IntersectionObserver(
		(entries) => {
			visible = entries[entries.length - 1].isIntersecting;
			if (visible) wake();
			// nobody saw the rest: start from wherever the scroll is when it comes back
			else beat = NaN;
		},
		{ rootMargin: '120px 0px' },
	).observe(sim);
	window.addEventListener('scroll', wake, { passive: true });
	// the stage changes size on resize and when the fonts arrive
	const sizes = new ResizeObserver(measure);
	sizes.observe(stage);
	sizes.observe(hero);
	sizes.observe(stageView);
	reduced.addEventListener?.('change', wake);
	measure();

	hero.querySelector('[data-start]')?.addEventListener('click', () => {
		primeAudio();
		tick(660, 0.1);
		window.scrollTo({ top: trackTop + coverLen + window.innerHeight * 0.35, behavior: reduced.matches ? 'auto' : 'smooth' });
	});
	order?.addEventListener('change', applyChoices);
	applyChoices();

	// the first picture is drawn right away, and only then shown
	cancelAnimationFrame(raf);
	frame(performance.now());
	diorama!.dataset.ready = '';
	const arrive = () => setTimeout(() => (arrived = true), 100);
	if (document.readyState === 'complete') arrive();
	else window.addEventListener('load', arrive, { once: true });

	const soundBtn = panel.querySelector<HTMLButtonElement>('[data-sound]');
	soundBtn?.setAttribute('aria-pressed', String(isSoundEnabled()));
	soundBtn?.addEventListener('click', () => {
		const next = !isSoundEnabled();
		setSoundEnabled(next);
		soundBtn.setAttribute('aria-pressed', String(next));
		if (next) {
			primeAudio();
			tick(880, 0.08);
		}
	});
}
