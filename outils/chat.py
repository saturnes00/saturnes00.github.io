# icone.png -> js/chat.js : le chat en tracés lisses (svg)
# corps : la silhouette, les yeux en trous ; yeux : leur forme, leur pupille au repos, sa course, sa version dilatée et leurs coins
import sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage
from skimage import measure
from skimage.draw import polygon2mask
from skimage.morphology import convex_hull_image

ICI = Path(__file__).parent
TAILLE = .74


def chemin(masque, tolerance=.7):
	# lissé un peu avant de suivre le bord, sinon on garde les marches de l'image
	doux = ndimage.gaussian_filter(masque.astype(float), 1.2)
	morceaux = []
	for c in measure.find_contours(np.pad(doux, 2), .5):
		c = measure.approximate_polygon(c, tolerance) - 2
		if len(c) < 4:
			continue
		morceaux.append("M" + "L".join(f"{x:.1f} {y:.1f}" for y, x in c) + "Z")
	return "".join(morceaux)


def rond(masque):
	# le bord, lissé entre les pointes : les courbes sont rondes, les pointes restent des pointes
	doux = ndimage.gaussian_filter(masque.astype(float), 1)
	morceaux = []
	for c in measure.find_contours(np.pad(doux, 2), .5):
		c = c[:-1] - 2
		long = np.r_[0, np.cumsum(np.hypot(*(np.roll(c, -1, axis=0) - c).T))]
		n = int(long[-1])
		if n < 12:
			continue
		ferme = np.r_[c, c[:1]]
		c = np.stack([np.interp(np.arange(n) * long[-1] / n, long, ferme[:, i]) for i in (0, 1)], axis=1)
		avant, apres = c - np.roll(c, 5, axis=0), np.roll(c, -5, axis=0) - c
		angle = np.abs(np.arctan2(avant[:, 0] * apres[:, 1] - avant[:, 1] * apres[:, 0], (avant * apres).sum(axis=1)))
		pointes = np.nonzero((angle > .6) & (angle == ndimage.maximum_filter1d(angle, 9, mode="wrap")))[0]
		if len(pointes) == 0:
			pts = ndimage.gaussian_filter1d(c, 6, axis=0, mode="wrap")[::3]
		else:
			pts = []
			for i, d in enumerate(pointes):
				f = pointes[(i + 1) % len(pointes)]
				bout = c[np.arange(d, f + 1 if f > d else f + n + 1) % n]
				# prolongé en miroir de chaque côté, pour que les deux bouts ne bougent pas
				m = len(bout) - 1
				large = np.r_[2 * bout[0] - bout[:0:-1], bout, 2 * bout[-1] - bout[-2::-1]]
				pts.append(ndimage.gaussian_filter1d(large, min(6, m / 4), axis=0)[m:2 * m][::3])
			pts = np.concatenate(pts)
		morceaux.append("M" + "L".join(f"{x:.1f} {y:.1f}" for y, x in pts) + "Z")
	return "".join(morceaux)


def arrondir(oeil, pup):
	# la pupille de l'icône cache le bas de l'oeil : on prolonge ses deux bords jusqu'à ce qu'ils se rejoignent
	px = np.nonzero(pup)[1]
	bouts = []
	for cote in (np.arange(px.min() - 1), np.arange(px.max() + 2, oeil.shape[1])):
		bas = np.nonzero(oeil[:, cote].any(axis=1))[0].max() - 3
		ys = np.arange(bas - 12, bas + 1)
		bord = [cote[oeil[y, cote]].min() if cote[0] == 0 else cote[oeil[y, cote]].max() for y in ys]
		pente, x = np.polyfit(ys - bas, bord, 1)
		bouts.append((x, float(bas), pente))
	(xg, yg, pg), (xd, yd, pd) = bouts
	# là où les deux tangentes se croisent
	yc = (xd - xg + pg * yg - pd * yd) / (pg - pd)
	xc = xg + pg * (yc - yg)
	t = np.linspace(0, 1, 60)[:, None]
	courbe = (1 - t) ** 2 * [yg, xg] + 2 * t * (1 - t) * [yc, xc] + t ** 2 * [yd, xd]
	fond = polygon2mask(oeil.shape, courbe)
	dessus = oeil.copy()
	dessus[int(min(yg, yd)) + 1:] = False
	return dessus | fond


