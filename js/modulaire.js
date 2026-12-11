/* Seaditors — la police modulaire maison.

   Chaque lettre est posée sur une grille de 5 lignes. Une case contient un module :
     #  carré            o  rond
     q  quart de cercle, coin arrondi en haut à gauche     w  … en haut à droite
     a  … en bas à gauche                                    s  … en bas à droite
     .  vide
   Les modules sont de vrais éléments SVG : ils apparaissent un par un et pivotent
   quand la souris passe dessus.

   Usage : <span data-modulaire="SEADITORS" data-couleur="degrade"></span>
*/
(() => {
  const G = {
    A: ["q##w", "#..#", "####", "#..#", "#..#"],
    B: ["###w", "#..#", "###.", "#..#", "###s"],
    C: ["q##w", "#...", "#...", "#...", "a##s"],
    D: ["###w", "#..#", "#..#", "#..#", "###s"],
    E: ["####", "#...", "###.", "#...", "####"],
    F: ["####", "#...", "###.", "#...", "#..."],
    G: ["q##w", "#...", "#.##", "#..#", "a##s"],
    H: ["#..#", "#..#", "####", "#..#", "#..#"],
    I: ["###", ".#.", ".#.", ".#.", "###"],
    J: ["...#", "...#", "...#", "#..#", "a##s"],
    K: ["#..#", "#.qs", "##..", "#.aw", "#..#"],
    L: ["#...", "#...", "#...", "#...", "####"],
    M: ["##.##", "#.#.#", "#.#.#", "#...#", "#...#"],
    N: ["#w.#", "##.#", "#.##", "#.a#", "#..#"],
    O: ["q##w", "#..#", "#..#", "#..#", "a##s"],
    P: ["###w", "#..#", "###s", "#...", "#..."],
    Q: ["q##w", "#..#", "#..#", "#.w#", "a###"],
    R: ["###w", "#..#", "###s", "#.a.", "#..#"],
    S: ["q###", "#...", "a##w", "...#", "###s"],
    T: ["###", ".#.", ".#.", ".#.", ".#."],
    U: ["#..#", "#..#", "#..#", "#..#", "a##s"],
    V: ["#..#", "#..#", "#..#", "a..s", ".as."],
    W: ["#...#", "#...#", "#.#.#", "#.#.#", "a#.#s"],
    X: ["#..#", "a##s", ".##.", "q##w", "#..#"],
    Y: ["#.#", "#.#", "a#s", ".#.", ".#."],
    Z: ["####", "..qs", ".qs.", "qs..", "####"],
    0: ["q##w", "#..#", "#..#", "#..#", "a##s"],
    1: ["q#.", ".#.", ".#.", ".#.", "###"],
    2: ["q##w", "...#", "q##s", "#...", "####"],
    3: ["###w", "...#", ".###", "...#", "###s"],
    4: ["#..#", "#..#", "####", "...#", "...#"],
    5: ["####", "#...", "###w", "...#", "###s"],
    6: ["q##.", "#...", "###w", "#..#", "a##s"],
    7: ["####", "...#", "..qs", "..#.", "..#."],
    8: ["q##w", "#..#", "####", "#..#", "a##s"],
    9: ["q##w", "#..#", "a###", "...#", ".##s"],
    "-": ["...", "...", "###", "...", "..."],
    ".": [".", ".", ".", ".", "o"],
    "?": ["q##w", "...#", ".qs.", "....", ".o.."],
    "!": ["#", "#", "#", ".", "o"],
    "(": [".q", "#.", "#.", "#.", ".a"],
    ")": ["w.", ".#", ".#", ".#", "s."],
    "/": ["...#", "..qs", ".qs.", "qs..", "#..."],
    "&": ["q#w.", "#.#.", "q#w#", "#.as", "a#s#"],
  };
  const NS = "http://www.w3.org/2000/svg";
  const ESPACE = 2;     // largeur d'une espace, en modules

  function module(type, x, y, u, jeu, taille = 1) {
    const s = u * taille - jeu, X = x * u + jeu / 2, Y = y * u + jeu / 2;
    let el;
    if (type === "#") {
      el = document.createElementNS(NS, "rect");
      el.setAttribute("x", X); el.setAttribute("y", Y);
      el.setAttribute("width", s); el.setAttribute("height", s);
    } else if (type === "o") {
      el = document.createElementNS(NS, "circle");
      el.setAttribute("cx", X + s / 2); el.setAttribute("cy", Y + s / 2); el.setAttribute("r", s / 2);
    } else {
      // Quart de disque : le coin arrondi est celui de la lettre (q, w, a, s)
      const d = {
        q: `M${X + s} ${Y + s}L${X} ${Y + s}A${s} ${s} 0 0 1 ${X + s} ${Y}Z`,
        w: `M${X} ${Y + s}L${X} ${Y}A${s} ${s} 0 0 1 ${X + s} ${Y + s}Z`,
        a: `M${X + s} ${Y}L${X + s} ${Y + s}A${s} ${s} 0 0 1 ${X} ${Y}Z`,
        s: `M${X} ${Y}L${X + s} ${Y}A${s} ${s} 0 0 1 ${X} ${Y + s}Z`,
      }[type];
      el = document.createElementNS(NS, "path");
      el.setAttribute("d", d);
    }
    el.classList.add("m");
    return el;
  }

  // Accents (lettres décomposées : E + accent) : des demi-modules posés au-dessus de la lettre
  const ACCENTS = {
    "\u0301": [["w", .5]],               // aigu
    "\u0300": [["q", 0]],                // grave
    "\u0302": [["q", 0], ["w", .5]],     // circonflexe (un petit dôme)
    "\u0308": [["o", -.5], ["o", .5]],   // tréma
  };

  let idDegrade = 0;

  /** Écrit `texte` en modules dans un SVG. Renvoie le SVG. */
  function ecrire(texte, { u = 10, jeu = .55, couleur = "currentColor", ordre = "gauche" } = {}) {
    texte = texte.toUpperCase().normalize("NFD");
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("aria-hidden", "true");
    svg.classList.add("modulaire");
    const g = document.createElementNS(NS, "g");
    let x = 0;
    const modules = [];
    let precedente = null;   // [x de la lettre, largeur] pour y poser un accent
    for (const c of texte) {
      if (ACCENTS[c] && precedente) {
        const [px, larg] = precedente;
        const cx = px + larg / 2 - .5;
        for (const [t, dx] of ACCENTS[c]) {
          const m = module(t, cx + dx, -.95, u, jeu, .5);
          m.dataset.x = px; m.dataset.y = -1;
          modules.push(m);
          g.appendChild(m);
        }
        continue;
      }
      if (c === " ") { x += ESPACE; continue; }
      const glyphe = G[c];
      if (!glyphe) continue;
      glyphe.forEach((ligne, y) => {
        [...ligne].forEach((t, i) => {
          if (t === ".") return;
          const m = module(t, x + i, y, u, jeu);
          m.dataset.x = x + i; m.dataset.y = y;
          modules.push(m);
          g.appendChild(m);
        });
      });
      precedente = [x, glyphe[0].length];
      x += glyphe[0].length + 1;
    }
    const largeur = Math.max(1, x - 1) * u, hauteur = 5 * u;
    svg.setAttribute("viewBox", `0 0 ${largeur} ${hauteur}`);
    svg.style.setProperty("--ratio", largeur / hauteur);
    if (couleur === "degrade") {
      // Le dégradé signature de la suite : corail → rose → violet
      const id = "deg" + (idDegrade++);
      const defs = document.createElementNS(NS, "defs");
      defs.innerHTML = `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${largeur}" y2="${hauteur}">
        <stop offset="0" stop-color="var(--corail)"/><stop offset=".55" stop-color="var(--rose)"/>
        <stop offset="1" stop-color="var(--violet)"/></linearGradient>`;
      svg.appendChild(defs);
      g.setAttribute("fill", `url(#${id})`);
    } else {
      g.setAttribute("fill", couleur);
    }
    svg.appendChild(g);
    // Délai d'apparition de chaque module : de gauche à droite, avec un peu de hasard
    modules.forEach((m) => {
      const base = ordre === "centre" ? Math.abs(+m.dataset.x - x / 2) : +m.dataset.x;
      m.style.setProperty("--d", Math.round(base * 18 + +m.dataset.y * 25 + Math.random() * 90));
    });
    return svg;
  }

  /** Les modules proches de la souris pivotent d'un quart de tour, puis reviennent. */
  function rendreVivant(svg) {
    const mods = [...svg.querySelectorAll(".m")];
    let derniere = 0;
    svg.addEventListener("pointermove", (e) => {
      const t = performance.now();
      if (t - derniere < 40) return;
      derniere = t;
      for (const m of mods) {
        const r = m.getBoundingClientRect();
        const d = Math.hypot(r.left + r.width / 2 - e.clientX, r.top + r.height / 2 - e.clientY);
        if (d < r.width * 1.6 && !m.classList.contains("tourne")) {
          m.classList.add("tourne");
          setTimeout(() => m.classList.remove("tourne"), 900);
        }
      }
    });
  }

  function remplir(racine = document) {
    racine.querySelectorAll("[data-modulaire]").forEach((el) => {
      const svg = ecrire(el.dataset.modulaire, {
        couleur: el.dataset.couleur || "currentColor",
        ordre: el.dataset.ordre || "gauche",
      });
      el.appendChild(svg);
      if (!el.hasAttribute("aria-label") && !el.closest("[aria-label]")) el.setAttribute("aria-label", el.dataset.modulaire);
      if (el.dataset.vivant !== undefined) rendreVivant(svg);
    });
  }

  window.Modulaire = { ecrire, remplir, rendreVivant };
})();
