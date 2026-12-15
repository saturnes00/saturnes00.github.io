// les étoiles du site Seaditors, reprises telles quelles ; seul ajout : seule() peut suivre la souris
(() => {
	const PIX = 3;

	const VERTEX = `attribute vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }`;

	const FRAGMENT = `
precision highp float;
uniform vec2 uRes;
uniform float uTemps;
uniform vec2 uSouris;
uniform float uLampe;
uniform vec4 uCre[8];
uniform vec4 uEtat[8];
uniform vec4 uAnim[8];
uniform float uN;
uniform float uFond;
uniform float uEcart;
uniform vec3 uNuit, uFond2, uProfond, uRose, uCorail, uViolet, uLavande;

float h1(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float bruit(vec2 p){
	vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
	return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p){ float v = 0., a = .5; for (int i = 0; i < 4; i++){ v += a * bruit(p); p *= 2.03; a *= .5; } return v; }
float bayer2(vec2 a){ a = floor(a); return fract(dot(a, vec2(.5, a.y * .75))); }
float bayer4(vec2 a){ return bayer2(.5 * a) * .25 + bayer2(a); }

float capsule(vec2 p, vec2 a, vec2 b, float ra, float rb){
	vec2 pa = p - a, ba = b - a;
	float h = clamp(dot(pa, ba) / dot(ba, ba), 0., 1.);
	return length(pa - ba * h) - mix(ra, rb, h);
}
float smin(float a, float b, float k){ float h = clamp(.5 + .5 * (b - a) / k, 0., 1.); return mix(b, a, h) - k * h * (1. - h); }

// la forme des étoiles : un corps + des bras qui s'affinent
// bat = la contraction quand elle nage
float creature(vec2 p, float g, float t, float bat){
	p += .11 * (vec2(bruit(p * 1.8 + g + t * .15), bruit(p * 1.8 - g - t * .15)) - .5);
	float d = length(p * vec2(1., 1.25)) - (.24 + .1 * h1(vec2(g, 9.))) * (1. + .07 * bat);
	for (int i = 0; i < 8; i++){
		float fi = float(i);
		if (h1(vec2(fi, g)) < .3) continue;
		float a = fi / 8. * 6.2832 + g * 2.1 + .25 * sin(t * .35 + fi * 1.7 + g);
		float lon = (.5 + .55 * h1(vec2(fi * 7., g))) * (1. - .2 * bat);
		vec2 dir = vec2(cos(a), sin(a));
		float coude = ((h1(vec2(g, fi * 3.)) - .5) * 2.2 + .35 * sin(t * .45 + fi * 2.3 + g)) * (1. + .5 * bat);
		vec2 milieu = dir * lon * .55 + vec2(-dir.y, dir.x) * coude * .16;
		vec2 dir2 = vec2(cos(a + coude * .9), sin(a + coude * .9));
		vec2 bout = milieu + dir2 * lon * .55;
		float r = .12 + .08 * h1(vec2(fi * 5., g + 1.));
		float tentacule = step(.66, h1(vec2(fi * 11., g + 2.)));
		float rb = mix(.06 + .06 * h1(vec2(fi, g + 3.)), .004, tentacule);
		float m = smin(capsule(p, dir * .1, milieu, r, r * .8), capsule(p, milieu, bout, r * .8, rb), .09);
		d = smin(d, m, .15);
	}
	return d;
}

vec2 tourner(vec2 p, float a){ float c = cos(a), s = sin(a); return vec2(c * p.x + s * p.y, -s * p.x + c * p.y); }

void main(){
	vec2 px = floor(gl_FragCoord.xy) + .5;
	float t = uTemps;
	vec2 versSouris = px - uSouris;
	float lampe = uLampe * exp(-dot(versSouris, versSouris) / (2. * 55. * 55.));

	vec4 couleur = vec4(0.);
	if (uFond > .5){
		vec2 q = px * .011;
		// l'eau, tramée en 4 tons
		float v = fbm(q + vec2(t * .02, -t * .035) + fbm(q * 1.7 - t * .03));
		v = v * .66 + (px.y / uRes.y) * .3 - .05 + lampe * .55;
		float n = v * 3. + bayer4(px) - .5;
		vec3 c = n < 1. ? uNuit : (n < 2. ? uFond2 : (n < 3. ? uProfond : uViolet));
		if (lampe > .25 && n > 2.6) c = uRose;
		couleur = vec4(c, 1.);
	}

	// x y taille graine / visible naissance onde profondeur / battement teinte angle
	for (int k = 0; k < 8; k++){
		if (float(k) >= uN) break;
		vec4 C = uCre[k], E = uEtat[k], A = uAnim[k];
		if (E.x < .01) continue;
		vec2 p = (px - C.xy) / C.z;
		if (dot(p, p) > 4.4) continue;
		p = tourner(p, A.z);
		vec2 s = tourner((uSouris - C.xy) / C.z, A.z);
		p += (p - s) * .12 * uLampe * exp(-dot(p - s, p - s) * 6.);
		// l'onde quand on clique
		float onde = E.z >= 0. ? exp(-E.z * 1.6) : 0.;
		p *= 1. + .09 * onde * sin(E.z * 13.);
		float d = creature(p, C.w, t, A.x);
		float unPix = 1. / C.z;
		float ecart = uEcart * unPix;
		float ligne = 0.;
		float bande = 0.;
		bool bord = abs(d) < unPix * .62;
		// la naissance : le contour se trace, puis les lignes remplissent jusqu'au coeur
		float nait = E.y;
		if (bord){
			float tour = fract(atan(p.y, p.x) / 6.2832 + .5 + C.w * .37);
			if (tour < nait / .3) ligne = 1.;
		} else if (d < 0.){
			float r = length(p);
			float v;
			if (r < .13){
				v = r / ecart + atan(p.y, p.x) / 6.2832;
			} else {
				v = -d / ecart - t * .25;
			}
			bande = floor(-d / ecart);
			if (fract(v) < 1.15 / uEcart) ligne = 1.;
			float coupe = bruit(p * 8.5 + C.w * 3.1 + vec2(0., t * .05));
			if (coupe > .64 && -d > ecart * 1.4 && r > .13) ligne = 0.;
			if (-d > max(0., nait - .22) / .78 * .55 + .002) ligne = 0.;
		}
		if (length(p) > E.x * 2.2) ligne = 0.;
		if (ligne > 0.){
			float choix = A.y >= 0. ? A.y / 3. + .01 : fract(C.w * .618);
			vec3 c = choix < .34 ? uCorail : (choix < .67 ? uRose : uViolet);
			if (mod(bande, 3.) < 1.) c = mix(c, uLavande, .3);
			if (bord) c = mix(uLavande, c, E.w * .5);
			float front = E.z * .42;
			if (E.z >= 0. && abs(-d - front) < ecart * 1.3) c = mix(c, uLavande, .85 * exp(-E.z * .9));
			c = mix(c, vec3(1.), lampe * .35 * (1. - E.w));
			c = mix(c, uProfond, E.w * .55);
			couleur = vec4(c, 1.);
		}
	}
	gl_FragColor = couleur;
}`;

	const css = (nom) => getComputedStyle(document.documentElement).getPropertyValue(nom).trim();
	function rgb(nom) {
		const h = css(nom).replace("#", "");
		return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
	}

	function programme(gl) {
		const sh = (type, src) => {
			const s = gl.createShader(type);
			gl.shaderSource(s, src);
			gl.compileShader(s);
			if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
			return s;
		};
		const p = gl.createProgram();
		gl.attachShader(p, sh(gl.VERTEX_SHADER, VERTEX));
		gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FRAGMENT));
		gl.linkProgram(p);
		gl.useProgram(p);
		const b = gl.createBuffer();
		gl.bindBuffer(gl.ARRAY_BUFFER, b);
		gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
		const loc = gl.getAttribLocation(p, "p");
		gl.enableVertexAttribArray(loc);
		gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
		const u = {};
		for (const n of ["uRes", "uTemps", "uSouris", "uLampe", "uCre", "uEtat", "uAnim", "uN", "uFond", "uEcart", "uNuit", "uFond2",
			"uProfond", "uRose", "uCorail", "uViolet", "uLavande"]) u[n] = gl.getUniformLocation(p, n);
		const couleurs = { uNuit: "--nuit", uFond2: "--fond", uProfond: "--profond", uRose: "--rose",
			uCorail: "--corail", uViolet: "--violet", uLavande: "--lavande" };
		for (const [k, v] of Object.entries(couleurs)) gl.uniform3fv(u[k], rgb(v));
		gl.uniform1f(u.uEcart, 3.6);
		return u;
	}

	function contexte(canvas, opts = {}) {
		const gl = canvas.getContext("webgl", { antialias: false, premultipliedAlpha: false, alpha: true, ...opts });
		if (!gl) return null;
		return { gl, u: programme(gl) };
	}

	// la scène plein écran derrière le site
	function scene(canvas, etat) {
		const c = contexte(canvas);
		if (!c) return null;
		const { gl, u } = c;
		let L = 0, H = 0, actif = true, debut = performance.now();
		const taille = () => {
			L = Math.ceil(innerWidth / PIX); H = Math.ceil(innerHeight / PIX);
			canvas.width = L; canvas.height = H;
			gl.viewport(0, 0, L, H);
			gl.uniform2f(u.uRes, L, H);
		};
		taille();
		addEventListener("resize", taille);
		const image = (maintenant) => {
			if (actif) {
				const e = etat(L, H, PIX);
				gl.uniform1f(u.uTemps, e.temps ?? (maintenant - debut) / 1000);
				gl.uniform2f(u.uSouris, e.souris[0] / PIX, H - e.souris[1] / PIX);
				gl.uniform1f(u.uLampe, e.lampe);
				gl.uniform1f(u.uFond, 1);
				envoyer(gl, u, e.creatures.map((k) => ({ ...k, x: k.x / PIX, y: H - k.y / PIX, taille: k.taille / PIX })));
				gl.drawArrays(gl.TRIANGLES, 0, 3);
			}
			requestAnimationFrame(image);
		};
		requestAnimationFrame(image);
		return { pause: (p) => { actif = !p; }, PIX };
	}

	// les plus lointaines d'abord
	function envoyer(gl, u, liste) {
		const tri = liste.filter((k) => k.vis > .01).sort((a, b) => (b.prof || 0) - (a.prof || 0)).slice(0, 8);
		const cre = new Float32Array(32), eta = new Float32Array(32), ani = new Float32Array(32);
		tri.forEach((k, i) => {
			cre.set([k.x, k.y, k.taille, k.graine], i * 4);
			eta.set([k.vis, k.naissance ?? 1, k.onde ?? -1, k.prof || 0], i * 4);
			ani.set([k.bat || 0, k.teinte ?? -1, k.angle || 0, 0], i * 4);
		});
		gl.uniform4fv(u.uCre, cre);
		gl.uniform4fv(u.uEtat, eta);
		gl.uniform4fv(u.uAnim, ani);
		gl.uniform1f(u.uN, tri.length);
	}

	// une seule étoile au milieu, sans l'eau
	function seule(c, cote, graine, temps, echelle, o = {}) {
		const { gl, u } = c;
		gl.viewport(0, 0, cote, cote);
		gl.uniform2f(u.uRes, cote, cote);
		gl.uniform1f(u.uTemps, temps);
		gl.uniform2f(u.uSouris, ...(o.souris || [-999, -999]));
		gl.uniform1f(u.uLampe, o.lampe || 0);
		gl.uniform1f(u.uFond, 0);
		envoyer(gl, u, [{ vis: 1, ...o, x: cote / 2, y: cote / 2, taille: cote * echelle, graine }]);
		gl.clearColor(0, 0, 0, 0);
		gl.clear(gl.COLOR_BUFFER_BIT);
		gl.drawArrays(gl.TRIANGLES, 0, 3);
	}

	let atelier = null;
	function rendre(graine, cote, temps, echelle, o) {
		if (!atelier) {
			const cv = document.createElement("canvas");
			const c = contexte(cv, { preserveDrawingBuffer: true });
			if (!c) return null;
			atelier = { cv, ...c };
		}
		if (atelier.cv.width !== cote) atelier.cv.width = atelier.cv.height = cote;
		seule(atelier, cote, graine, temps, echelle, o);
		return atelier.cv;
	}

	// une étoile seule, pour les cartes
	function portrait(graine, cote = 120, temps = 3, echelle = .3, o) {
		const cv = rendre(graine, cote, temps, echelle, o);
		return cv ? cv.toDataURL("image/png") : "";
	}

	function dessiner(ctx, graine, temps, echelle = .3, o) {
		const cv = rendre(graine, ctx.canvas.width, temps, echelle, o);
		if (!cv) return;
		ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
		ctx.drawImage(cv, 0, 0);
	}

	// un canvas à elle, pour l'atelier
	function vitrine(canvas) {
		const c = contexte(canvas);
		if (!c) return null;
		return (graine, temps, echelle, o) => seule(c, canvas.width, graine, temps, echelle, o);
	}

	// en png, pixels x4 bien nets
	function png(graine, temps, o, cote = 240, fois = 4) {
		const cv = rendre(graine, cote, temps, .38, o);
		if (!cv) return "";
		const grand = document.createElement("canvas");
		grand.width = grand.height = cote * fois;
		const x = grand.getContext("2d");
		x.imageSmoothingEnabled = false;
		x.drawImage(cv, 0, 0, grand.width, grand.height);
		return grand.toDataURL("image/png");
	}

	window.Abysse = { scene, portrait, dessiner, vitrine, png, PIX };
})();
