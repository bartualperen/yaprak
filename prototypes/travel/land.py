"""Sample Natural Earth 1:110m land polygons on an equirectangular grid.
Public domain. https://www.naturalearthdata.com/downloads/110m-physical-vectors/110m-land/
python3 land.py ne_110m_land.geojson > land.json
"""
import json, sys
features = json.load(open(sys.argv[1]))['features']
rows = []
for i in range(84):
    lat = 84 - i * 1.8
    cols = set()
    for feature in features:
        points = []
        for ring in feature['geometry']['coordinates']:
            for (x1, y1), (x2, y2) in zip(ring, ring[1:]):
                if (y1 <= lat < y2) or (y2 <= lat < y1):
                    points.append(x1 + (lat-y1)*(x2-x1)/(y2-y1))
        points.sort()
        for left, right in zip(points[::2], points[1::2]):
            cols.update(j for j in range(200) if left <= -180 + j*1.8 < right)
    rows.append(sorted(cols))
print(json.dumps(rows, separators=(',', ':')))
