"""Draw a skeletal structure for the CHEM 3B Virtual Lab Hub in the lab manual's style (RDKit, black and white,
Times New Roman atom labels, same bond length as the manual's figures).
Usage (needs a Python with rdkit):  python draw_mol.py NAME 'SMILES' [WIDTH HEIGHT] [--keepH] [--nomethyl]
Writes ../img/mol/NAME.svg. Example: python draw_mol.py glycerol 'OCC(O)CO' 200 130"""
import sys, os
from rdkit import Chem
from rdkit.Chem import rdDepictor
from rdkit.Chem.Draw import rdMolDraw2D
rdDepictor.SetPreferCoordGen(True)
a = [x for x in sys.argv[1:] if not x.startswith('--')]; f = [x for x in sys.argv[1:] if x.startswith('--')]
name, smi = a[0], a[1]; w, h = (int(a[2]), int(a[3])) if len(a) >= 4 else (220, 170)
if '--keepH' in f:
    ps = Chem.SmilesParserParams(); ps.removeHs = False; m = Chem.MolFromSmiles(smi, ps)
else:
    m = Chem.MolFromSmiles(smi)
assert m is not None, 'bad SMILES'
rdDepictor.Compute2DCoords(m)
d = rdMolDraw2D.MolDraw2DSVG(w, h); o = d.drawOptions()
o.useBWAtomPalette(); o.bondLineWidth = 2; o.explicitMethyl = '--nomethyl' not in f; o.fixedBondLength = 34; o.clearBackground = False
o.addStereoAnnotation = False; o.padding = 0.06; o.minFontSize = 15; o.maxFontSize = 18; o.multipleBondOffset = 0.18
font = '/System/Library/Fonts/Supplemental/Times New Roman.ttf'
if os.path.exists(font): o.fontFile = font
d.DrawMolecule(m); d.FinishDrawing()
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'img', 'mol', name + '.svg')
open(out, 'w').write(d.GetDrawingText()); print('wrote', os.path.normpath(out))
