(() => {
	const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
	const $ = (s, r = document) => r.querySelector(s);
	const $$ = (s, r = document) => [...r.querySelectorAll(s)];
	const borne = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
	const doux = (t) => 1 - Math.pow(1 - t, 3);

	Modulaire.remplir();
	requestAnimationFrame(() => {
		document.body.classList.add("pret");
		$$("[data-modulaire]").forEach((el) => el.classList.add("vu"));
	});

	(() => {
		// une étoile par nom
		const cv = $("#etoile"), champ = $("#nom-etoile"), bouton = $(".etoile-bouton");
		const nomVu = $(".etoile-nom"), numero = $(".etoile-numero");
		const peindre = Abysse.vitrine(cv);
		if (!peindre) return;
		const SYLLABES = ["mo", "ri", "la", "su", "ne", "vi", "ka", "lo", "da", "no", "ze", "fu", "mi", "ra", "ti", "yo", "sa", "pa", "lu", "é", "ul", "or"];
		const e = { graine: 1, teinte: 0, ne: performance.now(), onde: null, temps: 0 };
		let visible = false, avant = performance.now();

		function hacher(texte) {
			let h = 2166136261;
			for (const c of texte.normalize("NFC").toLowerCase().trim()) h = Math.imul(h ^ c.codePointAt(0), 16777619);
			return h >>> 0;
		}
		function choisir(nom) {
			const h = hacher(nom || "seaditors");
			e.graine = (h % 60000) / 1000 + .5;
			const choix = (e.graine * .618) % 1;
			teinte(choix < .34 ? 0 : (choix < .67 ? 1 : 2));
			e.ne = performance.now();
			nomVu.textContent = nom || "Seaditors";
			numero.textContent = "N° " + String(h % 10000).padStart(4, "0");
		}
		function teinte(t) {
			e.teinte = t;
			$$("[data-teinte]").forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.teinte === t)));
		}
		function auHasard() {
			const n = 2 + Math.floor(Math.random() * 2);
			let nom = "";
			for (let i = 0; i < n; i++) nom += SYLLABES[Math.floor(Math.random() * SYLLABES.length)];
			return nom[0].toUpperCase() + nom.slice(1);
		}
		// toujours un multiple de 3 px, sinon les pixels ne sont plus égaux
		function taille() {
			const dispo = Math.min(cv.closest(".vivier").clientWidth - 2, 600);
			const cote = Math.max(60, Math.floor(dispo / 3));
			if (cv.width !== cote) cv.width = cv.height = cote;
			cv.style.width = cv.style.height = cote * 3 + "px";
		}
		function options() {
			const naissance = calme ? 1 : doux(borne((performance.now() - e.ne) / 2400));
			const onde = e.onde === null ? -1 : (performance.now() - e.onde) / 1000;
			return { naissance, onde, teinte: e.teinte };
		}
		function image(t) {
			const dt = Math.min(.05, (t - avant) / 1000);
			avant = t;
			if (!calme) e.temps += dt;
			peindre(e.graine, calme ? 4 : e.temps + 3, .38, options());
			if (visible) requestAnimationFrame(image);
		}
		new IntersectionObserver((x) => {
			const avantVisible = visible;
			visible = x[0].isIntersecting;
			if (visible && !avantVisible) { e.ne = performance.now(); avant = performance.now(); requestAnimationFrame(image); }
		}).observe(cv);

		taille();
		addEventListener("resize", () => { taille(); if (!visible) image(performance.now()); });
		champ.value = "";
		choisir("");
		champ.addEventListener("input", () => choisir(champ.value.trim()));
		$("[data-hasard]").addEventListener("click", () => { champ.value = auHasard(); choisir(champ.value); });
		$$("[data-teinte]").forEach((b) => b.addEventListener("click", () => teinte(+b.dataset.teinte)));
		bouton.addEventListener("click", () => { e.onde = performance.now(); });
		$("[data-telecharger]").addEventListener("click", () => {
			const a = document.createElement("a");
			a.href = Abysse.png(e.graine, calme ? 4 : e.temps + 3, { teinte: e.teinte });
			const nom = (champ.value.trim() || "seaditors").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/gi, "-").toLowerCase();
			a.download = `etoile-${nom}.png`;
			a.click();
		});
	})();

})();
