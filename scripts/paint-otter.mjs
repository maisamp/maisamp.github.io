// Paints the footer otter, hair by hair, as separate parts that src/scripts/high-tide.ts bends and moves.
// Only needed if you want to change how the otter looks:  node scripts/paint-otter.mjs
import { mkdirSync } from "node:fs";
import sharp from "sharp";

const OUT = new URL("../src/assets/otter/", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });

let seed = 11;
const rnd = (a = 0, b = 1) => a + (b - a) * ((seed = (seed * 16807) % 2147483647) / 2147483647);
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => a.map((v, i) => lerp(v, b[i], clamp(t)));
const css = (c, k = 1) => `rgb(${c.map((v) => Math.round(clamp(v * k, 0, 255))).join(" ")})`;
const table = (pts) => (x) => {
	let i = 1;
	while (i < pts.length - 1 && x > pts[i][0]) i++;
	const [a, b] = [pts[i - 1], pts[i]];
	const t = smooth(a[0], b[0], x);
	return Array.isArray(a[1]) ? mix(a[1], b[1], t) : lerp(a[1], b[1], t);
};

// One hair: a thin leaf from its root to its tip, slightly curved
const hair = (x, y, ang, len, w, fill, op = 1, bend = 0) => {
	const c = Math.cos(ang), s = Math.sin(ang);
	const p = (d, o) => `${(x + c * d - s * o).toFixed(1)} ${(y + s * d + c * o).toFixed(1)}`;
	return `<path d="M${p(0, -w * 0.3)}Q${p(len * 0.45, bend - w)} ${p(len, bend)}Q${p(len * 0.45, bend + w)} ${p(0, w * 0.3)}Z" fill="${fill}"${op < 1 ? ` opacity="${op.toFixed(2)}"` : ""}/>`;
};
// Lets a limb melt into the body where it joins
const fade = (s, w, h, a, b) => `<linearGradient id="f" gradientUnits="userSpaceOnUse" x1="${a}" y1="0" x2="${b}" y2="0"><stop stop-color="#000"/><stop offset="1" stop-color="#fff"/></linearGradient><mask id="m" maskUnits="userSpaceOnUse" x="0" y="0" width="${w}" height="${h}"><rect width="${w}" height="${h}" fill="url(#f)"/></mask><g mask="url(#m)">${s}</g>`;
const save = async (name, w, h, body, out) => {
	const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs><filter id="b8"><feGaussianBlur stdDeviation="8"/></filter><filter id="b4"><feGaussianBlur stdDeviation="4"/></filter></defs>${body}</svg>`;
	const { size } = await sharp(Buffer.from(svg), { limitInputPixels: false, unlimited: true }).resize(out).webp({ quality: 84, alphaQuality: 90 }).toFile(`${OUT}${name}.webp`);
	console.log(name, `${(size / 1024).toFixed(1)} kB`);
};

/* ---- Body and tail, straight, neck on the left, belly up ---- */
{
	const W = 1400, H = 380, cy = H / 2;
	const r = table([[0, 84], [0.1, 112], [0.32, 140], [0.52, 136], [0.66, 104], [0.74, 58], [0.86, 40], [0.96, 24], [1, 8]]);
	const across = table([[0, rgb("#80634f")], [0.24, rgb("#9c7c62")], [0.52, rgb("#6b4c3a")], [0.8, rgb("#432c21")], [1, rgb("#291a14")]]);
	const tone = (u, v) => {
		let c = across((v + 1) / 2);
		c = mix(c, rgb("#d3bb9d"), (1 - smooth(0.02, 0.24, u)) * (0.75 - v * 0.35));
		return mix(c, rgb("#3a261d"), smooth(0.62, 0.8, u) * 0.6);
	};
	const X = (u) => 24 + u * (W - 60);
	let top = "", bot = "";
	for (let i = 0; i <= 80; i++) {
		const u = i / 80;
		top += `L${X(u).toFixed(1)} ${(cy - r(u)).toFixed(1)}`;
		bot = `L${X(u).toFixed(1)} ${(cy + r(u)).toFixed(1)}` + bot;
	}
	let s = `<path d="M${(top + bot).slice(1)}Z" fill="#4a3226"/>`;
	const N = 11000;
	for (let i = 0; i < N; i++) {
		// from the tail forward, so each row of hair lies over the one behind it
		const u = clamp(1 - i / N + rnd(-0.02, 0.02), 0, 0.985), v = rnd(-1, 1), y = cy + v * r(u) * 0.97;
		s += hair(X(u), y, v * Math.abs(v) * 0.3 + rnd(-0.16, 0.16), rnd(24, 58) * (u > 0.8 ? 0.7 : 1), rnd(1.6, 4), css(tone(u, v), rnd(0.8, 1.2)), 1, rnd(-4, 4));
	}
	// wet clumps, then the light catching the belly
	for (let i = 0; i < 700; i++) { const u = rnd(0.03, 0.95), v = rnd(-0.8, 0.95); s += hair(X(u), cy + v * r(u), v * 0.2 + rnd(-0.12, 0.12), rnd(40, 80), rnd(1.5, 3), "#1f130e", rnd(0.12, 0.4), rnd(-6, 6)); }
	for (let i = 0; i < 620; i++) { const u = rnd(0.04, 0.68), v = -0.5 + rnd(-0.28, 0.28) * rnd(0.3, 1); s += hair(X(u), cy + v * r(u), rnd(-0.14, 0.1), rnd(26, 64), rnd(1, 2.2), "#f0dcc4", rnd(0.18, 0.5), rnd(-4, 4)); }
	await save("body", W, H, s, 700);
}

/* ---- Head: skull and ears, then the muzzle as its own layer so the face can turn a little ---- */
{
	const W = 640, H = 560, cx = 320, cy = 285;
	// radius of the skull at an angle: broad cheeks, flat crown
	const R = (a) => { const c = Math.cos(a), s = Math.sin(a); return 1 / Math.pow(Math.pow(Math.abs(c) / 236, 2.3) + Math.pow(Math.abs(s) / (s < 0 ? 192 : 200), 2.3), 1 / 2.3); };
	const tone = (x, y) => {
		const dx = (x - cx) / 236, dy = (y - cy) / 200;
		let c = mix(rgb("#cdb497"), rgb("#7a5b45"), smooth(-0.05, -0.85, dy) * 0.95);
		c = mix(c, rgb("#e6d3ba"), smooth(0.05, 0.6, dy) * (1 - Math.abs(dx) * 0.6));
		c = mix(c, rgb("#8f7058"), smooth(0.62, 1, Math.abs(dx)) * 0.6);
		c = mix(c, rgb("#a98b70"), Math.exp(-((Math.abs(dx) - 0.42) ** 2 * 22 + (dy + 0.12) ** 2 * 26)) * 0.75); // around the eyes
		return mix(c, rgb("#5b4232"), smooth(0.35, 1.05, dx * 0.55 + dy * 0.75) * 0.5); // shaded side
	};
	let s = "";
	for (const d of [-1, 1]) {
		const ex = cx + d * 205, ey = cy - 118;
		s += `<ellipse cx="${ex}" cy="${ey}" rx="40" ry="36" fill="#4c3427"/><ellipse cx="${ex - d * 3}" cy="${ey + 5}" rx="21" ry="19" fill="#2b1b15"/>`;
		for (let i = 0; i < 260; i++) { const a = rnd(0, 6.283), q = rnd(20, 38); s += hair(ex + Math.cos(a) * q, ey + Math.sin(a) * q * 0.9, a + rnd(-0.6, 0.6), rnd(9, 20), rnd(1.2, 2.6), css(rgb("#7a5a45"), rnd(0.7, 1.25))); }
	}
	let o = "";
	for (let i = 0; i < 90; i++) { const a = (i / 90) * 6.2832, q = R(a) - 6; o += `L${(cx + Math.cos(a) * q).toFixed(1)} ${(cy + Math.sin(a) * q).toFixed(1)}`; }
	s += `<path d="M${o.slice(1)}Z" fill="#8a6c55"/>`;
	const N = 9500, nx = cx, ny = cy + 40;
	for (let i = 0; i < N; i++) {
		// outside in, combed away from the nose
		const a = rnd(0, 6.2832), k = Math.sqrt(1 - i / N) * rnd(0.93, 1), q = R(a) * k;
		const x = cx + Math.cos(a) * q, y = cy + Math.sin(a) * q;
		const far = Math.hypot(x - nx, y - ny) / 200;
		s += hair(x, y, Math.atan2(y - ny, x - nx) + rnd(-0.28, 0.28), lerp(12, 34, clamp(far)) * rnd(0.7, 1.25), rnd(1.3, 3.2), css(tone(x, y), rnd(0.84, 1.16)), 1, rnd(-3, 3));
	}
	for (let i = 0; i < 240; i++) { const a = rnd(-2.7, -1.2), q = R(a) * rnd(0.5, 0.92), x = cx + Math.cos(a) * q, y = cy + Math.sin(a) * q; s += hair(x, y, Math.atan2(y - ny, x - nx) + rnd(-0.2, 0.2), rnd(18, 38), rnd(0.9, 1.8), "#f3e2cc", rnd(0.15, 0.42)); }
	await save("head", W, H, s, 320);

	// muzzle, drawn on the same canvas size so the two line up
	let m = `<ellipse cx="${cx}" cy="${cy + 112}" rx="66" ry="42" fill="#cdb799"/>`;
	for (let i = 0; i < 700; i++) { const a = rnd(0, 6.283), q = Math.sqrt(rnd()); const x = cx + Math.cos(a) * q * 66, y = cy + 112 + Math.sin(a) * q * 40; m += hair(x, y, Math.PI / 2 + (x - cx) / 90 + rnd(-0.3, 0.3), rnd(9, 20), rnd(1.2, 2.4), css(rgb("#d3bfa3"), rnd(0.8, 1.1))); }
	m += `<path d="M${cx - 62} ${cy + 104}Q${cx - 28} ${cy + 124} ${cx} ${cy + 98}Q${cx + 28} ${cy + 124} ${cx + 62} ${cy + 104}" stroke="#3a261f" stroke-width="13" fill="none" stroke-linecap="round" opacity=".75" filter="url(#b4)"/>`;
	for (const d of [-1, 1]) {
		const px = cx + d * 50, py = cy + 64;
		m += `<ellipse cx="${px}" cy="${py}" rx="60" ry="44" fill="#e2d0b8"/>`;
		for (let i = 0; i < 1500; i++) {
			const a = rnd(0, 6.283), q = Math.sqrt(1 - i / 1500), x = px + Math.cos(a) * q * 60, y = py + Math.sin(a) * q * 44;
			const c = mix(mix(rgb("#f1e4d1"), rgb("#c5aa8c"), smooth(-0.1, 1, Math.sin(a) * q)), rgb("#a58a70"), smooth(0.5, 1, q) * 0.35);
			m += hair(x, y, Math.atan2(y - (cy + 40), x - cx) + rnd(-0.3, 0.3), rnd(8, 19), rnd(1.1, 2.2), css(c, rnd(0.9, 1.08)));
		}
		for (let i = 0; i < 16; i++) m += `<circle cx="${px + d * rnd(-16, 34)}" cy="${py + rnd(-16, 20)}" r="2.2" fill="#5a4334" opacity=".75"/>`;
		for (let i = 0; i < 15; i++) {
			const y = py + rnd(-16, 22), x = px + d * rnd(4, 34), L = rnd(110, 205), up = lerp(-34, 74, (y - py + 16) / 38) + rnd(-14, 14);
			m += `<path d="M${x} ${y}Q${x + d * L * 0.55} ${y + up * 0.2} ${x + d * L} ${y + up}" stroke="#fbf4ea" stroke-width="2.4" fill="none" stroke-linecap="round" opacity="${rnd(0.55, 0.95).toFixed(2)}"/>`;
		}
	}
	m += `<path d="M${cx} ${cy + 58}V${cy + 88}M${cx - 58} ${cy + 100}Q${cx - 24} ${cy + 116} ${cx} ${cy + 88}Q${cx + 24} ${cy + 116} ${cx + 58} ${cy + 100}" stroke="#3a251e" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
	m += `<path d="M${cx - 46} ${cy + 8}C${cx - 34} ${cy - 10} ${cx + 34} ${cy - 10} ${cx + 46} ${cy + 8}C${cx + 52} ${cy + 32} ${cx + 20} ${cy + 58} ${cx} ${cy + 60}C${cx - 20} ${cy + 58} ${cx - 52} ${cy + 32} ${cx - 46} ${cy + 8}Z" fill="#241a1b"/><path d="M${cx - 27} ${cy + 26}q-12 2-13 14q14 2 20-8ZM${cx + 27} ${cy + 26}q12 2 13 14q-14 2-20-8Z" fill="#0d0809"/><path d="M${cx - 32} ${cy + 6}Q${cx - 4} ${cy - 5} ${cx + 22} ${cy + 3}" stroke="#a8979a" stroke-width="9" fill="none" stroke-linecap="round" opacity=".75" filter="url(#b4)"/><path d="M${cx - 24} ${cy + 5}Q${cx - 6} ${cy} ${cx + 8} ${cy + 2}" stroke="#e9e0e0" stroke-width="3.5" fill="none" stroke-linecap="round" opacity=".8"/>`;
	await save("muzzle", W, H, m, 320);
}

