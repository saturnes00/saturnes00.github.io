(() => {
	const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
	const $ = (s, r = document) => r.querySelector(s);
	const NS = "http://www.w3.org/2000/svg";
	const el = (nom, attrs = {}) => {
		const e = document.createElementNS(NS, nom);
		for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
		return e;
	};

	/* le chat : son icône en tracés, les yeux en trous, des pupilles qui bougent derrière */

	const { l, h, corps, plein, yeux } = CHAT;
	const svg = el("svg", { viewBox: `0 0 ${l} ${h}` });
	const pupilles = yeux.map((o, i) => {
		const [cx, cy, rx, ry] = o.pupille, [large, haut] = o.course;
		const p = el("ellipse", { rx, ry, class: "pupille" });
		svg.appendChild(p);
		// le troisième oeil suit un peu plus lentement
		const [dcx, dcy, rond, dlarge, dhaut] = o.dilatee;
		// deux états : l'ovale, et le grand rond quand on est sur lui
		const ovale = { cx, cy, large, haut, sx: 1, sy: 1 };
		const dilate = { cx: dcx, cy: dcy, large: dlarge, haut: dhaut, sx: rond / rx, sy: rond / ry };
		return { p, ovale, dilate, raideur: i === 2 ? 11 : 18, x: 0, y: 0, vx: 0, vy: 0, pose: "" };
	});
	svg.appendChild(el("path", { d: corps, class: "corps", "fill-rule": "evenodd" }));
	const chat = $(".chat");
	chat.appendChild(svg);

	// un clic : les pupilles rapetissent un instant, comme un chat surpris
	let surpris = -1e9, taille = 1, rondeur = 0;
	chat.addEventListener("click", () => { surpris = performance.now(); reprendre(); });

	// ce qu'il regarde : la souris, le doigt, ou l'élément atteint au clavier
	let cible = null;
	const viser = (e) => { cible = { x: e.clientX, y: e.clientY }; };
	addEventListener("pointermove", viser);
	addEventListener("pointerdown", viser);
	addEventListener("focusin", (e) => { if (e.target.matches(":focus-visible")) cible = { element: e.target }; });

	// la boucle s'arrête quand tout est posé, et repart au moindre geste
	let avant, tourne = false, calmes = 0;
	const suivre = (t) => {
		let bouge = t - surpris < 500;
		const dt = Math.min(Math.max(t - avant, 0), 50) / 1000, r = svg.getBoundingClientRect(), k = r.width / l;
		avant = t;
		let x, y;
		if (cible && !calme) {
			const c = cible.element?.getBoundingClientRect();
			x = c ? c.left + c.width / 2 : cible.x;
			y = c ? c.top + c.height / 2 : cible.y;
		}
		taille += ((t - surpris < 450 ? .7 : 1) - taille) * (1 - Math.exp(-dt * 14));
		// quand on est sur lui, ses pupilles se dilatent
		const dessus = x > r.left && x < r.right && y > r.top && y < r.bottom;
		rondeur += (dessus - rondeur) * (1 - Math.exp(-dt * 9));
		for (const e of pupilles) {
			const o = {};
			for (const c in e.ovale) o[c] = e.ovale[c] + (e.dilate[c] - e.ovale[c]) * rondeur;
			let bx = 0, by = 0;
			if (x !== undefined) {
				// de 0 au centre de l'oeil à 1 très loin, sans à-coup : la pupille reste dans sa course
				// de près, il réagit à de plus petits gestes
				const dx = x - (r.left + o.cx * k), dy = y - (r.top + o.cy * k), d = Math.hypot(dx, dy, r.width * (.3 - .16 * rondeur));
				bx = dx / d * o.large; by = dy / d * o.haut;
			}
			// un ressort amorti : il arrive en douceur et ne dépasse jamais
			const w = e.raideur, f = Math.exp(-w * dt);
			const ax = e.x - bx, ay = e.y - by, cx = (e.vx + w * ax) * dt, cy = (e.vy + w * ay) * dt;
			e.x = bx + (ax + cx) * f; e.vx = (e.vx - w * cx) * f;
			e.y = by + (ay + cy) * f; e.vy = (e.vy - w * cy) * f;
			// on ne touche au dessin que si ça se voit
			const pose = `translate(${(o.cx + e.x).toFixed(2)} ${(o.cy + e.y).toFixed(2)}) scale(${(taille * o.sx).toFixed(3)} ${(taille * o.sy).toFixed(3)})`;
			if (pose !== e.pose) { e.pose = pose; e.p.setAttribute("transform", pose); bouge = true; }
		}
		calmes = bouge ? 0 : calmes + 1;
		tourne = calmes < 12;
		if (tourne) requestAnimationFrame(suivre);
	};
	const reprendre = () => {
		calmes = 0;
		if (tourne) return;
		tourne = true; avant = performance.now();
		requestAnimationFrame(suivre);
	};
	for (const geste of ["pointermove", "pointerdown", "focusin", "scroll", "resize"]) addEventListener(geste, reprendre, { passive: true });
	reprendre();

	/* en bas, le même chat qui dort : sans trous, les yeux fermés en un trait */

	const dort = el("svg", { viewBox: `0 0 ${l} ${h}` });
	dort.appendChild(el("path", { d: plein, fill: "#fff" }));
	for (const o of yeux) {
		const [xg, yg, xd, yd, bas] = o.coins;
		const creux = 2 * bas - (yg + yd) / 2;
		dort.appendChild(el("path", {
			d: `M${xg} ${yg}Q${(xg + xd) / 2} ${creux} ${xd} ${yd}`,
			fill: "none", stroke: "#000", "stroke-width": 16, "stroke-linecap": "round",
		}));
	}
	// son troisième oeil, qui s'ouvre au survol du pied
	const t = yeux[2], [tcx, tcy, trx, try_] = t.pupille;
	const troisieme = el("g", { class: "troisieme" });
	troisieme.appendChild(el("path", { d: t.d, fill: "#000" }));
	troisieme.appendChild(el("ellipse", { cx: tcx, cy: tcy, rx: trx, ry: try_, fill: "#fff" }));
	dort.appendChild(troisieme);
	$(".chat-dort")?.appendChild(dort);

	/* la palette : survoler montre le code, cliquer le copie */

	const code = $(".code");
	document.querySelectorAll(".pastilles button").forEach((b) => {
		const hex = b.style.getPropertyValue("--c");
		const montrer = () => { code.textContent = hex; };
		b.addEventListener("pointerenter", montrer);
		b.addEventListener("focus", montrer);
		b.addEventListener("click", async () => {
			try { await navigator.clipboard.writeText(hex); code.textContent = hex + " copié"; } catch { code.textContent = hex; }
		});
	});
})();
