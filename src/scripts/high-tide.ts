// High tide: the footer Easter egg. Loaded only when someone clicks the otter.
// The page floods, the otter floats on top, and pulling the plug drains it again.
import armSrc from "../assets/otter/arm.webp";
import bodySrc from "../assets/otter/body.webp";
import footSrc from "../assets/otter/foot.webp";
import headSrc from "../assets/otter/head.webp";
import muzzleSrc from "../assets/otter/muzzle.webp";

type Pt = { x: number; y: number };
type Node = Pt & { px: number; py: number; r: number; wet: number };
type Limb = { a: number; v: number };

const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (t: number) => clamp(t) ** 2 * (3 - 2 * clamp(t));
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const toward = (rate: number, dt: number) => 1 - Math.exp(-rate * dt);

const load = (src: string) =>
	new Promise<HTMLImageElement>((ok, no) => {
		const i = new Image();
		i.onload = () => ok(i);
		i.onerror = no;
		i.src = src;
	});

const LEN = 250; // neck to tail tip, in px at full size
const SPINE = 11; // joints along the body
const GAP = LEN / (SPINE - 1);
const HIP = 0.655;
const GRAVITY = 1500;
const COLS = 72; // columns of water

let running = false;

export async function highTide(button: HTMLButtonElement) {
	if (running) return;
	running = true;
	const rest = button.querySelector<HTMLElement>(".face")!;
	const [arm, body, foot, head, muzzle] = await Promise.all([armSrc, bodySrc, footSrc, headSrc, muzzleSrc].map((i) => load(i.src))).catch(() => {
		running = false;
		return [] as HTMLImageElement[];
	});
	if (!muzzle) return;

	const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
	const keyboard = button.matches(":focus-visible");

	/* ---------- Stage ---------- */

	const root = document.createElement("div");
	root.className = "tide";
	root.innerHTML = `<canvas aria-hidden="true"></canvas><div class="tide-otter"></div><button class="tide-float" type="button"><span>Pull the plug</span></button>`;
	document.body.append(root);
	const canvas = root.querySelector("canvas")!;
	const ctx = canvas.getContext("2d")!;
	const handle = root.querySelector<HTMLElement>(".tide-otter")!;
	const buoy = root.querySelector<HTMLButtonElement>(".tide-float")!;

	let W = 0;
	let H = 0;
	let dpr = 1;
	const resize = () => {
		W = document.documentElement.clientWidth;
		H = innerHeight;
		dpr = Math.min(devicePixelRatio || 1, 2, Math.sqrt(5e6 / (W * H)));
		canvas.width = Math.round(W * dpr);
		canvas.height = Math.round(H * dpr);
	};
	resize();

	/* ---------- Water ---------- */

	const h = new Float32Array(COLS + 1);
	const hv = new Float32Array(COLS + 1);
	let level = 0;
	let rising = 0; // how fast the whole surface is moving, px/s, down is positive
	let flow = 0;
	let heave = 0;
	let heaveV = 0;
	let t = 0;
	let state: "rise" | "float" | "drain" = "rise";
	const goal = () => clamp(H * 0.6, 220, 560);

	// Where the footer otter lives. It scrolls with the page, so ask every frame
	const home = () => {
		const r = button.getBoundingClientRect();
		return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
	};
	let hole = home();

	const surf = (x: number) => {
		const f = clamp(x / W) * COLS;
		const i = Math.min(COLS - 1, Math.floor(f));
		const swell = calm ? 0 : (Math.sin(x * 0.0085 + t * 1.15) * 5 + Math.sin(x * 0.021 - t * 1.7) * 2.2) * clamp(level / 120);
		let y = H - level + heave + lerp(h[i], h[i + 1], f - i) + swell;
		if (state === "drain") {
			const d = (x - hole.x) / 58;
			y += Math.min(80, level * 0.4) * clamp(flow / 120) * Math.exp(-d * d) * (1 + (calm ? 0 : Math.sin(t * 13 + d * 2) * 0.08));
		}
		return y;
	};
	const kick = (x: number, power: number, width = 2) => {
		const c = (x / W) * COLS;
		for (let i = Math.max(0, Math.floor(c - width * 3)); i <= Math.min(COLS, c + width * 3); i++) hv[i] += power * Math.exp(-(((i - c) / width) ** 2));
	};
	let drops: (Pt & { vx: number; vy: number; r: number })[] = [];
	const splash = (x: number, power: number) => {
		kick(x, power * 0.8, 1.6);
		for (let i = 0; i < Math.min(9, power / 28); i++) drops.push({ x: x + rnd(-12, 12), y: surf(x) - 2, vx: rnd(-120, 120), vy: -rnd(60, 90 + power * 0.9), r: rnd(1, 3.4) });
	};

	/* ---------- Otter ---------- */

	const full = () => (W < 600 ? 0.74 : 1);
	const pose = () => {
		// Centered on the footer emoji and a little wider than it, so the two can trade places
		const r = rest.getBoundingClientRect();
		const k = (rest.offsetWidth * 1.4) / 330;
		return { k, x: r.left + r.width / 2 - dir * 105 * k, y: r.top + r.height / 2 + 14 * k };
	};
	let dir = 1; // 1: head on the left
	let size = pose().k;
	const nodes: Node[] = Array.from({ length: SPINE }, (_, i) => {
		const p = pose();
		const x = p.x + i * GAP * p.k;
		return { x, y: p.y, px: x, py: p.y, r: 0, wet: 0 };
	});
	const girth = [16, 21, 24, 26, 26, 24, 19, 11, 8, 6, 3];
	let afloat = false;
	let shown = 0; // fades in as the emoji fades out
	let landing = 0;
	let landed = false;
	let roll = 1; // which side of the spine the belly is on; crossfades when it turns over
	let headA = -Math.PI / 2;
	let headV = 0;
	const arms: Limb[] = [{ a: -0.6, v: 0 }, { a: -0.25, v: 0 }];
	const feet: Limb[] = [{ a: -0.87, v: 0 }, { a: -1.26, v: 0 }];
	const look = { x: 0, y: 0 };
	let pointer: Pt | null = null;
	let seen = 0; // seconds since the pointer last did something
	let blink = 2;
	let happy = 0;
	let paddle = 0;
	let groom = 0;
	let nextGroom = rnd(7, 11);
	let nextPaddle = 3;
	let held: { u: number; x: number; y: number; tx: number; ty: number; moved: number } | null = null;

	const along = (u: number) => {
		const f = clamp(u, 0, 0.9999) * (SPINE - 1);
		const i = Math.floor(f);
		const s = f - i;
		const [a, b, c, d] = [nodes[Math.max(0, i - 1)], nodes[i], nodes[i + 1], nodes[Math.min(SPINE - 1, i + 2)]];
		const cr = (k: "x" | "y") => 0.5 * (2 * b[k] + (c[k] - a[k]) * s + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * s * s + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * s * s * s);
		const cd = (k: "x" | "y") => 0.5 * (c[k] - a[k] + 2 * (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * s + 3 * (3 * b[k] - a[k] - 3 * c[k] + d[k]) * s * s);
		const tx = cd("x");
		const ty = cd("y");
		const m = Math.hypot(tx, ty) || 1;
		return { x: cr("x"), y: cr("y"), tx: tx / m, ty: ty / m };
	};

	const step = (dt: number) => {
		const gap = GAP * size;
		for (let i = 0; i < SPINE; i++) {
			const n = nodes[i];
			n.r = girth[i] * size;
			const s = surf(n.x);
			const k = clamp((n.y + n.r - s) / (2 * n.r));
			let vx = (n.x - n.px) / dt;
			let vy = (n.y - n.py) / dt;
			if (k > 0.25 && n.wet < 0.08 && vy > 190) splash(n.x, Math.min(230, vy * 0.24));
			n.wet = k;
			const slope = (surf(n.x + 14) - surf(n.x - 14)) / 28;
			// Archimedes: floats with about half of it out of the water
			vy += GRAVITY * (1 - k * (i > 6 ? 1.7 : 1.92)) * dt;
			vx += slope * GRAVITY * 0.3 * k * dt;
			if (state === "drain") vx += (hole.x - n.x) * 9 * k * dt * clamp(flow / 100);
			const drag = Math.exp(-(0.15 + k * 7.5) * dt);
			const slide = Math.exp(-(0.15 + k * (state === "drain" ? 3 : 1.5)) * dt);
			vx = clamp(vx * slide, -1500, 1500);
			const ride = rising * clamp(k * 2);
			vy = clamp(ride + (vy - ride) * drag, -1500, 1500); // carried by the water around it
			if (k > 0.1 && k < 0.95) kick(n.x, vy * dt * 1.1, 1.4);
			n.px = n.x;
			n.py = n.y;
			n.x += vx * dt;
			n.y += vy * dt;
		}
		// Swimming: a push toward the head
		if (paddle > 0) {
			const dx = nodes[0].x - nodes[4].x;
			const dy = nodes[0].y - nodes[4].y;
			const m = Math.hypot(dx, dy) || 1;
			for (const n of nodes) {
				n.x += (dx / m) * 95 * n.wet * dt * dt;
				n.y += (dy / m) * 20 * n.wet * dt * dt;
			}
		}
		for (let pass = 0; pass < 10; pass++) {
			if (held) {
				const f = held.u * (SPINE - 1);
				const i = Math.min(SPINE - 2, Math.floor(f));
				const s = f - i;
				const [a, b] = [nodes[i], nodes[i + 1]];
				const ex = held.x - lerp(a.x, b.x, s);
				const ey = held.y - lerp(a.y, b.y, s);
				a.x += ex * 0.9; a.y += ey * 0.9;
				b.x += ex * 0.9; b.y += ey * 0.9;
			}
			for (let i = 0; i < SPINE - 1; i++) link(nodes[i], nodes[i + 1], gap, 1);
			// A spine bends, but only so far. The tail is looser than the back
			for (let i = 0; i < SPINE - 2; i++) {
				const [a, b] = [nodes[i], nodes[i + 2]];
				const d = Math.hypot(b.x - a.x, b.y - a.y);
				const least = gap * (i > 5 ? 1.6 : 1.86);
				link(a, b, gap * 2, d < least ? 0.6 : i > 5 ? 0.02 : 0.07);
			}
			// In the water it stretches out again instead of staying curled up
			if (!held) {
				link(nodes[0], nodes[6], gap * 6, 0.012 * nodes[3].wet);
				link(nodes[3], nodes[SPINE - 1], gap * 7, 0.01 * nodes[3].wet);
			}
		}
		for (const [i, n] of nodes.entries()) {
			const m = (i < 2 ? 54 : 12) * size; // the head is wider than the spine it sits on
			if (n.x < m) { n.x = m; n.px = n.x + (n.x - n.px) * 0.3; }
			if (n.x > W - m) { n.x = W - m; n.px = n.x + (n.x - n.px) * 0.3; }
			if (n.y > H - 6) n.y = H - 6;
		}
	};
	const link = (a: Pt, b: Pt, want: number, k: number) => {
		const dx = b.x - a.x;
		const dy = b.y - a.y;
		const d = Math.hypot(dx, dy) || 0.001;
		const e = ((d - want) / d) * 0.5 * k;
		a.x += dx * e; a.y += dy * e;
		b.x -= dx * e; b.y -= dy * e;
	};
	const spring = (l: Limb, target: number, k: number, c: number, dt: number) => {
		l.v += (wrap(target - l.a) * k - l.v * c) * dt;
		l.a = wrap(l.a + l.v * dt);
	};

	const mood = (dt: number) => {
		const chest = along(0.2);
		const wet = nodes[3].wet;
		const spineA = Math.atan2(chest.ty, chest.tx);
		if (chest.tx > 0.3) dir = 1;
		else if (chest.tx < -0.3) dir = -1;
		roll += clamp(dir - roll, -4.5 * dt, 4.5 * dt);

		// Limbs trail behind the body, and hang loose in the air
		const limp = afloat ? 1 - clamp(wet * 3) : 0;
		const down = Math.PI / 2;
		const rub = groom > 0 ? smooth(Math.min(groom, 2.6 - groom) * 3) : 0;
		arms.forEach((l, i) => {
			let to = spineA - (i ? 0.25 : 0.6) * roll;
			if (rub) to = spineA - lerp(i ? 0.25 : 0.6, (i ? 2.35 : 2.5) + Math.sin(t * 11 + i * 2.4) * 0.2, rub) * roll;
			to += wrap(down - to) * limp * 0.55;
			spring(l, to, 150, 13, dt);
		});
		const hip = along(HIP);
		const hipA = Math.atan2(hip.ty, hip.tx);
		feet.forEach((l, i) => {
			let to = hipA - (i ? 1.26 : 0.87) * roll;
			if (paddle > 0) to += Math.sin(t * 12 + i * Math.PI) * 0.45 * roll;
			else if (!calm) to += Math.sin(t * 1.3 + i) * 0.05;
			to += wrap(down - to) * limp * 0.6;
			spring(l, to, 120, 10, dt);
		});

		// The neck turns to keep the face the right way up, as far as a neck can
		const neck = along(0.03);
		const belly = Math.atan2(-neck.tx * roll, neck.ty * roll);
		const front = Math.atan2(-neck.ty, -neck.tx);
		const side = Math.sign(wrap(front - belly)) || 1;
		const turn = clamp(wrap(-Math.PI / 2 - belly) * side, -0.45, 1.9);
		const face = { a: headA, v: headV };
		spring(face, belly + side * turn + look.x * 0.07, 110, 15, dt);
		headA = face.a;
		headV = face.v;

		// Eyes follow the cursor, and close when nothing happens for a while
		seen += dt;
		const hd = headAt();
		let lx = 0;
		let ly = 0;
		if (pointer && seen < 12) {
			const dx = pointer.x - hd.x;
			const dy = pointer.y - hd.y;
			const m = Math.hypot(dx, dy) + 120;
			const c = Math.cos(headA + Math.PI / 2);
			const s = Math.sin(headA + Math.PI / 2);
			lx = (dx * c + dy * s) / m;
			ly = (-dx * s + dy * c) / m;
		}
		look.x = lerp(look.x, lx, toward(7, dt));
		look.y = lerp(look.y, ly, toward(7, dt));
		blink -= dt;
		if (blink < -0.16) blink = rnd(1.8, 5);
		happy = Math.max(0, happy - dt);
		paddle = Math.max(0, paddle - dt);
		groom = Math.max(0, groom - dt);
		if (state === "float" && !held && wet > 0.3 && !calm) {
			nextGroom -= dt;
			nextPaddle -= dt;
			if (nextGroom < 0) { groom = 2.6; nextGroom = rnd(10, 17); nextPaddle = Math.max(nextPaddle, 3); }
			const room = dir > 0 ? nodes[0].x > W * 0.22 : nodes[0].x < W * 0.78;
			if (nextPaddle < 0 && groom <= 0) { if (room && seen < 14) paddle = rnd(1.2, 2.2); nextPaddle = rnd(3, 7); }
		}
	};
	const headAt = () => {
		const n = along(0);
		const u = { x: Math.cos(headA), y: Math.sin(headA) };
		return { x: n.x + (-n.tx * 12 + u.x * 14) * size, y: n.y + (-n.ty * 12 + u.y * 14) * size };
	};

	const place = (x: number, y: number, a: number, sx: number, sy = sx) => ctx.setTransform(Math.cos(a) * sx * dpr, Math.sin(a) * sx * dpr, -Math.sin(a) * sy * dpr, Math.cos(a) * sy * dpr, x * dpr, y * dpr);
	const flipY = () => (roll < 0 ? -1 : 1);
	const limb = (img: HTMLImageElement, u: number, off: number, a: number, k: number, oy: number) => {
		const p = along(u);
		place(p.x + p.ty * off * roll * size, p.y - p.tx * off * roll * size, a, k * size, k * size * flipY());
		ctx.drawImage(img, -20, -oy);
	};
	const skin = (side: number) => {
		const M = 90;
		const k = (LEN / 670) * size;
		const w = 670 / M;
		const pts = Array.from({ length: M + 1 }, (_, j) => along(j / M));
		// Narrow slices of the painting, laid along the spine from the tail forward
		for (let j = M - 1; j >= 0; j--) {
			const p = pts[j];
			const q = pts[j + 1];
			const breath = 1 + (calm ? 0 : Math.sin(t * 1.9) * 0.022) * smooth(1 - Math.abs(j / M - 0.32) / 0.32);
			// Stretch each slice to reach the next one, so the fur lines up when the back bends
			const kx = Math.hypot(q.x - p.x, q.y - p.y) / w;
			const a = Math.atan2(q.y - p.y, q.x - p.x);
			const c = Math.cos(a);
			const n = Math.sin(a);
			const kv = k * side * breath;
			ctx.setTransform(c * kx * dpr, n * kx * dpr, -n * kv * dpr, c * kv * dpr, p.x * dpr, p.y * dpr);
			const before = j === 0 ? 12 : 0;
			const wide = before + w + (j === M - 1 ? 18 : 4);
			ctx.drawImage(body, 12 + j * w - before, 0, wide, 190, -before, -95, wide, 190);
		}
	};
	const drawOtter = () => {
		ctx.globalAlpha = shown;
		limb(foot, HIP, 10, feet[1].a, 0.27, 60);
		const rubbing = groom > 0.2 && groom < 2.4;
		if (!rubbing) limb(arm, 0.145, 15, arms[1].a, 0.29, 37);
		// Rolling over is a crossfade between belly-up and back-up fur
		const up = clamp((roll + 1) / 2);
		if (up < 1) skin(-1);
		if (up > 0) { ctx.globalAlpha = up * shown; skin(1); ctx.globalAlpha = shown; }
		limb(foot, HIP + 0.005, 4, feet[0].a, 0.27, 60);
		if (!rubbing) limb(arm, 0.132, 2, arms[0].a, 0.29, 37);

		const c = headAt();
		place(c.x, c.y, headA + Math.PI / 2, 0.285 * size);
		ctx.drawImage(head, -160 - look.x * 3, -142 - look.y * 2);
		const mx = look.x * 13;
		const my = look.y * 10;
		ctx.drawImage(muzzle, -160 + mx, -142 + my);
		const sleepy = seen > 16 && !held ? 0 : 1;
		const open = happy > 0 || rubbing ? 0 : sleepy * (blink < 0 ? clamp(Math.abs(blink + 0.08) / 0.08) : 1);
		for (const s of [-1, 1]) {
			const x = s * 53 + look.x * 9;
			const y = -14 + look.y * 7;
			if (open > 0.15) {
				ctx.fillStyle = "#3a261d";
				ctx.beginPath(); ctx.ellipse(x, y, 14.5, 14 * open, 0, 0, 7); ctx.fill();
				ctx.fillStyle = "#0f0a09";
				ctx.beginPath(); ctx.ellipse(x + look.x * 1.5, y + look.y, 12.2, 12 * open, 0, 0, 7); ctx.fill();
				ctx.fillStyle = "rgb(255 255 255 / .92)";
				ctx.beginPath(); ctx.ellipse(x - 4, y - 5 * open, 3.8, 3.8 * open, 0, 0, 7); ctx.fill();
				ctx.fillStyle = "rgb(150 190 200 / .4)";
				ctx.beginPath(); ctx.ellipse(x + 4, y + 5 * open, 4.5, 2.6 * open, 0, 0, 7); ctx.fill();
			} else {
				ctx.strokeStyle = "#2a1a15";
				ctx.lineWidth = 5;
				ctx.lineCap = "round";
				const bend = happy > 0 ? -9 : 8;
				ctx.beginPath(); ctx.moveTo(x - 14, y - bend * 0.3); ctx.quadraticCurveTo(x, y + bend, x + 14, y - bend * 0.3); ctx.stroke();
			}
		}
		if (rubbing) { limb(arm, 0.145, 15, arms[1].a, 0.29, 37); limb(arm, 0.132, 6, arms[0].a, 0.29, 37); }
		ctx.globalAlpha = 1;
	};

	/* ---------- Plug, chain and float ---------- */

	const BEADS = 20;
	const chain = Array.from({ length: BEADS }, () => ({ x: hole.x, y: hole.y, px: hole.x, py: hole.y }));
	const ring = { x: hole.x, y: hole.y, vy: 0, a: 0 };
	let slack = 0;
	let tug: { dx: number; dy: number; x: number; y: number; moved: number } | null = null;
	let yank = 0; // a click or Enter pulls it for you
	const ringHome = () => {
		const off = clamp(W * 0.3, 110, 210);
		return hole.x + off < W - 40 ? hole.x + off : hole.x - off;
	};
	const pop = () => {
		if (state === "drain") return;
		state = "drain";
		yank = 0;
		button.dataset.tide = "open";
		root.classList.remove("ready");
		for (const c of chain.slice(0, 6)) c.py += 9;
		if (held) held = null;
		groom = 0;
		happy = 0;
		seen = 0;
	};
	const moveChain = (dt: number) => {
		const s = surf(ring.x);
		const from = { x: clamp(hole.x, -40, W + 40), y: Math.min(hole.y, H + 70) };
		if (tug || yank > 0) {
			let x = ring.x;
			let y = ring.y;
			if (tug) { x = tug.x + tug.dx; y = tug.y + tug.dy; }
			else { yank -= dt; y = s - (0.42 - yank) * 330; }
			if (state !== "drain") {
				// Taut chain: it gives a little, then the plug lets go
				const d = Math.hypot(x - from.x, y - from.y);
				const over = d - slack;
				if (over > 0) {
					const k = (slack + over * 0.45) / d;
					x = from.x + (x - from.x) * k;
					y = from.y + (y - from.y) * k;
				}
				if (over > 48 || (yank <= 0 && !tug)) pop();
			}
			ring.a = lerp(ring.a, clamp((x - ring.x) * 0.02, -0.6, 0.6), 0.2);
			ring.x = lerp(ring.x, x, toward(28, dt));
			ring.y = lerp(ring.y, y, toward(28, dt));
			ring.vy = 0;
		} else {
			const want = s - 1;
			if (ring.y < want - 14) ring.vy += GRAVITY * dt;
			else ring.vy += ((want - ring.y) * 90 - ring.vy * 13) * dt;
			ring.y += ring.vy * dt;
			ring.x = lerp(ring.x, state === "drain" ? lerp(ring.x, hole.x, 0.3) : ringHome(), toward(state === "drain" ? 3 : 1.6, dt));
			ring.a = lerp(ring.a, Math.atan((surf(ring.x + 16) - surf(ring.x - 16)) / 32), toward(6, dt));
			if (state !== "drain") slack = Math.hypot(ring.x - from.x, ring.y - from.y) * 1.07 + 8;
		}
		const seg = slack / (BEADS - 1);
		const sub = 3;
		for (let q = 0; q < sub; q++) {
			const d = dt / sub;
			for (const c of chain) {
				const wet = c.y > surf(c.x);
				const f = Math.exp(-(wet ? 5 : 0.6) * d);
				const vx = (c.x - c.px) * f;
				const vy = (c.y - c.py) * f;
				c.px = c.x; c.py = c.y;
				c.x += vx + (calm ? 0 : Math.sin(t * 1.4 + c.y * 0.02) * 14 * d * d);
				c.y += vy + (wet ? 420 : GRAVITY) * d * d;
			}
			for (let p = 0; p < 14; p++) {
				if (state !== "drain") { chain[0].x = from.x; chain[0].y = from.y; }
				chain[BEADS - 1].x = ring.x; chain[BEADS - 1].y = ring.y + 15;
				for (let i = 0; i < BEADS - 1; i++) link(chain[i], chain[i + 1], seg, 1);
			}
		}
	};
	const drawChain = () => {
		ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		const line = () => {
			ctx.beginPath();
			ctx.moveTo(chain[0].x, chain[0].y);
			for (let i = 1; i < BEADS - 1; i++) ctx.quadraticCurveTo(chain[i].x, chain[i].y, (chain[i].x + chain[i + 1].x) / 2, (chain[i].y + chain[i + 1].y) / 2);
			ctx.lineTo(chain[BEADS - 1].x, chain[BEADS - 1].y);
			ctx.stroke();
		};
		ctx.lineCap = "round";
		// Dots of zero length with round caps make a bead chain
		ctx.lineWidth = 1.2; ctx.strokeStyle = "rgb(70 92 104 / .8)"; line();
		ctx.setLineDash([0.01, 6.5]);
		ctx.lineWidth = 5; ctx.strokeStyle = "#5d7683"; line();
		ctx.lineWidth = 3.4; ctx.strokeStyle = "#c9d8de"; line();
		ctx.setLineDash([]);
		if (state === "drain") {
			// The plug comes away on the end of the chain
			const [a, b] = chain;
			place(a.x, a.y, Math.atan2(b.y - a.y, b.x - a.x) + Math.PI / 2, 1);
			ctx.fillStyle = "#23323c";
			ctx.beginPath(); ctx.roundRect(-13, 0, 26, 6, 3); ctx.fill();
			ctx.beginPath(); ctx.moveTo(-10, 6); ctx.lineTo(10, 6); ctx.lineTo(7.5, 15); ctx.lineTo(-7.5, 15); ctx.fill();
			ctx.fillStyle = "#4a606d"; ctx.fillRect(-11, 1.2, 14, 1.6);
		}
	};
	const drawRing = () => {
		// A life ring
		place(ring.x, ring.y, ring.a, 1);
		const R = 13;
		ctx.lineCap = "butt";
		ctx.lineWidth = 11; ctx.strokeStyle = "rgb(20 40 50 / .25)";
		ctx.beginPath(); ctx.arc(0, 1.5, R, 0, 7); ctx.stroke();
		ctx.lineWidth = 9.5; ctx.strokeStyle = "#e8703a";
		ctx.beginPath(); ctx.arc(0, 0, R, 0, 7); ctx.stroke();
		ctx.strokeStyle = "#fbf6ee";
		for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(0, 0, R, i * 1.5708 + 0.5, i * 1.5708 + 1.07); ctx.stroke(); }
		ctx.lineWidth = 2.2; ctx.strokeStyle = "rgb(255 255 255 / .55)";
		ctx.beginPath(); ctx.arc(0, 0, R + 1.8, -2.7, -0.6); ctx.stroke();
		ctx.lineWidth = 2; ctx.strokeStyle = "rgb(90 30 10 / .28)";
		ctx.beginPath(); ctx.arc(0, 0, R - 2.6, 0.3, 2.8); ctx.stroke();
	};

	/* ---------- Input ---------- */

	const off = new AbortController();
	const on = <K extends keyof WindowEventMap>(el: EventTarget, type: K, fn: (e: WindowEventMap[K]) => void) => el.addEventListener(type, fn as EventListener, { signal: off.signal, passive: true });

	on(window, "resize", resize);
	let lastY = scrollY;
	on(window, "scroll", () => {
		// Water has weight: it lags behind the page, then sloshes back
		const d = scrollY - lastY;
		lastY = scrollY;
		if (calm) return;
		heave = clamp(heave - d * 0.22, -70, 70);
		for (let i = 0; i <= COLS; i++) hv[i] += clamp(d, -60, 60) * Math.cos((i / COLS) * Math.PI) * 0.7;
	});
	on(window, "pointermove", (e) => {
		if (pointer && !held && !tug && e.pointerType !== "touch" && Math.abs(e.clientY - surf(e.clientX)) < 46) kick(e.clientX, clamp((e.clientY - pointer.y) * 6 + Math.abs(e.clientX - pointer.x) * 1.6, -80, 80), 1.5);
		pointer = { x: e.clientX, y: e.clientY };
		seen = 0;
		if (held) { held.moved += Math.hypot(e.clientX - held.tx, e.clientY - held.ty); held.tx = clamp(e.clientX, 30, W - 30); held.ty = clamp(e.clientY, 20, H - 20); }
		if (tug) { tug.moved += Math.hypot(e.clientX - tug.x, e.clientY - tug.y); tug.x = e.clientX; tug.y = e.clientY; }
	});
	on(window, "pointerdown", (e) => { pointer = { x: e.clientX, y: e.clientY }; seen = 0; });
	on(window, "keydown", (e) => { if (e.key === "Escape" && state === "float") yank = 0.42; });
	on(handle, "pointerdown", (e) => {
		if (!afloat || state === "drain") return;
		let u = 0;
		let best = 1e9;
		for (let i = 0; i <= 40; i++) {
			const p = along((i / 40) * 0.85);
			const d = Math.hypot(p.x - e.clientX, p.y - e.clientY);
			if (d < best) { best = d; u = (i / 40) * 0.85; }
		}
		const p = along(u);
		held = { u, x: p.x, y: p.y, tx: e.clientX, ty: e.clientY, moved: 0 };
		groom = paddle = 0;
		handle.setPointerCapture(e.pointerId);
	});
	const drop = () => {
		if (held && held.moved < 6) {
			// Just a pat
			happy = 1.4;
			paddle = 0.9;
			const f = along(HIP);
			splash(f.x, 120);
		}
		held = null;
	};
	on(handle, "pointerup", drop);
	on(handle, "pointercancel", drop);
	on(buoy, "pointerdown", (e) => {
		if (state !== "float") return;
		tug = { dx: ring.x - e.clientX, dy: ring.y - e.clientY, x: e.clientX, y: e.clientY, moved: 0 };
		buoy.setPointerCapture(e.pointerId);
	});
	let dragged = false;
	const loose = () => { dragged = !!tug && tug.moved > 6; tug = null; };
	on(buoy, "pointerup", loose);
	on(buoy, "pointercancel", loose);
	on(buoy, "click", () => { if (!dragged && state === "float") yank = 0.42; dragged = false; });

	/* ---------- Run ---------- */

	button.dataset.tide = "filling"; // the emoji stays put until the water lifts it
	root.classList.toggle("calm", calm);
	const finish = () => {
		off.abort();
		root.remove();
		delete button.dataset.tide;
		running = false;
	};

	const tick = (dt: number) => {
		t += dt;
		hole = home();
		const top = goal();
		const before = level;
		if (state === "rise") {
			level = calm ? top : level + clamp((top - level) * 1.5, 12, 190) * dt * smooth(t * 1.4);
			if (level >= top - 4) { state = "float"; root.classList.add("ready"); if (keyboard) buoy.focus({ preventScroll: true }); }
		} else if (state === "float") {
			level = lerp(level, top, toward(1.5, dt));
		} else {
			flow = Math.min(flow + 260 * dt, H * 0.42);
			level -= (calm ? 4000 : flow) * dt;
		}
		rising = calm ? 0 : (before - level) / dt;
		heaveV += (-heave * 45 - heaveV * 6) * dt;
		heave += heaveV * dt;

		const edge = H - hole.y; // height of the footer otter above the bottom of the window
		if (!afloat && !landed && level > edge + 2) {
			afloat = true;
			button.dataset.tide = "plugged";
			if (calm) {
				// No ride up: start on the surface at full size
				size = full();
				nodes.forEach((o, i) => { o.x = o.px = hole.x + (i - 5) * GAP * size; o.y = o.py = H - level; });
				Object.assign(ring, { x: ringHome(), y: H - level });
			}
		}
		const grown = lerp(pose().k, full(), smooth((level - edge) / (top * 0.8 - edge)));
		if (!(calm && state !== "drain") && (state !== "float" || size < full())) size = grown;

		const n = 4;
		for (let i = 0; i < n; i++) {
			const d = dt / n;
			for (let c = 0; c <= COLS; c++) {
				const l = h[Math.max(0, c - 1)];
				const r = h[Math.min(COLS, c + 1)];
				hv[c] = (hv[c] + ((l + r - 2 * h[c]) * 520 - h[c] * 8) * d) * Math.exp(-1.7 * d);
			}
			for (let c = 0; c <= COLS; c++) h[c] = clamp(h[c] + hv[c] * d, -80, 80);
			if (held) { held.x = lerp(held.x, held.tx, toward(26, d)); held.y = lerp(held.y, held.ty, toward(26, d)); }
			if (afloat) step(d);
		}
		if (!afloat) {
			const p = pose();
			nodes.forEach((o, i) => { o.x = o.px = p.x + i * GAP * p.k * dir; o.y = o.py = p.y; });
		}
		// Going down the drain: settle back into the footer
		if (state === "drain" && afloat && level < edge + 46) {
			const p = pose();
			landing = Math.min(1, landing + dt * 2.6);
			const k = smooth(landing);
			nodes.forEach((o, i) => { o.x = o.px = lerp(o.x, p.x + i * GAP * p.k * dir, k); o.y = o.py = lerp(o.y, p.y, k); });
			size = lerp(size, p.k, k);
			if (landing >= 1 && !landed) {
				landed = true;
				afloat = false;
				button.dataset.tide = "back";
			}
		}
		shown = clamp(shown + (afloat ? dt : -dt) * 7);
		mood(dt);
		if (state === "drain") { if (level < edge) tug = null; }
		moveChain(dt);

		for (const d of drops) { d.vy += 900 * dt; d.x += d.vx * dt; d.y += d.vy * dt; }
		drops = drops.filter((d) => d.y < surf(d.x) + 5);
		draw();

		const [a, b] = [headAt(), along(0.78)];
		const w = Math.hypot(b.x - a.x, b.y - a.y) + 70 * size;
		handle.style.width = `${w}px`;
		handle.style.height = `${84 * size}px`;
		handle.style.transform = `translate(${(a.x + b.x) / 2 - w / 2}px, ${(a.y + b.y) / 2 - 42 * size}px) rotate(${Math.atan2(b.y - a.y, b.x - a.x)}rad)`;
		buoy.style.transform = `translate(${ring.x - 26}px, ${ring.y - 26}px)`;
	};

	const draw = () => {
		const dark = document.documentElement.dataset.theme === "dark";
		ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		ctx.clearRect(0, 0, W, H);
		const y0 = H - level;
		const stepX = Math.max(8, W / 110);
		if (level > -40) {
			ctx.beginPath();
			ctx.moveTo(0, H + 90);
			for (let x = 0; x <= W + stepX; x += stepX) ctx.lineTo(x, y0 + heave * 0.6 - 9 + (calm ? 0 : Math.sin(x * 0.012 - t * 0.9) * 5) * clamp(level / 120));
			ctx.lineTo(W, H + 90);
			ctx.fillStyle = dark ? "rgb(60 170 172 / .2)" : "rgb(110 200 196 / .38)";
			ctx.fill();
		}
		if (shown > 0) drawOtter();
		ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		const g = ctx.createLinearGradient(0, y0, 0, H);
		const tint = dark ? [[38, 150, 152, 0.4], [10, 70, 92, 0.62], [5, 38, 58, 0.8]] : [[64, 178, 173, 0.42], [28, 128, 142, 0.56], [12, 82, 108, 0.74]];
		tint.forEach((c, i) => g.addColorStop(i / 2, `rgb(${c[0]} ${c[1]} ${c[2]} / ${c[3]})`));
		const crest = () => { for (let x = 0; x <= W + stepX; x += stepX) x ? ctx.lineTo(x, surf(x)) : ctx.moveTo(x, surf(x)); };
		ctx.beginPath(); crest(); ctx.lineTo(W + stepX, H + 90); ctx.lineTo(0, H + 90); ctx.fillStyle = g; ctx.fill();
		// bright skin of the water, with a softer band just under it
		ctx.lineCap = "round";
		ctx.beginPath(); crest(); ctx.lineWidth = 2; ctx.strokeStyle = dark ? "rgb(190 240 238 / .65)" : "rgb(255 255 255 / .85)"; ctx.stroke();
		ctx.save(); ctx.translate(0, 5); ctx.beginPath(); crest(); ctx.lineWidth = 7; ctx.strokeStyle = "rgb(255 255 255 / .1)"; ctx.stroke(); ctx.restore();
		if (state === "drain" && level > 10) {
			// the whirlpool over the drain
			const s = surf(hole.x);
			const k = clamp(flow / 160) * clamp(level / 90);
			ctx.strokeStyle = `rgb(255 255 255 / ${0.4 * k})`;
			ctx.lineWidth = 1.8;
			for (let i = 0; i < 5; i++) {
				const y = s + ((hole.y - s) * (i + 0.6)) / 5;
				const r = lerp(34, 7, i / 4) * k;
				ctx.beginPath(); ctx.ellipse(hole.x + Math.sin(t * 9 + i) * 3, y, r, r * 0.26, 0, t * 12 + i * 1.7, t * 12 + i * 1.7 + 4.2); ctx.stroke();
			}
		}
		ctx.fillStyle = dark ? "rgb(170 226 226 / .85)" : "rgb(150 214 211 / .95)";
		for (const d of drops) { ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, 7); ctx.fill(); }
		ctx.globalAlpha = clamp((state === "drain" ? level - 10 : level - 20) / 60);
		drawChain();
		drawRing();
		ctx.globalAlpha = 1;
	};

	let last = performance.now();
	const loop = (now: number) => {
		const dt = Math.min(0.034, (now - last) / 1000);
		last = now;
		if (dt > 0) tick(dt);
		if (state === "drain" && level < -90 && (landed || hole.y > H || hole.y < 0)) {
			finish();
			if (keyboard) button.focus({ preventScroll: true });
			return;
		}
		requestAnimationFrame(loop);
	};
	requestAnimationFrame(loop);
}
