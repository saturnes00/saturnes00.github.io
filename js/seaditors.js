(() => {
	const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
	const $ = (s) => document.querySelector(s);

	/* le logo : l'étoile 36.504 du générateur de Seaditors, qui ondule sur place */

	const toile = $(".bete canvas"), etoile = window.Abysse?.vitrine(toile);
	if (etoile) {
		const COTE = 64, TAILLE = 29 / COTE, POSE = 4.9;
		let souris = null, lampe = 0;
		const viser = (e) => { souris = [e.clientX, e.clientY]; };
		addEventListener("pointermove", viser);
		addEventListener("pointerdown", viser);
		let depart, visible = true;
		new IntersectionObserver(([x]) => { visible = x.isIntersecting; }).observe(toile);
		const dessiner = (t) => {
			depart ??= t;
			if (visible) {
				const r = toile.getBoundingClientRect(), k = COTE / r.width;
				// ses lignes s'écartent là où passe la souris, comme sur le site
				const pres = souris && souris[0] > r.left && souris[0] < r.right && souris[1] > r.top && souris[1] < r.bottom;
				lampe += ((pres ? 1 : 0) - lampe) * .1;
				const vers = souris ? [(souris[0] - r.left) * k, COTE - (souris[1] - r.top) * k] : undefined;
				// elle va et vient autour de sa pose, sans jamais s'en éloigner
				etoile(36.504, POSE + Math.sin((t - depart) / 2600) * .9, TAILLE, { souris: vers, lampe });
			}
			if (!calme) requestAnimationFrame(dessiner);
		};
		requestAnimationFrame(dessiner);
	} else {
		const image = new Image();
		image.src = "images/favicon-seaditors.svg"; image.alt = "";
		toile.replaceWith(image);
	}

	/* Crunch Crab : une image, une trame, deux couleurs */

	const BAYER = [0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22, 3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21];
	const trameuse = $(".trameuse"), vue = trameuse.querySelector("canvas"), grain = trameuse.querySelector("[type=range]"), mot = trameuse.querySelector(".compte");
	const modes = trameuse.querySelectorAll("[data-mode]");
	let mode = "points", source = null, paysage = null;

	// l'image de départ : une lune sur la mer, dessinée ici
	const mer = (l, h) => {
		const c = document.createElement("canvas"), x = c.getContext("2d"), horizon = h * .62, lune = [l * .64, h * .34], rayon = h * .21;
		c.width = l; c.height = h;
		const ciel = x.createLinearGradient(0, 0, 0, horizon);
		ciel.addColorStop(0, "#050505"); ciel.addColorStop(1, "#6a6a6a");
		x.fillStyle = ciel; x.fillRect(0, 0, l, horizon);
		const halo = x.createRadialGradient(...lune, rayon, ...lune, rayon * 3);
		halo.addColorStop(0, "rgba(255,255,255,.4)"); halo.addColorStop(1, "rgba(255,255,255,0)");
		x.fillStyle = halo; x.fillRect(0, 0, l, horizon);
		const boule = x.createRadialGradient(lune[0] - rayon * .4, lune[1] - rayon * .4, 0, ...lune, rayon * 1.25);
		boule.addColorStop(0, "#fff"); boule.addColorStop(.6, "#ddd"); boule.addColorStop(1, "#555");
		x.fillStyle = boule; x.beginPath(); x.arc(...lune, rayon, 0, 7); x.fill();
		for (let y = Math.floor(horizon); y < h; y++) {
			const p = (y - horizon) / (h - horizon), onde = Math.sin(p * p * 26) * .5 + .5;
			const reflet = x.createLinearGradient(0, 0, l, 0), large = .1 + p * .16 + onde * .05, clair = Math.round(60 + 170 * onde * (1 - p * .5)), fond = Math.round(14 + 40 * onde * (1 - p));
			reflet.addColorStop(0, `rgb(${fond},${fond},${fond})`);
			reflet.addColorStop(.64 - large, `rgb(${fond},${fond},${fond})`);
			reflet.addColorStop(.64, `rgb(${clair},${clair},${clair})`);
			reflet.addColorStop(Math.min(.64 + large, 1), `rgb(${fond},${fond},${fond})`);
			x.fillStyle = reflet; x.fillRect(0, y, l, 1);
		}
		return c;
	};

	const petit = document.createElement("canvas"), px = petit.getContext("2d", { willReadFrequently: true });
	const tramer = () => {
		const L = trameuse.clientWidth, H = Math.round(L * .5), g = mode === "rien" ? 1 : Number(grain.value);
		if (!L) return;
		// l'image de départ n'est dessinée qu'une fois par taille
		if (!source && paysage?.width !== L) paysage = mer(L, H);
		const img = source || paysage;
		vue.width = L; vue.height = H;
		petit.width = Math.ceil(L / g); petit.height = Math.ceil(H / g);
		// l'image remplit le cadre, centrée
		const e = Math.max(L / img.width, H / img.height) / g, l = img.width * e, h = img.height * e;
		px.fillStyle = "#000"; px.fillRect(0, 0, petit.width, petit.height);
		px.drawImage(img, (L / g - l) / 2, (H / g - h) / 2, l, h);
		if (mode !== "rien") {
			const pixels = px.getImageData(0, 0, petit.width, petit.height), d = pixels.data;
			for (let i = 0, n = 0; i < d.length; i += 4, n++) {
				const x = n % petit.width, y = Math.floor(n / petit.width);
				const gris = (d[i] * .299 + d[i + 1] * .587 + d[i + 2] * .114) / 255;
				const seuil = mode === "points" ? (BAYER[(y % 8) * 8 + x % 8] + .5) / 64 : ([.5, 2.5, 3.5, 1.5][y % 4] + (x % 2) * .25) / 4;
				d[i] = d[i + 1] = d[i + 2] = gris > seuil ? 255 : 0;
			}
			px.putImageData(pixels, 0, 0);
		}
		const v = vue.getContext("2d");
		v.imageSmoothingEnabled = false;
		v.drawImage(petit, 0, 0, petit.width * g, petit.height * g);
		grain.style.setProperty("--v", (grain.value - grain.min) / (grain.max - grain.min) * 100 + "%");
	};
	modes.forEach((b) => b.addEventListener("click", () => {
		mode = b.dataset.mode;
		modes.forEach((x) => x.setAttribute("aria-pressed", x === b));
		tramer();
	}));
	grain.addEventListener("input", tramer);
	trameuse.querySelector("[type=file]").addEventListener("change", async (e) => {
		const fichier = e.target.files[0];
		if (!fichier) return;
		try {
			const grande = await createImageBitmap(fichier), e2 = Math.min(1, 1600 / Math.max(grande.width, grande.height));
			source = document.createElement("canvas");
			source.width = Math.max(1, Math.round(grande.width * e2)); source.height = Math.max(1, Math.round(grande.height * e2));
			source.getContext("2d").drawImage(grande, 0, 0, source.width, source.height);
			vue.setAttribute("aria-label", "Ton image, tramée en noir et blanc");
			mot.textContent = "Et voilà. Ton image reste sur ta machine.";
			tramer();
		} catch { mot.textContent = "Je n'arrive pas à lire ce fichier. Essaie un JPEG ou un PNG."; }
	});

	/* PixelShell : une feuille de 32 x 16 */

	const COL = 32, LIG = 16;
	const ESCARGOT = [
		".......XXXXX....", ".....XXXXXXXXX..", "....XX......XXX.", "...XX.XXXXXX.XXX", "...X.XX....XX.XX", "...X.X.XXXX.X.XX",
		"X.XX.X.X..X.X.XX", "X.XX.X.XX.X.X.XX", "XXXX.XX..XX.XXX.", ".XXXX.XXXX.XXX..", "XX..XX....XXX...", "X.X.X.XXXXXX....",
	];
	const feuille = $(".feuille"), papier = feuille.querySelector("canvas"), f = papier.getContext("2d"), info = feuille.querySelector(".compte");
	const cases = new Uint8Array(COL * LIG);
	ESCARGOT.forEach((r, j) => [...r].forEach((c, i) => { cases[(j + 2) * COL + i + 8] = c === "X"; }));
	let cote = 0, symetrie = false, encre = 1, derniere = null, curseur = null;
	const peindre = () => {
		f.fillStyle = "#000"; f.fillRect(0, 0, papier.width, papier.height);
		for (let j = 0; j < LIG; j++) for (let i = 0; i < COL; i++) {
			f.fillStyle = cases[j * COL + i] ? "#fff" : "#1c1c1c";
			f.fillRect(i * cote, j * cote, cote - 1, cote - 1);
		}
		if (symetrie) { f.fillStyle = "#8c8c8c"; f.fillRect(COL / 2 * cote - 1, 0, 1, papier.height); }
		if (curseur) { f.strokeStyle = cases[curseur[1] * COL + curseur[0]] ? "#000" : "#fff"; f.lineWidth = 2; f.strokeRect(curseur[0] * cote + 2, curseur[1] * cote + 2, cote - 5, cote - 5); }
	};
	const poser = (i, j) => {
		if (i < 0 || j < 0 || i >= COL || j >= LIG) return;
		cases[j * COL + i] = encre;
		if (symetrie) cases[j * COL + COL - 1 - i] = encre;
	};
	const ou = (e) => { const r = papier.getBoundingClientRect(); return [Math.floor((e.clientX - r.left) / cote), Math.floor((e.clientY - r.top) / cote)]; };
	papier.addEventListener("pointerdown", (e) => {
		if (e.button) return;
		papier.setPointerCapture(e.pointerId);
		const [i, j] = ou(e);
		// la première case décide : on pose sur du vide, on efface sur du plein
		encre = cases[j * COL + i] ? 0 : 1;
		curseur = null; derniere = [i, j];
		poser(i, j); peindre();
	});
	papier.addEventListener("pointermove", (e) => {
		if (!derniere) return;
		// un trait continu, même si la souris va vite
		const [a, b] = derniere, [i, j] = ou(e), n = Math.max(Math.abs(i - a), Math.abs(j - b));
		for (let k = 1; k <= n; k++) poser(Math.round(a + (i - a) * k / n), Math.round(b + (j - b) * k / n));
		if (n) { derniere = [i, j]; peindre(); }
	});
	for (const fin of ["pointerup", "pointercancel"]) papier.addEventListener(fin, () => { derniere = null; });
	papier.addEventListener("keydown", (e) => {
		const pas = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
		if (!pas && e.key !== " ") return;
		e.preventDefault();
		if (!curseur) curseur = [COL / 2, LIG / 2];
		else if (pas) curseur = [Math.min(Math.max(curseur[0] + pas[0], 0), COL - 1), Math.min(Math.max(curseur[1] + pas[1], 0), LIG - 1)];
		const n = curseur[1] * COL + curseur[0];
		if (!pas) { encre = cases[n] ? 0 : 1; poser(...curseur); }
		info.textContent = `Colonne ${curseur[0] + 1}, ligne ${curseur[1] + 1}\u00a0: ${cases[n] ? "pleine" : "vide"}.`;
		peindre();
	});
	papier.addEventListener("blur", () => { curseur = null; peindre(); });
	feuille.querySelector("[data-action=symetrie]").addEventListener("click", (e) => {
		symetrie = !symetrie;
		e.currentTarget.setAttribute("aria-pressed", symetrie);
		peindre();
	});
	feuille.querySelector("[data-action=vider]").addEventListener("click", () => { cases.fill(0); info.textContent = "Feuille vide."; peindre(); });
	feuille.querySelector("[data-action=garder]").addEventListener("click", () => {
		// 20 pixels par case, sur fond transparent
		const c = document.createElement("canvas"), x = c.getContext("2d"), lien = document.createElement("a");
		c.width = COL * 20; c.height = LIG * 20;
		x.fillStyle = "#fff";
		cases.forEach((v, n) => { if (v) x.fillRect(n % COL * 20, Math.floor(n / COL) * 20, 20, 20); });
		lien.href = c.toDataURL("image/png"); lien.download = "mon-dessin.png";
		lien.click();
		info.textContent = "Ton dessin est dans tes téléchargements.";
	});

	trameuse.hidden = feuille.hidden = false;
	let large = 0;
	const tailler = () => {
		if (feuille.clientWidth === large) return;
		large = feuille.clientWidth;
		cote = Math.max(Math.floor(large / COL), 1);
		papier.width = COL * cote; papier.height = LIG * cote;
		peindre(); tramer();
	};
	new ResizeObserver(tailler).observe(feuille);
	tailler();

	/* les trois à venir et celle du pied : endormies, elles bougent quand on passe dessus */

	for (const c of document.querySelectorAll("canvas[data-graine]")) {
		const x = c.getContext("2d"), graine = Number(c.dataset.graine);
		let temps = Number(c.dataset.pose || 3), dessus = false, eveil = 0, avant = 0;
		const dessiner = () => window.Abysse?.dessiner(x, graine, temps, .4, { prof: .9 * (1 - eveil) });
		const vivre = (t) => {
			const dt = Math.min(t - avant, 50) / 1000;
			avant = t;
			eveil += ((dessus ? 1 : 0) - eveil) * (1 - Math.exp(-dt * 6));
			temps += dt * eveil * 2;
			dessiner();
			if (dessus || eveil > .01) requestAnimationFrame(vivre); else avant = 0;
		};
		const zone = c.closest(".pied") || c;
		zone.addEventListener("pointerenter", () => {
			if (calme) return;
			dessus = true;
			if (!avant) { avant = performance.now(); requestAnimationFrame(vivre); }
		});
		zone.addEventListener("pointerleave", () => { dessus = false; });
		dessiner();
	}
})();
