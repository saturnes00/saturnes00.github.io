/* Seaditors — tout ce qui bouge : intro, défilement, anneau, démos, créatures à coller. */
(() => {
  const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const borne = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const doux = (t) => 1 - Math.pow(1 - t, 3);                          // départ franc, arrivée lente
  const douxDouble = (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const melange = (a, b, t) => a + (b - a) * t;

  Modulaire.remplir();

  // ---------------- Souris ----------------
  const souris = { x: innerWidth / 2, y: innerHeight / 2, dedans: false };
  addEventListener("pointermove", (e) => { souris.x = e.clientX; souris.y = e.clientY; souris.dedans = true; });
  document.addEventListener("pointerleave", () => { souris.dedans = false; });

  // ---------------- Les titres apparaissent module par module ----------------
  const vus = new IntersectionObserver((entrees) => {
    for (const e of entrees) if (e.isIntersecting) { e.target.classList.add("vu"); vus.unobserve(e.target); }
  }, { threshold: .35 });
  $$("[data-modulaire]").forEach((el) => { if (!el.closest(".accueil") && !el.closest(".nav")) vus.observe(el); });

  // ---------------- Intro ----------------
  const intro = $(".intro");
  function demarrer() {
    document.body.classList.add("pret");
    $$(".nav [data-modulaire], .accueil [data-modulaire]").forEach((el) => el.classList.add("vu"));
  }
  if (calme) {
    intro.remove();
    demarrer();
  } else {
    requestAnimationFrame(() => intro.classList.add("trace"));
    const compteur = $(".compteur", intro), debut = performance.now(), duree = 1100;
    const monte = (t) => {
      const p = borne((t - debut) / duree);
      compteur.textContent = `(${String(Math.round(doux(p) * 100)).padStart(3, "0")})`;
      if (p < 1) requestAnimationFrame(monte);
      else {
        intro.classList.add("fini");
        setTimeout(demarrer, 250);
        setTimeout(() => intro.remove(), 1200);
      }
    };
    requestAnimationFrame(monte);
  }

  // ---------------- Bord tramé entre les sections (dégradé de Bayer en gros pixels) ----------------
  (() => {
    const c = document.createElement("canvas");
    c.width = 8; c.height = 96;
    const x = c.getContext("2d");
    const B = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
    for (let by = 0; by < 48; by++) for (let bx = 0; bx < 4; bx++) {
      if ((B[by % 4][bx] + .5) / 16 < Math.pow((by + 1) / 48, 1.4)) x.fillRect(bx * 2, by * 2, 2, 2);
    }
    document.documentElement.style.setProperty("--trame", `url(${c.toDataURL()})`);
    $$(".outil, .bientot, .foret, .apropos, .pied").forEach((s) => s.classList.add("trame-haut"));
  })();

  // ---------------- L'abysse ----------------
  const accueil = $(".accueil"), hublot = $(".hublot"), descente = $(".descente"), outils = $(".outils");
  const apresOutils = $("#crunchcrab");
  const motG = $(".mot-g"), motD = $(".mot-d"), metasAccueil = $$(".accueil .meta, .accroche, .descendre");
  const progres = (el) => {
    const r = el.getBoundingClientRect();
    return borne(-r.top / Math.max(1, r.height - innerHeight));
  };
  const lisse = { accueil: 0, descente: 0, outils: 0 };   // valeurs adoucies (suivent le défilement avec retard)
  const CREATURES = [
    { graine: 1.0, x: .3, y: .56, t: .34 },     // rose (la couleur d'une créature dépend de sa graine)
    { graine: 4.73, x: .78, y: .3, t: .2 },     // violet
    { graine: 8.21, x: .72, y: .86, t: .26 },   // corail
    { graine: 5.9, x: .14, y: 1.15, t: .18 },   // rose
  ];
  let couvert = false;
  const scene = Abysse.scene($("#abysse"), () => {
    const W = innerWidth, H = innerHeight, vmin = Math.min(W, H);
    const pa = doux(lisse.accueil), pd = lisse.descente;
    // Quand l'anneau des outils arrive, les créatures s'effacent : il ne reste que l'eau
    const effacement = 1 - borne((H - outils.getBoundingClientRect().top) / (H * .8));
    const r = hublot.getBoundingClientRect();
    const creatures = CREATURES.map((k, i) => {
      // Position dans l'abysse, avec un peu de parallaxe pendant la descente
      let x = k.x * W, y = (k.y - pd * (.35 + i * .12)) * H, taille = k.t * vmin, vis = 1;
      if (i === 0) {
        // Au départ, la première créature vit dans le hublot de l'accueil
        x = melange(r.left + r.width / 2, x, pa);
        y = melange(r.top + r.height / 2, y, pa);
        taille = melange(r.width * .42, taille, pa);
      } else {
        vis = borne((lisse.accueil - .55 - i * .08) / .3);
      }
      return { x, y, taille, graine: k.graine, vis: vis * effacement };
    });
    return { creatures, souris: [souris.x, souris.y], lampe: souris.dedans ? 1 : 0, temps: calme ? 4 : undefined };
  });

  // ---------------- Anneau de cartes autour de « LES OUTILS » ----------------
  const anneau = $(".anneau");
  // La suite compte 5 logiciels : Crunch Crab, PixelShell, et 3 à venir (chacun a sa créature)
  const A_VENIR = [7.13, 10.6, 14.2];
  const CARTES = [
    { img: "images/crunchcrab.png", type: "icone-carte", nom: "Crunch Crab" },
    { img: "images/crunchcrab-capture.webp", nom: "Crunch Crab" },
    { dormeuse: A_VENIR[0] },
    { img: "images/pixelshell.png", type: "icone-carte", nom: "PixelShell" },
    { img: "images/pixelshell-capture.webp", nom: "PixelShell" },
    { dormeuse: A_VENIR[1] },
    { img: "images/crunchcrab-styles.webp", nom: "28 styles" },
    { dormeuse: A_VENIR[2] },
    { img: "images/pixelshell-palettes.webp", nom: "10 palettes" },
  ];
  const cartes = CARTES.map((c) => {
    const el = document.createElement("div");
    el.className = "carte " + (c.type || (c.dormeuse ? "dormeuse" : ""));
    const img = new Image();
    img.alt = "";
    img.loading = "lazy";
    img.src = c.dormeuse ? Abysse.portrait(c.dormeuse, 120, 3, .4) : c.img;
    el.appendChild(img);
    anneau.appendChild(el);
    return el;
  });
  function placerAnneau(t) {
    const p = lisse.outils, n = cartes.length;
    const entree = doux(borne(p / .12));
    const rot = p * Math.PI * 1.6 + (calme ? 0 : t * .00004);
    const Rx = innerWidth * (innerWidth < 860 ? .44 : .41), Ry = innerHeight * .37;
    cartes.forEach((el, i) => {
      const a = (i / n) * Math.PI * 2 + rot;
      const devant = Math.sin(a);
      const x = Math.cos(a) * Rx * entree, y = devant * Ry * entree;
      const s = (.72 + .28 * (devant + 1) / 2) * entree;
      el.style.transform = `translate(${x}px, ${y}px) rotate(${Math.cos(a) * -16}deg) scale(${s})`;
      el.style.zIndex = devant > 0 ? 3 : 1;   // la moitié du bas passe devant le titre
    });
  }

  // ---------------- Boucle : défilement adouci ----------------
  const captures = $$(".capture");
  function boucle(t) {
    const k = calme ? 1 : .12;
    lisse.accueil += (progres(accueil) - lisse.accueil) * k;
    lisse.descente += (borne(-descente.getBoundingClientRect().top / descente.offsetHeight) - lisse.descente) * k;
    lisse.outils += (progres(outils) - lisse.outils) * k;

    // L'accueil : les mots s'écartent, le hublot s'ouvre jusqu'à remplir l'écran
    const pa = douxDouble(borne(lisse.accueil / .8));
    const cote = hublot.offsetWidth || 1;
    const echelle = 1 + pa * (Math.hypot(innerWidth, innerHeight) * 1.05 / cote - 1);
    // Le hublot glisse vers le centre de l'écran pendant qu'il s'ouvre (ouverture symétrique)
    const cx = hublot.offsetLeft + hublot.offsetParent.offsetLeft + cote / 2;
    const dx = (innerWidth / 2 - cx) * pa;
    hublot.style.transform = `translateX(${dx}px) scale(${echelle})`;
    hublot.style.borderRadius = `${22 * (1 - pa)}px`;
    hublot.style.outlineColor = `rgba(236, 228, 255, ${.25 * (1 - borne(pa * 4))})`;
    motG.style.transform = `translateX(${-pa * 60}vw)`;
    motD.style.transform = `translateX(${pa * 60}vw)`;
    motG.style.opacity = motD.style.opacity = 1 - borne(pa * 1.4);
    metasAccueil.forEach((m) => { m.style.opacity = 1 - borne(pa * 2.5); });

    // L'abysse dort quand Crunch Crab (fond opaque) le recouvre entièrement
    const ro = outils.getBoundingClientRect();
    const cache = apresOutils.getBoundingClientRect().top <= 0;
    if (cache !== couvert && scene) { couvert = cache; scene.pause(cache); }

    if (ro.top < innerHeight && ro.bottom > 0) placerAnneau(t);
    for (const c of captures) {
      const r = c.getBoundingClientRect();
      if (r.top < innerHeight && r.bottom > 0) c.style.setProperty("--py", borne((r.top + r.height / 2 - innerHeight / 2) / innerHeight, -1, 1).toFixed(3));
    }
    requestAnimationFrame(boucle);
  }
  requestAnimationFrame(boucle);

  // ---------------- Démo Crunch Crab : avant / après le tramage ----------------
  (() => {
    const cv = $("#crunch"), ctx = cv.getContext("2d");
    const W = cv.width, H = cv.height, P = 3;   // un pixel de trame = 3 px
    const PALETTES = {
      vapor: ["#07040f", "#3b1d6e", "#ff3db1", "#ffc2ea"],
      neon: ["#07040f", "#2a0d4a", "#d45cff", "#2ee6ff"],
      thermique: ["#100020", "#8a0a5a", "#ff6a1a", "#ffe14d"],
      cyano: ["#06142e", "#123f7a", "#4f8fd6", "#e8f1ff"],
    };
    const B = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
    const source = document.createElement("canvas");
    source.width = W; source.height = H;
    const tramee = document.createElement("canvas");
    tramee.width = W; tramee.height = H;
    let pret = false, separation = .5, survol = false;

    // L'image de départ : une lueur douce et une créature (fabriquée, pas une photo)
    const s = source.getContext("2d");
    const fond = s.createLinearGradient(0, 0, 0, H);
    fond.addColorStop(0, "#2a1650"); fond.addColorStop(1, "#07040f");
    s.fillStyle = fond; s.fillRect(0, 0, W, H);
    s.filter = "blur(70px)";
    s.fillStyle = "#ff6a4d"; s.beginPath(); s.ellipse(W * .28, H * .3, 190, 140, 0, 0, 7); s.fill();
    s.fillStyle = "#ff3db1"; s.beginPath(); s.ellipse(W * .75, H * .72, 220, 150, 0, 0, 7); s.fill();
    s.filter = "none";
    const bete = new Image();
    bete.onload = () => {
      s.imageSmoothingEnabled = false;
      s.drawImage(bete, W * .5 - 260, H * .5 - 260, 520, 520);
      tramer("vapor");
      pret = true;
    };
    bete.src = Abysse.portrait(3.77, 260, 5);

    function tramer(nom) {
      const pal = PALETTES[nom].map((h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)));
      const d = s.getImageData(0, 0, W, H).data;
      const t = tramee.getContext("2d");
      for (let y = 0; y < H; y += P) for (let x = 0; x < W; x += P) {
        const i = ((y + 1) * W + x + 1) * 4;
        let L = (.3 * d[i] + .59 * d[i + 1] + .11 * d[i + 2]) / 255;
        L = borne((L - .04) * 1.35);
        const v = L * (pal.length - 1);
        const base = Math.floor(v);
        const seuil = (B[(y / P) % 4][(x / P) % 4] + .5) / 16;
        const c = pal[Math.min(pal.length - 1, base + (v - base > seuil ? 1 : 0))];
        t.fillStyle = `rgb(${c[0]},${c[1]},${c[2]})`;
        t.fillRect(x, y, P, P);
      }
    }

    function dessiner(t) {
      if (pret) {
        if (!survol && !calme) separation = .5 + Math.sin(t / 1700) * .28;
        const xs = Math.round(W * separation);
        ctx.drawImage(source, 0, 0);
        ctx.drawImage(tramee, xs, 0, W - xs, H, xs, 0, W - xs, H);
        ctx.fillStyle = "#ece4ff";
        ctx.fillRect(xs - 1, 0, 2, H);
        ctx.font = "10px Silkscreen, monospace";
        ctx.fillText("AVANT", 14, H - 14);
        ctx.fillText("APRES", W - 54, H - 14);
      }
      requestAnimationFrame(dessiner);
    }
    requestAnimationFrame(dessiner);
    cv.addEventListener("pointermove", (e) => {
      const r = cv.getBoundingClientRect();
      separation = borne((e.clientX - r.left) / r.width, .02, .98);
      survol = true;
    });
    cv.addEventListener("pointerleave", () => { survol = false; });
    $$("[data-palette]").forEach((b) => b.addEventListener("click", () => {
      $$("[data-palette]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      if (pret) tramer(b.dataset.palette);
    }));
  })();

  // ---------------- Démo PixelShell : le coquillage se dessine, la souris peint ----------------
  (() => {
    const cv = $("#pixel"), ctx = cv.getContext("2d");
    // Le coquillage de l'icône de PixelShell, case par case (e = les yeux)
    const COQUILLE = [
      "...........#####.......",
      ".........#########.....",
      "........##......###....",
      ".......##.######.###...",
      ".......#.##....##.##...",
      ".......#.#.####.#.##...",
      "....e.e#.#.#..#.#.##...",
      "....#.##.#.##.#.#.##...",
      "....####.##..##.###....",
      ".....####.####.###.....",
      "....##..##....###......",
      "....#.#.#.######.......",
    ];
    const N = 23, C = cv.width / N, DY = 5;
    const PAL = {
      suite: ["#ff8a5c", "#ff6a4d", "#ff4d6a", "#ff3d9a", "#ff3db1"],
      pico: ["#ffa300", "#ff77a8", "#ff004d", "#7e2553", "#29adff"],
      gb: ["#9bbc0f", "#8bac0f", "#306230", "#306230", "#0f380f"],
    };
    let pal = PAL.suite;
    const cases = [];
    COQUILLE.forEach((l, j) => [...l].forEach((c, i) => {
      if (c !== ".") cases.push({ i, j: j + DY, oeil: c === "e" });
    }));
    // Ordre de dessin : en spirale depuis le centre de la coquille
    const cx = 13, cy = 11.5;
    cases.forEach((c) => { c.ordre = Math.hypot(c.i - cx, c.j - cy) * 1.0 + (Math.atan2(c.j - cy, c.i - cx) + Math.PI) / 2; });
    cases.sort((a, b) => a.ordre - b.ordre);
    cases.forEach((c, k) => { c.k = k; });
    const peint = new Map();   // "i,j" → [instant, couleur]
    let debut = null;
    new IntersectionObserver((e) => { if (e[0].isIntersecting && debut === null) debut = performance.now(); }, { threshold: .4 }).observe(cv);

    function couleur(i) {
      const t = borne((i - 4) / 16) * (pal.length - 1);
      return pal[Math.round(t)];
    }
    function dessiner(t) {
      ctx.fillStyle = "#07040f";
      ctx.fillRect(0, 0, cv.width, cv.height);
      ctx.fillStyle = "rgba(236,228,255,.05)";
      for (let k = 1; k < N; k++) { ctx.fillRect(k * C, 0, 1, cv.height); ctx.fillRect(0, k * C, cv.width, 1); }
      const ecoule = debut === null ? 0 : (calme ? 1e9 : t - debut);
      for (const c of cases) {
        const apparition = borne((ecoule - c.k * 14) / 260);
        if (apparition <= 0) continue;
        const m = C * (1 - doux(apparition)) / 2;
        ctx.fillStyle = c.oeil ? "#ece4ff" : couleur(c.i);
        ctx.fillRect(c.i * C + m + 1, c.j * C + m + 1, C - 2 * m - 1, C - 2 * m - 1);
      }
      for (const [cle, [quand, coul]] of peint) {
        const age = (t - quand) / 2600;
        if (age >= 1) { peint.delete(cle); continue; }
        const [i, j] = cle.split(",").map(Number);
        ctx.globalAlpha = 1 - age * age;
        ctx.fillStyle = coul;
        ctx.fillRect(i * C + 1, j * C + 1, C - 1, C - 1);
        ctx.globalAlpha = 1;
      }
      requestAnimationFrame(dessiner);
    }
    requestAnimationFrame(dessiner);
    cv.addEventListener("pointermove", (e) => {
      const r = cv.getBoundingClientRect();
      const i = Math.floor((e.clientX - r.left) / r.width * N), j = Math.floor((e.clientY - r.top) / r.height * N);
      if (i < 0 || j < 0 || i >= N || j >= N) return;
      peint.set(`${i},${j}`, [performance.now(), pal[(i + j) % pal.length]]);
    });
    $$("[data-pal]").forEach((b) => b.addEventListener("click", () => {
      $$("[data-pal]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      pal = PAL[b.dataset.pal];
    }));
  })();

  // ---------------- Bientôt : les dormeurs ----------------
  // Au survol, l'étoile se réveille : elle reprend sa couleur et bouge pour de vrai
  // (le shader la redessine à chaque image tant que la souris est dessus).
  (() => {
    const liste = $(".dormeurs");
    A_VENIR.forEach((g) => {
      const li = document.createElement("li");
      const boite = document.createElement("div");
      boite.className = "dormeur";
      const cv = document.createElement("canvas");
      cv.width = cv.height = 140;
      cv.setAttribute("role", "img");
      cv.setAttribute("aria-label", "Un outil à venir, encore endormi");
      const ctx = cv.getContext("2d");
      let temps = 3, anim = null, avant = 0;
      Abysse.dessiner(ctx, g, temps, .4);
      const bouge = (t) => {
        temps += Math.min(.05, (t - avant) / 1000) * 1.6;   // un peu plus vif que dans l'abysse
        avant = t;
        Abysse.dessiner(ctx, g, temps, .4);
        anim = requestAnimationFrame(bouge);
      };
      boite.addEventListener("pointerenter", () => {
        boite.classList.remove("eveil"); void boite.offsetWidth; boite.classList.add("eveil");
        if (!anim && !calme) { avant = performance.now(); anim = requestAnimationFrame(bouge); }
      });
      boite.addEventListener("pointerleave", () => {
        cancelAnimationFrame(anim); anim = null;
        boite.classList.remove("eveil");
      });
      boite.appendChild(cv);
      li.appendChild(boite);
      liste.appendChild(li);
    });
  })();

  // ---------------- Apparition douce des textes et des cartes ----------------
  (() => {
    const cibles = $$([".descente .phrase", ".outil-texte > *", ".demo", ".bientot > .phrase", ".dormeurs li",
      ".foret-tete .phrase", ".carte-foret", ".apropos-texte > :not(h2)", ".fiche > div", ".pied-bas"].join(","));
    const obs = new IntersectionObserver((entrees) => {
      for (const e of entrees) if (e.isIntersecting) { e.target.classList.add("vu"); obs.unobserve(e.target); }
    }, { threshold: .15, rootMargin: "0px 0px -6% 0px" });
    cibles.forEach((el) => {
      // Les frères apparaissent l'un après l'autre
      const freres = [...el.parentElement.children].filter((x) => cibles.includes(x));
      el.style.setProperty("--i", Math.min(6, freres.indexOf(el)));
      el.classList.add("apparait");
      obs.observe(el);
    });
  })();

  // ---------------- Où on en est : lien allumé et trait de progression ----------------
  (() => {
    const liens = $$(".nav nav a"), barre = $(".nav .avance");
    const sections = liens.map((a) => $(a.getAttribute("href")));
    const obs = new IntersectionObserver((entrees) => {
      for (const e of entrees) if (e.isIntersecting) {
        liens.forEach((a, i) => a.classList.toggle("ici", sections[i] === e.target));
      }
    }, { rootMargin: "-45% 0px -50% 0px" });
    sections.forEach((x) => x && obs.observe(x));
    const avance = () => {
      const max = document.documentElement.scrollHeight - innerHeight;
      barre.style.setProperty("--avance", (scrollY / Math.max(1, max)).toFixed(4));
    };
    addEventListener("scroll", avance, { passive: true });
    avance();
  })();

  // ---------------- À propos : une étoile en guise de portrait ----------------
  $(".etoile-apropos").src = Abysse.portrait(2.47, 220, 4, .34);

  // ---------------- Curseur ----------------
  (() => {
    if (matchMedia("(pointer: coarse)").matches) return;
    const c = $(".curseur");
    let x = innerWidth / 2, y = innerHeight / 2;
    const suit = () => {
      x += (souris.x - x) * (calme ? 1 : .22);
      y += (souris.y - y) * (calme ? 1 : .22);
      c.style.transform = `translate(${x}px, ${y}px)`;
      requestAnimationFrame(suit);
    };
    requestAnimationFrame(suit);
    addEventListener("pointermove", () => c.classList.add("actif"), { once: true });
    document.addEventListener("pointerover", (e) => c.classList.toggle("lien", !!e.target.closest("a, button")));
  })();
})();
