# remet à jour les poids affichés dans l'anneau de forest-utilities.html
# à relancer avant chaque publication
import re
from pathlib import Path

RACINE = Path(__file__).parent.parent
DOSSIERS = {
	"images": RACINE.glob("images/*.*"),
	"js": RACINE.glob("js/*.js"),
	"polices": RACINE.glob("polices/*.*"),
	"pages": RACINE.glob("*.html"),
	"styles": RACINE.glob("css/*.css"),
}

lignes = []
for nom, fichiers in DOSSIERS.items():
	poids = sorted(((f.stat().st_size, f.name) for f in fichiers), reverse=True)
	total = sum(o for o, _ in poids)
	liste = " ".join(f"{f}:{o}" for o, f in poids)
	lignes.append((total, f'\t\t\t\t\t\t<li data-fichiers="{liste}">{nom} <span>{round(total / 1000)} Ko</span></li>\n'))

page = RACINE / "forest-utilities.html"
texte, n = re.subn(r"(\t+<li data-fichiers=.*?</li>\n)+", "".join(l for _, l in sorted(lignes, reverse=True)), page.read_text())
assert n == 1, "la liste de l'anneau est introuvable"
page.write_text(texte)
