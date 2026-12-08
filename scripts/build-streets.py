"""Turns an OpenStreetMap (Overpass) download into src/geo/jabalpur.json.

You do not need to run this: the result is already in the project.
Usage: python3 scripts/build-streets.py overpass.json src/geo/jabalpur.json

Points are stored as whole numbers: metres east and north of the map centre. That keeps the file small.
"""
import json, math, sys
from collections import Counter, defaultdict

LAT0, LNG0 = 23.16, 79.929
MX = 111320 * math.cos(math.radians(LAT0))
MY = 110574
xy = lambda p: (round((p['lon'] - LNG0) * MX), round((p['lat'] - LAT0) * MY))
CLASS = {'trunk': 0, 'trunk_link': 0, 'primary': 1, 'primary_link': 1, 'secondary': 2, 'secondary_link': 2,
         'tertiary': 2, 'tertiary_link': 2, 'unclassified': 3, 'residential': 4, 'living_street': 4}

els = json.load(open(sys.argv[1]))['elements']
roads = [e for e in els if e['type'] == 'way' and e.get('tags', {}).get('highway') in CLASS]

# Roads meet where they share an OpenStreetMap node.
uses = Counter(n for r in roads for n in r['nodes'])
pos = {n: xy(p) for r in roads for n, p in zip(r['nodes'], r['geometry'])}


def simplify(points, tol):
    if len(points) < 3:
        return points
    (x1, y1), (x2, y2) = points[0], points[-1]
    length = math.hypot(x2 - x1, y2 - y1) or 1
    far, at = 0, 0
    for i, (x, y) in enumerate(points[1:-1], 1):
        d = abs((x2 - x1) * (y1 - y) - (x1 - x) * (y2 - y1)) / length if (x1, y1) != (x2, y2) else math.hypot(x - x1, y - y1)
        if d > far:
            far, at = d, i
    if far <= tol:
        return [points[0], points[-1]]
    return simplify(points[:at + 1], tol)[:-1] + simplify(points[at:], tol)


# Everything outside this box (metres) is cut away.
W, E, S, N = -7000, 6900, -7700, 7400
inside = lambda p: W <= p[0] <= E and S <= p[1] <= N


def clip(points):
    """Cuts a closed area to the box, one side at a time."""
    for axis, limit, sign in ((0, W, 1), (0, E, -1), (1, S, 1), (1, N, -1)):
        result = []
        for a, b in zip(points, points[1:] + points[:1]):
            ain, bin_ = sign * (a[axis] - limit) >= 0, sign * (b[axis] - limit) >= 0
            if ain: result.append(a)
            if ain != bin_:
                t = (limit - a[axis]) / (b[axis] - a[axis])
                result.append((round(a[0] + t * (b[0] - a[0])), round(a[1] + t * (b[1] - a[1]))))
        points = result
    return points


def longest_inside(points):
    runs, run = [], []
    for p in points:
        if inside(p): run.append(p)
        elif run: runs.append(run); run = []
    return max(runs + [run], key=len)


edges = []
for r in roads:
    kind, oneway = CLASS[r['tags']['highway']], r['tags'].get('oneway') == 'yes' or r['tags'].get('junction') == 'roundabout'
    if r['tags'].get('oneway') == '-1':
        r['nodes'].reverse()
        oneway = True
    start = 0
    for i in range(1, len(r['nodes'])):
        if uses[r['nodes'][i]] > 1 or i == len(r['nodes']) - 1:
            part = r['nodes'][start:i + 1]
            pts = [pos[n] for n in part]
            metres = sum(math.dist(a, b) for a, b in zip(pts, pts[1:]))
            if all(map(inside, pts)):
                edges.append([part[0], part[-1], kind, int(oneway), round(metres), simplify(pts, 6)])
            start = i

# Keep the largest set of streets where every point can reach every other point, respecting one-way streets.
out, back = defaultdict(list), defaultdict(list)
for a, b, _, one, *_ in edges:
    out[a].append(b); back[b].append(a)
    if not one:
        out[b].append(a); back[a].append(b)


def reach(start, graph):
    seen, todo = {start}, [start]
    while todo:
        for n in graph[todo.pop()]:
            if n not in seen:
                seen.add(n); todo.append(n)
    return seen


hub = min(out, key=lambda n: math.hypot(pos[n][0], pos[n][1]))
keep = reach(hub, out) & reach(hub, back)
index, nodes, packed = {}, [], []
for a, b, kind, one, metres, pts in edges:
    if a not in keep or b not in keep:
        continue
    for n in (a, b):
        if n not in index:
            index[n] = len(index); nodes += pos[n]
    packed.append([index[a], index[b], kind, one, metres] + [v for p in pts[1:-1] for v in p])


def shape(e, tol):
    points = [xy(g) for g in e['geometry']]
    points = clip(points[:-1]) if points[0] == points[-1] else longest_inside(points)
    return [v for p in simplify(points, tol) for v in p]


def area(flat):
    p = list(zip(flat[::2], flat[1::2]))
    return abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(p, p[1:] + p[:1]))) / 2


water, parks, rail, rivers = [], [], [], []
for e in els:
    t = e.get('tags', {})
    if e['type'] == 'way':
        if t.get('natural') == 'water':
            s = shape(e, 8)
            if area(s) > 4000: water.append(s)
        elif t.get('leisure') in ('park', 'garden') or t.get('landuse') in ('forest', 'grass') or t.get('natural') == 'wood':
            s = shape(e, 8)
            if area(s) > 2500: parks.append(s)
        elif t.get('railway') == 'rail' and not t.get('service'):
            rail.append(shape(e, 10)) if len(shape(e, 10)) > 2 else None
        elif t.get('waterway') == 'river' and t.get('name'):
            rivers.append([t['name']] + shape(e, 15))
    elif e['type'] == 'relation' and t.get('natural') == 'water':
        # Join the outer pieces of a large water area end to end.
        parts = [[xy(g) for g in m['geometry']] for m in e['members'] if m['role'] == 'outer' and m.get('geometry')]
        while parts:
            ring = parts.pop(0)
            joined = True
            while joined and ring[0] != ring[-1]:
                joined = False
                for i, p in enumerate(parts):
                    if p[0] == ring[-1]: ring += p[1:]
                    elif p[-1] == ring[-1]: ring += p[-2::-1]
                    else: continue
                    parts.pop(i); joined = True
                    break
            s = [v for p in simplify(clip(ring), 12) for v in p]
            if area(s) > 4000: water.append(s)

json.dump({'source': '© OpenStreetMap contributors, ODbL 1.0', 'centre': [LAT0, LNG0], 'metresPerDegree': [round(MY, 1), round(MX, 1)],
           'nodes': nodes, 'edges': packed, 'water': water, 'parks': parks, 'rail': rail, 'rivers': rivers},
          open(sys.argv[2], 'w'), separators=(',', ':'), ensure_ascii=False)
print(len(index), 'junctions,', len(packed), 'streets,', round(sum(e[4] for e in packed) / 1000), 'km;', len(water), 'water', len(parks), 'parks', len(rail), 'rail', len(rivers), 'rivers')
