(() => {
	const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;

	/* le nom : chaque lettre s'affine quand la souris approche */

	const nom = document.querySelector(".nom") || document.createElement("p");
	const mots = nom.querySelector(".mot") ? [...nom.querySelectorAll(".mot")] : [nom];
	for (const m of mots) m.innerHTML = [...m.textContent].map((c) => `<span aria-hidden="true">${c}</span>`).join("");
	const lettres = mots.flatMap((m) => [...m.children]);
	if (!calme) document.fonts.ready.then(() => {
		// chaque lettre garde la largeur de sa version grasse : s'affiner ne pousse plus les voisines
		const corps = parseFloat(getComputedStyle(nom).fontSize);
		const larges = lettres.map((s) => s.getBoundingClientRect().width / corps);
		lettres.forEach((s, i) => { s.style.width = larges[i] + "em"; });
		// les places ne changent qu'avec la taille de la fenêtre : on les retient
		let places = [], haut = 1, souris = null;
		const mesurer = () => {
			places = lettres.map((s) => { const r = s.getBoundingClientRect(); return [r.left + scrollX + r.width / 2, r.top + scrollY + r.height / 2]; });
			haut = lettres[0]?.offsetHeight || 1;
		};
		new ResizeObserver(mesurer).observe(nom);
		const affiner = () => {
			const [x, y] = souris;
			souris = null;
			lettres.forEach((s, i) => {
				const d = Math.hypot(places[i][0] - x, places[i][1] - y) / haut;
				const g = Math.round(70 - 40 * Math.max(0, 1 - d / 1.15)) * 10;
				if (s.g !== g) { s.g = g; s.style.setProperty("--g", g); }
			});
		};
		// une seule fois par image, même si la souris envoie dix mouvements
		mesurer();
		if (lettres.length) addEventListener("pointermove", (e) => {
			if (!souris) requestAnimationFrame(affiner);
			souris = [e.pageX, e.pageY];
		});
	});

	// quand on change d'onglet, il dort
	const titre = document.title;
	addEventListener("visibilitychange", () => { document.title = document.hidden ? document.documentElement.dataset.absent : titre; });
})();
