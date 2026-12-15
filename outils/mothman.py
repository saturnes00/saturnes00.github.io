# le logo de Forest Utilities -> js/mothman.js et images/favicon-foret.svg
# le Mothman, une case = un pixel, deux couleurs
# on dessine la moitié droite (x = distance au centre), la gauche est son miroir
from pathlib import Path
import numpy as np
from skimage.draw import polygon2mask

ICI = Path(__file__).parent
DEMI, H = 28, 34
# l'oeil : 6 x 6 sans ses coins, au même endroit dans les deux poses
OEIL = (2, 13)


def poly(*pts):
	return polygon2mask((H, DEMI), [(y - 6, x) for x, y in pts])


def mothman(ouvert):
	o = lambda x: 4 + (x - 4) * ouvert
	m = poly((o(5), 24), (o(9), 17), (o(17), 10), (o(27.6), 5.9), (o(27.6), 10), (o(25), 17), (o(21), 24), (o(13), 27), (o(5), 27))
	m |= poly((o(5), 28), (o(13), 28), (o(21), 26), (o(22), 31), (o(19), 36), (o(16), 34), (o(13), 38), (o(10), 34), (o(5), 32))
	if ouvert == 1:
		# une tache et une nervure par aile, comme un papillon de nuit
		y, x = np.mgrid[0:H, 0:DEMI]
		d = (x - 19) ** 2 + (y - 10) ** 2
		m &= ~((d > 4) & (d <= 10))
		for i in range(11, 22):
			m[22 + i % 2, i] = False
	# la tête et le corps, détachés des ailes par une case noire
	plein = np.zeros((H, DEMI), bool)
	for j, l in enumerate([4, 6, 7, 8, 8, 8, 8, 8, 8, 7, 6, 5, 6, 6, 5, 5, 4, 4, 3, 2, 1]):
		plein[10 + j, :l + 1] = True
	bord = plein.copy()
	bord[1:] |= plein[:-1]; bord[:-1] |= plein[1:]; bord[:, 1:] |= plein[:, :-1]
	m = (m & ~bord) | plein
	# le duvet du cou, les antennes, les griffes
	m[21, :6] = np.arange(6) % 2 == 0
	for i, j in [(3, 9), (3, 8), (4, 7), (4, 6), (5, 5), (6, 4), (7, 3), (8, 2), (9, 2), (5, 3), (6, 2), (7, 1), (7, 5), (8, 4), (9, 4)]:
		m[j, i] = True
	m[31, 1:4] = True
	m[32, [1, 3]] = True
	for j in range(6):
		for i in range(6):
			if not (i in (0, 5) and j in (0, 5)):
				m[OEIL[1] + j, OEIL[0] + i] = False
	return m


def chemin(m):
	# un rectangle par suite de cases
	d = ""
	for y, ligne in enumerate(np.hstack([m[:, :0:-1], m])):
		bords = np.flatnonzero(np.diff(np.r_[0, ligne, 0]))
		for a, b in zip(bords[::2], bords[1::2]):
			d += f"M{a} {y}h{b - a}v1h{a - b}z"
	return d


def main():
	poses = [chemin(mothman(o)) for o in (1, .5)]
	l, (x, y) = 2 * DEMI - 1, OEIL
	yeux = [[DEMI - 1 - x - 5, y], [DEMI - 1 + x, y]]
	(ICI.parent / "js" / "mothman.js").write_text(
		"// fait par outils/mothman.py\nwindow.MOTHMAN = {\n"
		f"\tl: {l}, h: {H}, yeux: {yeux},\n\tposes: [\n" + "".join(f'\t\t"{p}",\n' for p in poses) + "\t],\n};\n")
	pup = "".join(f"M{a + 2} {b + 2}h2v2h-2z" for a, b in yeux)
	(ICI.parent / "images" / "favicon-foret.svg").write_text(
		'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 -14 63 63" shape-rendering="crispEdges">'
		f'<path d="M-4-14h63v63h-63z"/><path fill="#fff" d="{poses[0]}{pup}"/></svg>\n')


main()
