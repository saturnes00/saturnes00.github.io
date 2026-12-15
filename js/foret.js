(() => {
	const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
	const NS = "http://www.w3.org/2000/svg";
	const el = (nom, attrs, parent) => {
		const e = document.createElementNS(NS, nom);
		for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
		return parent.appendChild(e);
	};

	/* le logo : le Mothman te suit des yeux, et bat des ailes quand on arrive sur lui */

	const { l, h, yeux, poses } = MOTHMAN;
	const dessiner = (parent) => {
		const svg = el("svg", { viewBox: `0 0 ${l} ${h}` }, document.querySelector(parent));
		return { svg, corps: el("path", { d: poses[0] }, svg), pupilles: el("path", {}, svg) };
	};
	const regarder = (bete, dx, dy) => bete.pupilles.setAttribute("d", yeux.map(([x, y]) => `M${x + 2 + dx} ${y + 2 + dy}h2v2h-2z`).join(""));
	const bete = dessiner(".bete");
	regarder(bete, 0, 0);
	// en bas il dort, les yeux en un trait
	const petite = dessiner(".petite-bete"), pied = document.querySelector(".pied");
	const dormir = () => petite.pupilles.setAttribute("d", yeux.map(([x, y]) => `M${x + 1} ${y + 3}h4v1h-4z`).join(""));
	dormir();
	pied.addEventListener("pointerenter", () => regarder(petite, 0, 0));
	pied.addEventListener("pointerleave", dormir);

	let dedans = false, battements = 0;
	const battre = () => {
		battements--;
		bete.corps.setAttribute("d", poses[battements % 2]);
		if (battements) setTimeout(battre, 110);
	};
	const suivre = (e) => {
		if (calme) return;
		const r = bete.svg.getBoundingClientRect(), k = r.width / l;
		// le regard part du milieu des deux yeux, et avance d'une case entière
		const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + (yeux[0][1] + 3) * k), d = Math.hypot(dx, dy);
		const cran = (v) => d < 4 * k ? 0 : Math.round(v / d);
		regarder(bete, cran(dx), cran(dy));
		const dessus = e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom;
		// deux battements à l'arrivée, puis il se repose
		if (dessus && !dedans && !battements) { battements = 4; battre(); }
		dedans = dessus;
	};
	addEventListener("pointermove", suivre);
	addEventListener("pointerdown", suivre);

	/* DiskMole : l'anneau et sa liste ; on entre dans un dossier, on remonte par le centre */

	const ko = (o) => (o < 10000 ? (o / 1000).toFixed(1).replace(".", ",") : Math.round(o / 1000)) + " Ko";
	const liste = document.querySelector(".dossiers");
	const dossiers = [...liste.children].map((li) => {
		const contenu = li.dataset.fichiers.split(" ").map((f) => { const [nom, o] = f.split(":"); return { nom, o: Number(o) }; });
		return { nom: li.firstChild.textContent.trim(), o: contenu.reduce((s, f) => s + f.o, 0), contenu };
	});
	const site = { nom: "Ce site", o: dossiers.reduce((s, d) => s + d.o, 0), contenu: dossiers };
	const anneau = el("svg", { viewBox: "-200 -200 400 400" }, document.querySelector(".anneau"));
	const part = (debut, fin, r1, r2) => {
		const pt = (a, r) => `${(Math.sin(a) * r).toFixed(1)} ${(-Math.cos(a) * r).toFixed(1)}`, grand = fin - debut > Math.PI ? 1 : 0;
		return el("path", { d: `M${pt(debut, r2)}A${r2} ${r2} 0 ${grand} 1 ${pt(fin, r2)}L${pt(fin, r1)}A${r1} ${r1} 0 ${grand} 0 ${pt(debut, r1)}Z` }, anneau);
	};

	const ouvrir = (ou, clavier, depuis) => {
		anneau.replaceChildren();
		liste.replaceChildren();
		const haut = el("text", { y: 4 }, anneau), bas = el("text", { y: 30 }, anneau);
		const montrer = (x, ...traces) => {
			for (const li of liste.children) li.classList.toggle("ici", li === x.li);
			// un calque par-dessus : déplacer les parts elles-mêmes ferait perdre le clic
			calque.setAttribute("d", traces.map((p) => p.getAttribute("d")).join(""));
			haut.textContent = x.nom; bas.textContent = ko(x.o);
		};
		const ligne = (texte, poids, action) => {
			const li = document.createElement("li"), dans = document.createElement(action ? "button" : "span"), droite = document.createElement("span");
			if (action) { dans.type = "button"; dans.addEventListener("click", (e) => action(e.detail === 0)); }
			const texteEl = document.createElement("b");
			texteEl.textContent = texte; droite.textContent = poids;
			dans.append(texteEl, droite); li.append(dans); liste.append(li);
			return li;
		};
		const remonter = (c) => ouvrir(site, c, ou);
		if (ou !== site) {
			ligne("Remonter", "", remonter);
			const centre = el("circle", { r: 84, fill: "transparent", class: "entrer" }, anneau);
			centre.addEventListener("click", () => remonter(false));
		}
		const tour = (o) => o / ou.o * 2 * Math.PI;
		let angle = 0;
		for (const x of ou.contenu) {
			const traces = [part(angle, angle + tour(x.o), 88, x.contenu ? 138 : 192)], entrer = x.contenu && ((c) => ouvrir(x, c));
			x.li = ligne(x.nom, ko(x.o), entrer);
			for (const f of x.contenu || []) {
				const t = part(angle, angle + tour(f.o), 142, 192);
				angle += tour(f.o);
				traces.push(t);
				t.addEventListener("pointerenter", () => montrer({ ...f, li: x.li }, traces[0], t));
			}
			if (!x.contenu) angle += tour(x.o);
			const tout = () => montrer(x, ...traces);
			for (const quoi of [traces[0], x.li]) quoi.addEventListener("pointerenter", tout);
			x.li.addEventListener("focusin", tout);
			if (entrer) for (const t of traces) { t.classList.add("entrer"); t.addEventListener("click", () => entrer(false)); }
		}
		const calque = el("path", { class: "ici", d: "" }, anneau);
		anneau.append(haut, bas);
		ou.montrer = () => montrer(ou);
		ou.montrer();
		document.querySelector(".disque").onpointerleave = ou.montrer;
		// au clavier, on retombe sur le dossier qu'on vient de quitter
		if (clavier) (depuis?.li || liste).querySelector("button").focus();
	};
	ouvrir(site);

	/* JamJay : ce qu'on fait chez l'un arrive chez les deux */

	const room = document.querySelector(".room"), boutons = room.querySelectorAll("button"), pistes = room.querySelectorAll(".piste"), temps = room.querySelectorAll(".temps");
	const duree = Number(pistes[0].max);
	let position = 0, joue = false, dernier = 0;
	const accorder = () => {
		const s = Math.floor(position), texte = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
		pistes.forEach((p) => { p.value = s; p.style.setProperty("--v", position / duree * 100 + "%"); p.setAttribute("aria-valuetext", texte); });
		temps.forEach((x) => { x.textContent = texte; });
		boutons.forEach((b) => { b.textContent = joue ? "Pause" : "Lecture"; });
	};
	const avancer = (t) => {
		if (!joue) return;
		position += (t - dernier) / 1000;
		dernier = t;
		if (position >= duree) { position = 0; joue = false; }
		accorder();
		requestAnimationFrame(avancer);
	};
	boutons.forEach((b) => b.addEventListener("click", () => {
		joue = !joue;
		accorder();
		if (joue) { dernier = performance.now(); requestAnimationFrame(avancer); }
	}));
	pistes.forEach((p) => p.addEventListener("input", () => { position = Number(p.value); accorder(); }));
	accorder();
	room.hidden = false;
})();
