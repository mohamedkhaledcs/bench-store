"""Blank-tile guard. Decodes every product photo, measures how much of it differs from
the cream tile, and rewrites src/photo-ok.json with the ids that passed.
Run from the app folder: python3 scripts/check-photos.py
"""
import json, os
import numpy as np
from PIL import Image

TILE = np.array([238, 231, 220])
products = json.load(open('src/products.json'))
ok = []
for p in products:
    f = 'public' + p['images'][0]
    try:
        a = np.asarray(Image.open(f).convert('RGB')).astype(np.int16)
    except Exception:
        continue
    dev = np.abs(a - TILE).max(axis=2)
    if float((dev > 12).mean()) >= 0.03 and float(a.std()) >= 4:
        ok.append(p['id'])
json.dump(sorted(ok), open('src/photo-ok.json', 'w'))
print('passed', len(ok), 'of', len(products))