/* ---- Front leg: shoulder on the left, stubby paw on the right ---- */
{
	const W = 360, H = 150, cy = 75, r = table([[0, 48], [0.45, 40], [0.72, 36], [0.9, 38], [1, 22]]);
	const X = (u) => 40 + u * 270;
	let s = `<path d="M${X(0)} ${cy - 40}Q${X(0.5)} ${cy - 34} ${X(0.8)} ${cy - 34}Q${X(1.04)} ${cy - 32} ${X(1.05)} ${cy}Q${X(1.04)} ${cy + 32} ${X(0.8)} ${cy + 34}Q${X(0.5)} ${cy + 34} ${X(0)} ${cy + 40}Q${X(-0.1)} ${cy} ${X(0)} ${cy - 40}Z" fill="#33221b"/>`;
	for (let i = 0; i < 2600; i++) {
		const u = i < 2300 ? clamp(1 - i / 2300 + rnd(-0.05, 0.05), 0, 0.97) : rnd(0.78, 0.98), v = rnd(-1, 1);
		const c = mix(mix(rgb("#8f7059"), rgb("#3b271e"), (v + 1) / 2), rgb("#2e1e19"), smooth(0.55, 0.85, u) * 0.65);
		s += hair(X(u), cy + v * r(u), v * 0.35 * u + rnd(-0.2, 0.2), rnd(14, 32) * (u > 0.8 ? 0.55 : 1), rnd(1.4, 3), css(c, rnd(0.8, 1.22)));
	}
	for (const y of [-17, 0, 17]) s += `<path d="M${X(0.86)} ${cy + y}Q${X(0.95)} ${cy + y * 1.1} ${X(1.03)} ${cy + y * 0.95}" stroke="#170e0c" stroke-width="4" fill="none" stroke-linecap="round" opacity=".8"/>`;
	await save("arm", W, H, fade(s, W, H, 30, 130), 180);
}

