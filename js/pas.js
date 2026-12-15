(() => {
	/* le mini StepHog : chaque étape = la ligne qui va s'exécuter, puis total, n et ce qui est affiché */
	const ETAPES = [
		[1, "", "", ""],
		[2, "0", "", ""],
		[3, "0", "3", ""],
		[2, "3", "3", ""],
		[3, "3", "4", ""],
		[2, "7", "4", ""],
		[3, "7", "5", ""],
		[2, "12", "5", ""],
		[4, "12", "5", ""],
		[0, "12", "5", "12"],
	];
	const pas = document.querySelector(".pas");
	const lignes = pas.querySelectorAll(".source li"), cases = pas.querySelectorAll("[data-nom]");
	const boutons = pas.querySelectorAll("[data-pas]"), compte = pas.querySelector(".compte");
	let ici = 0;

	const montrer = (avant) => {
		const [ligne, ...valeurs] = ETAPES[ici];
		lignes.forEach((l, i) => l.setAttribute("aria-current", i + 1 === ligne ? "step" : "false"));
		cases.forEach((c, i) => {
			c.textContent = valeurs[i] || "–";
			c.parentElement.classList.toggle("change", avant !== undefined && ETAPES[avant][i + 1] !== valeurs[i]);
		});
		// aria-disabled plutôt que disabled : le bouton garde le focus au bout du programme
		boutons[0].setAttribute("aria-disabled", ici === 0);
		boutons[1].textContent = ligne ? "Avancer d'une ligne" : "Recommencer";
		compte.textContent = `Étape ${ici + 1} sur ${ETAPES.length}\u00a0: ` + (ligne ? `la ligne ${ligne} va s'exécuter.` : "programme terminé.");
	};
	const bouger = (n) => {
		const avant = ici;
		ici = n > 0 && ici === ETAPES.length - 1 ? 0 : Math.max(ici + n, 0);
		if (ici !== avant) montrer(ici ? avant : undefined);
	};
	boutons.forEach((b) => b.addEventListener("click", () => bouger(Number(b.dataset.pas))));
	// comme dans l'appli : les flèches du clavier
	pas.addEventListener("keydown", (e) => {
		const n = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
		if (n) { e.preventDefault(); bouger(n); }
	});
	montrer();
	pas.hidden = false;
})();
