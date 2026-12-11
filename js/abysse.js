/* Seaditors — l'abysse : eau tramée et créatures génératives, en WebGL.

   Les créatures s'inspirent des dessins de Thémia sans les recopier : un corps mou fait de
   membres qui s'effilent, un contour doublé de lignes parallèles (des « courbes de niveau »
   de la forme), des cellules coupées en labyrinthe et une spirale au cœur.
   Tout est calculé pixel par pixel sur une grille de gros pixels (PIX px CSS) :
   le trait reste net, comme du pixel art.

   Abysse.scene(canvas)            → la scène plein écran (eau + créatures + lanterne)
   Abysse.portrait(graine, taille) → une image (dataURL) d'une créature seule, fond transparent
*/
(() => {
  const PIX = 3;

  const VERTEX = `attribute vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }`;

  const FRAGMENT = `
precision highp float;
uniform vec2 uRes;
uniform float uTemps;
uniform vec2 uSouris;
uniform float uLampe;
uniform vec4 uCre[4];      // x, y (gros pixels), taille (gros pixels), graine
uniform float uVis[4];     // 0 → 1 : la créature apparaît
uniform float uFond;       // 1 : eau tramée, 0 : transparent
uniform float uEcart;      // écart entre deux lignes, en gros pixels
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

// La forme : un corps + 4 à 8 membres coudés qui s'effilent et ondulent
float creature(vec2 p, float g, float t){
  p += .11 * (vec2(bruit(p * 1.8 + g + t * .15), bruit(p * 1.8 - g - t * .15)) - .5);
  float d = length(p * vec2(1., 1.25)) - (.24 + .1 * h1(vec2(g, 9.)));
  for (int i = 0; i < 8; i++){
    float fi = float(i);
    if (h1(vec2(fi, g)) < .3) continue;
    float a = fi / 8. * 6.2832 + g * 2.1 + .25 * sin(t * .35 + fi * 1.7 + g);
    float lon = .5 + .55 * h1(vec2(fi * 7., g));
    vec2 dir = vec2(cos(a), sin(a));
    float coude = (h1(vec2(g, fi * 3.)) - .5) * 2.2 + .35 * sin(t * .45 + fi * 2.3 + g);
    vec2 milieu = dir * lon * .55 + vec2(-dir.y, dir.x) * coude * .16;
    vec2 dir2 = vec2(cos(a + coude * .9), sin(a + coude * .9));
    vec2 bout = milieu + dir2 * lon * .55;
    float r = .12 + .08 * h1(vec2(fi * 5., g + 1.));
    // Un membre sur trois finit en tentacule fin, les autres en bout arrondi et dodu
    float tentacule = step(.66, h1(vec2(fi * 11., g + 2.)));
    float rb = mix(.06 + .06 * h1(vec2(fi, g + 3.)), .004, tentacule);
    float m = smin(capsule(p, dir * .1, milieu, r, r * .8), capsule(p, milieu, bout, r * .8, rb), .09);
    d = smin(d, m, .15);
  }
  return d;
}

void main(){
  vec2 px = floor(gl_FragCoord.xy) + .5;
  float t = uTemps;
  vec2 versSouris = px - uSouris;
  float lampe = uLampe * exp(-dot(versSouris, versSouris) / (2. * 55. * 55.));

  vec4 couleur = vec4(0.);
  if (uFond > .5){
    // L'eau : un bruit qui dérive, plus clair vers la surface, tramé en 4 tons (matrice de Bayer)
    vec2 q = px * .011;
    float v = fbm(q + vec2(t * .02, -t * .035) + fbm(q * 1.7 - t * .03));
    v = v * .66 + (px.y / uRes.y) * .3 - .05 + lampe * .55;
    float n = v * 3. + bayer4(px) - .5;
    vec3 c = n < 1. ? uNuit : (n < 2. ? uFond2 : (n < 3. ? uProfond : uViolet));
    if (lampe > .25 && n > 2.6) c = uRose;
    couleur = vec4(c, 1.);
  }

  for (int k = 0; k < 4; k++){
    vec4 C = uCre[k];
    float vis = uVis[k];
    if (vis < .01) continue;
    vec2 p = (px - C.xy) / C.z;
    if (dot(p, p) > 4.4) continue;
    // La souris repousse doucement la créature
    vec2 s = (uSouris - C.xy) / C.z;
    p += (p - s) * .12 * uLampe * exp(-dot(p - s, p - s) * 6.);
    float d = creature(p, C.w, t);
    float unPix = 1. / C.z;
    float ecart = uEcart * unPix;
    float ligne = 0.;
    float bande = 0.;
    if (abs(d) < unPix * .62){
      ligne = 1.;                                  // le contour
    } else if (d < 0.){
      float r = length(p);
      float v;
      if (r < .13){                                // une spirale au cœur
        v = r / ecart + atan(p.y, p.x) / 6.2832;
      } else {
        v = -d / ecart - t * .25;                  // les lignes parallèles coulent vers l'intérieur
      }
      bande = floor(-d / ecart);
      if (fract(v) < 1.15 / uEcart) ligne = 1.;
      // Les coupures en labyrinthe
      float coupe = bruit(p * 8.5 + C.w * 3.1 + vec2(0., t * .05));
      if (coupe > .64 && -d > ecart * 1.4 && r > .13) ligne = 0.;
    }
    // Apparition : la créature se dessine du cœur vers les bouts
    if (length(p) > vis * 2.2) ligne = 0.;
    if (ligne > 0.){
      // Une couleur par créature ; une bande sur trois s'éclaircit vers la lavande
      float choix = fract(C.w * .618);
      vec3 c = choix < .34 ? uCorail : (choix < .67 ? uRose : uViolet);
      if (mod(bande, 3.) < 1.) c = mix(c, uLavande, .3);
      if (abs(d) < unPix * .62) c = uLavande;
      c = mix(c, vec3(1.), lampe * .35);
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
    for (const n of ["uRes", "uTemps", "uSouris", "uLampe", "uCre", "uVis", "uFond", "uEcart", "uNuit", "uFond2",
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

  /** La scène plein écran. `etat()` est appelée à chaque image et renvoie créatures et lanterne. */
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
        const cre = new Float32Array(16), vis = new Float32Array(4);
        e.creatures.slice(0, 4).forEach((k, i) => {
          cre.set([k.x / PIX, H - k.y / PIX, k.taille / PIX, k.graine], i * 4);
          vis[i] = k.vis;
        });
        gl.uniform4fv(u.uCre, cre);
        gl.uniform1fv(u.uVis, vis);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
      requestAnimationFrame(image);
    };
    requestAnimationFrame(image);
    return { pause: (p) => { actif = !p; }, PIX };
  }

  // Un seul atelier pour tous les portraits (les navigateurs limitent le nombre de contextes WebGL)
  let atelier = null;
  function rendre(graine, cote, temps, echelle) {
    if (!atelier) {
      const cv = document.createElement("canvas");
      const c = contexte(cv, { preserveDrawingBuffer: true });
      if (!c) return null;
      atelier = { cv, ...c };
    }
    const { cv, gl, u } = atelier;
    if (cv.width !== cote) { cv.width = cv.height = cote; }
    gl.viewport(0, 0, cote, cote);
    gl.uniform2f(u.uRes, cote, cote);
    gl.uniform1f(u.uTemps, temps);
    gl.uniform2f(u.uSouris, -999, -999);
    gl.uniform1f(u.uLampe, 0);
    gl.uniform1f(u.uFond, 0);
    gl.uniform4fv(u.uCre, new Float32Array([cote / 2, cote / 2, cote * echelle, graine, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0]));
    gl.uniform1fv(u.uVis, new Float32Array([1, 0, 0, 0]));
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    return cv;
  }

  /** Une créature seule, centrée, sur fond transparent → dataURL PNG (net : agrandir en pixelated). */
  function portrait(graine, cote = 120, temps = 3, echelle = .3) {
    const cv = rendre(graine, cote, temps, echelle);
    return cv ? cv.toDataURL("image/png") : "";
  }

  /** La même, dessinée tout de suite dans un canvas 2D (pour l'animer image par image). */
  function dessiner(ctx, graine, temps, echelle = .3) {
    const cv = rendre(graine, ctx.canvas.width, temps, echelle);
    if (!cv) return;
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.drawImage(cv, 0, 0);
  }

  window.Abysse = { scene, portrait, dessiner, PIX };
})();