/* ---- Hind foot: a long webbed flipper, ankle on the left ---- */
{
	const W = 460, H = 240, ax = 40, ay = 120;
	const toes = [-0.25, -0.13, -0.01, 0.11, 0.23], len = [310, 352, 378, 384, 362];
	const tip = toes.map((a, i) => [ax + Math.cos(a) * len[i], ay + Math.sin(a) * len[i]]);
	let web = `M${ax} ${ay - 44}`;
	tip.forEach(([x, y], i) => { web += i ? `Q${(x + tip[i - 1][0]) / 2 - 26} ${(y + tip[i - 1][1]) / 2} ${x} ${y}` : `Q${ax + 120} ${ay - 84} ${x} ${y}`; });
	web += `Q${ax + 130} ${ay + 92} ${ax} ${ay + 44}Z`;
	let s = `<path d="${web}" fill="#33231d"/>`;
	toes.forEach((a, i) => {
		const n = 460;
		for (let j = 0; j < n; j++) {
			const q = (1 - j / n) * len[i] * 0.93 + 6, o = rnd(-1, 1), w = lerp(26, 13, q / len[i]);
			const c = mix(rgb("#7b5e4c"), rgb("#2a1b16"), (o + 1) / 2);
			s += hair(ax + Math.cos(a) * q - Math.sin(a) * o * w, ay + Math.sin(a) * q + Math.cos(a) * o * w, a + rnd(-0.12, 0.12), rnd(14, 30), rnd(1.3, 2.7), css(c, rnd(0.78, 1.2)));
		}
		s += `<ellipse cx="${tip[i][0]}" cy="${tip[i][1]}" rx="9" ry="5.500" transform="rotate(${a * 57.3} ${tip[i][0]} ${tip[i][1]})" fill="#15100f"/>`;
	});
	for (let j = 0; j < 500; j++) { const v = rnd(-1, 1), q = rnd(-20, 90); s += hair(ax + q, ay + v * 42, rnd(-0.2, 0.2) + v * 0.15, rnd(20, 40), rnd(1.6, 3.2), css(mix(rgb("#7d5f4a"), rgb("#2f1f18"), (v + 1) / 2), rnd(0.8, 1.2))); }
	await save("foot", W, H, fade(s, W, H, 22, 95), 230);
}