def course(oeil, rx, ry, marge=3):
	# le plus grand ovale où le centre de la pupille peut se promener sans qu'elle touche le bord
	y, x = np.mgrid[-80:81, -80:81]
	libre = ndimage.binary_erosion(oeil, (x / (rx + marge)) ** 2 + (y / (ry + marge)) ** 2 <= 1)
	a = np.linspace(0, 2 * np.pi, 48, endpoint=False)
	mieux = (0,)
	for cy, cx in np.argwhere(libre)[::3]:
		for la in range(4, 60, 1):
			for ha in range(max(4, la // 3), la + 1):
				if la * ha <= mieux[0]:
					continue
				if not libre[np.rint(cy + ha * np.sin(a)).astype(int), np.rint(cx + la * np.cos(a)).astype(int)].all():
					break
				mieux = (la * ha, cx, cy, la, ha)
	return [int(v) for v in mieux[1:]]


def main():
	img = np.asarray(Image.open(ICI / "icone.png").convert("L")) > 128
	ys, xs = np.nonzero(img)
	img = img[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
	h, l = img.shape

	trous, n = measure.label(~img, return_num=True, connectivity=1)
	yeux = []
	for k in range(1, n + 1):
		m = trous == k
		yy, xx = np.nonzero(m)
		if yy.min() == 0 or xx.min() == 0 or yy.max() == h - 1 or xx.max() == l - 1 or m.sum() < 200:
			continue
		yeux.append(m)
	if len(yeux) != 3:
		sys.exit("attendu 3 yeux, trouve %d" % len(yeux))

	corps = img.copy()
	sortie = []
	for m in yeux:
		# la pupille touche le bord de l'oeil : c'est le blanc dans l'enveloppe de l'oeil (ligne par ligne, on attrapait du visage)
		pup = convex_hull_image(m) & img
		pup = measure.label(pup) == np.bincount(measure.label(pup).ravel())[1:].argmax() + 1
		oeil = m | pup
		py, px = np.nonzero(pup)
		# un peu plus petite que sur l'icône : il lui faut la place de bouger
		rx, ry = (px.max() - px.min() + 1) / 2 * TAILLE, (py.max() - py.min() + 1) * .62 * TAILLE
		oy, ox = np.nonzero(oeil)
		g, d = ox.argmin(), ox.argmax()
		oeil = arrondir(oeil, pup)
		corps |= pup
		corps &= ~oeil
		x, y, la, ha = course(oeil, rx, ry)
		# dilatée : un grand rond, recentré là où l'oeil est large pour qu'il puisse encore bouger
		grand = ry * (1.1 if oy.mean() < 290 else .95)
		dx, dy, dla, dha = course(oeil, grand, grand, 2)
		sortie.append({
			"d": rond(oeil),
			"cy": float(oy.mean()), "cx": float(ox.mean()),
			"pupille": [round(float(v), 1) for v in (x, y, rx, ry)],
			"course": [la, ha],
			"dilatee": [dx, dy, round(float(grand), 1), dla, dha],
			# pour l'oeil fermé : coin gauche, coin droit, le bas
			"coins": [int(ox[g]), int(oy[g]), int(ox[d]), int(oy[d]), int(oy.max())],
		})

	# gauche, droite, puis le troisième (le plus haut)
	sortie.sort(key=lambda e: e["cy"])
	sortie = sorted(sortie[1:], key=lambda e: e["cx"]) + sortie[:1]
	# les deux grands yeux bougent pareil
	sortie[0]["course"] = sortie[1]["course"] = [min(v) for v in zip(sortie[0]["course"], sortie[1]["course"])]
	petit = [min(v) for v in zip(sortie[0]["dilatee"][2:], sortie[1]["dilatee"][2:])]
	for e in sortie[:2]:
		e["dilatee"][2:] = petit
	# la silhouette, puis les yeux par-dessus en trous
	plein = chemin(ndimage.binary_fill_holes(corps))
	corps = plein + "".join(e["d"] for e in sortie)
	lignes = [
		"// fait par outils/chat.py",
		"window.CHAT = {",
		f"\tl: {l}, h: {h},",
		f'\tcorps: "{corps}",',
		# le contour seul, sans les trous : pour le chat qui dort
		f'\tplein: "{plein}",',
		"\tyeux: [",
	]
	for e in sortie:
		lignes.append(f'\t\t{{ d: "{e["d"]}", pupille: {e["pupille"]}, course: {e["course"]}, dilatee: {e["dilatee"]}, coins: {e["coins"]} }},')
	lignes += ["\t],", "};", ""]
	(ICI.parent / "js" / "chat.js").write_text("\n".join(lignes))
	# l'icone d'onglet : le chat blanc sur un carré noir
	m = 60
	(ICI.parent / "images" / "favicon.svg").write_text(
		f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{-m} {-m - 60} {l + 2 * m} {l + 2 * m}">'
		f'<rect x="{-m}" y="{-m - 60}" width="{l + 2 * m}" height="{l + 2 * m}" rx="120" fill="#000"/>'
		f'<path d="{corps}" fill="#fff" fill-rule="evenodd"/>'
		+ "".join(f'<ellipse cx="{e["pupille"][0]}" cy="{e["pupille"][1]}" rx="{e["pupille"][2]}" ry="{e["pupille"][3]}" fill="#fff"/>' for e in sortie)
		+ "</svg>\n")
	print(f"{l}x{h}, corps {len(corps)} car.", file=sys.stderr)


main()