/* ---- The whole otter at rest, for the footer button. Same layout as rest() in high-tide.ts ---- */
{
	const uri = async (n) => `data:image/png;base64,${(await sharp(`${OUT}${n}.webp`).png().toBuffer()).toString("base64")}`;
	const [body, head, muzzle, arm, foot] = await Promise.all(["body", "head", "muzzle", "arm", "foot"].map(uri));
	const part = (href, w, h, x, y, rot, k, ox, oy) => `<image href="${href}" width="${w}" height="${h}" transform="translate(${x} ${y}) rotate(${rot}) scale(${k}) translate(${-ox} ${-oy})"/>`;
	const eye = (x) => `<circle cx="${x}" cy="128" r="12" fill="#120c0b"/><circle cx="${x - 4}" cy="123" r="4" fill="#fff"/>`;
	const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="660" height="240" viewBox="-60 -74 330 120">
		${part(foot, 230, 120, 163, -10, -72, 0.27, 20, 60)}${part(arm, 180, 75, 36, -15, -14, 0.29, 20, 37)}
		${part(body, 700, 190, 0, 0, 0, 250 / 670, 12, 95)}
		${part(foot, 230, 120, 165, -4, -50, 0.27, 20, 60)}${part(arm, 180, 75, 33, -2, -34, 0.29, 20, 37)}
		<g transform="translate(-12 -14) scale(.285) translate(-160 -142)"><image href="${head}" width="320" height="280"/><image href="${muzzle}" width="320" height="280"/>${eye(107)}${eye(213)}</g></svg>`;
	await sharp(Buffer.from(svg), { unlimited: true }).resize(330).webp({ quality: 86 }).toFile(`${OUT}rest.webp`);
}
