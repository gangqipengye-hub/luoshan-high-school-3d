"""Read the exported courtyard GLB and test walkable geometry, independent of the generator.

Run python stair_audit.py [path/to/file.glb]. The tested dimensions are model
assumptions in metres, not a building-code or on-site safety assessment.
"""
import json
import struct
import sys
from pathlib import Path

import numpy as np

DEFAULT = Path(__file__).resolve().parent.parent / "罗山高中·新校区" / "罗山高中_教学楼.glb"
FLOOR, RISE, RUN, X0, X1 = 3.8, 3.8 / 22, .29, 18.92, 22.11
Y0, Y1 = 25.2 - 1.22, 25.2 + 1.22
TOL, HEAD = .027, 2.0


def read_tris(path):
    raw = path.read_bytes()
    if struct.unpack_from("<4sII", raw) != (b"glTF", 2, len(raw)):
        raise ValueError("Invalid GLB header")
    n, kind = struct.unpack_from("<I4s", raw, 12)
    if kind != b"JSON" or raw[24+n:28+n] != b"BIN\x00":
        raise ValueError("Expected JSON and embedded BIN chunks")
    doc = json.loads(raw[20:20+n])

    def array(i):
        a = doc["accessors"][i]
        v = doc["bufferViews"][a["bufferView"]]
        off = 28 + n + v.get("byteOffset", 0) + a.get("byteOffset", 0)
        dt = np.dtype({5121: "u1", 5123: "<u2", 5125: "<u4", 5126: "<f4"}[a["componentType"]])
        width = {"SCALAR": 1, "VEC3": 3}[a["type"]]
        return np.ndarray((a["count"], width), dt, raw, off,
                          (v.get("byteStride", width * dt.itemsize), dt.itemsize))

    parts = []
    for i in doc["scenes"][doc.get("scene", 0)]["nodes"]:
        node = doc["nodes"][i]
        if set(node) & {"matrix", "rotation", "scale", "children"}:
            raise ValueError("This audit expects the generator's world-space meshes")
        for p in doc["meshes"][node["mesh"]]["primitives"]:
            xyz = array(p["attributes"]["POSITION"])[:, [0, 2, 1]].copy()
            xyz += np.array(node.get("translation",[0,0,0]))[[0,2,1]]
            xyz[:, 1] *= -1  # glTF Y-up to courtyard coordinates.
            parts.append(xyz[array(p["indices"]).reshape(-1, 3)])
    return np.concatenate(parts)


def overlaps(t, lower, upper):
    """Exact triangle / box test, after the three AABB comparisons."""
    if not len(t):
        return False
    v = t - (lower + upper) * .5
    extent = (upper - lower) * .5
    edges = np.roll(v, -1, axis=1) - v
    normal = np.cross(edges[:, 0], edges[:, 1])
    cross = np.cross(edges[:, :, None], np.eye(3)).reshape(-1, 9, 3)
    axes = np.concatenate([normal[:, None], cross], axis=1)
    proj = v @ axes.transpose(0, 2, 1)
    bound = abs(axes) @ extent + 1e-8
    separated = (proj.min(1) > bound) | (proj.max(1) < -bound)
    return bool(np.any(~separated.any(1)))


class Region:
    def __init__(self, t):
        self.t = t.astype(float)
        self.lo, self.hi = self.t.min(1), self.t.max(1)
        self.flat = self.hi[:, 2] - self.lo[:, 2] < .002

    def clear(self, x0, x1, y0, y1, z):
        lo = np.array([x0, y0, z + .045])
        hi = np.array([x1, y1, z + HEAD])
        mask = ((self.hi > lo) & (self.lo < hi)).all(1)
        return not overlaps(self.t[mask], lo, hi)

    def levels(self, x, y):
        """Horizontal triangles actually covering a point, not just their bounding boxes."""
        mask = self.flat & (self.lo[:, 0] <= x) & (self.hi[:, 0] >= x)
        mask &= (self.lo[:, 1] <= y) & (self.hi[:, 1] >= y)
        t = self.t[mask]
        d = t[:, :, :2] - [x, y]
        e = np.roll(d, -1, axis=1)
        c = d[:, :, 0] * e[:, :, 1] - d[:, :, 1] * e[:, :, 0]
        keep = ((c >= -1e-7).all(1) | (c <= 1e-7).all(1)) & (abs(c.sum(1)) > 1e-7)
        return t[keep, 0, 2]

    def floor(self, x, y, z):
        return bool(np.any(abs(self.levels(x, y) - z) < TOL))


def verify(path):
    t = read_tris(path)
    lo, hi = t.min(1), t.max(1)
    failures = []
    for sx, sy, name, old in [(-1, 1, "L1", "A"), (1, 1, "R1", "B"),
                              (-1, -1, "L7", "C"), (1, -1, "R7", "D")]:
        def region(x0, x1, y0, y1):
            x, y = sorted((sx*x0, sx*x1)), sorted((sy*y0, sy*y1))
            mask = (hi[:, 0] > x[0]) & (lo[:, 0] < x[1])
            mask &= (hi[:, 1] > y[0]) & (lo[:, 1] < y[1])
            return Region(t[mask] * [sx, sy, 1])

        r = region(15, 25.5, 22.6, 27.8)
        errors = []
        good, landings, entries = 0, 0, 0
        for f in range(4):
            z = f * FLOOR
            # Find an opening connecting the main corridor to the floor landing.
            passage = any(r.clear(15.73, 18.22, y-.39, y+.39, z) and
                          all(r.floor(x, y, z) for x in (15.8, 16.91, 17.34, 17.85))
                          for y in (25.2, Y0, Y1, 24.59, 25.81))
            landing = r.clear(17.78, 18.48, Y0-.32, Y1+.32, z)
            if passage and landing and all(r.floor(18.13, y, z) for y in (Y0, 25.2, Y1)):
                entries += 1
            else:
                errors.append(f"{f+1}F: corridor or landing blocked / unsupported")
            if f == 3:
                break
            for k, y in enumerate((Y0, Y1)):
                for j in range(11):
                    x = X0 + (j + .5)*RUN if k == 0 else X1 - (j + .5)*RUN
                    top = z + (k*11 + j + 1)*RISE
                    support = all(r.floor(x, y + d, top) for d in (-.83, 0, .83))
                    clear = r.clear(x-.12, x+.12, y-.79, y+.79, top)
                    # Span each riser at the higher tread level to catch thin
                    # transverse railings or glazing exactly at the transitions.
                    edge = x + (RUN/2 if k else -RUN/2)
                    clear &= r.clear(edge-.05, edge+.05, y-.79, y+.79, top)
                    if j == 10:
                        end = X0 if k else X1
                        clear &= r.clear(end-.05, end+.05, y-.79, y+.79, top)
                    if support and clear:
                        good += 1
                    else:
                        reason = "missing tread" if not support else "obstructed headroom"
                        errors.append(f"{f+1}F run {k+1} step {j+1}: {reason}")
                # No continuous through-floor slab may remain across either flight.
                if any(r.floor(x, y, z + FLOOR) for x in (19.97, 20.62, 21.61)):
                    errors.append(f"{f+1}F run {k+1}: slab crosses well")
                foot = z + k*FLOOR
                if not r.clear(18.09, X0-.035, y-.32, y+.32, foot):
                    errors.append(f"{f+1}F run {k+1}: floor connection blocked")
            half = z + FLOOR/2
            support = all(r.floor(x, y, half) for x in (22.36, 23.7, 24.96)
                          for y in (Y0, 25.2, Y1))
            clear = r.clear(X1+.04, 24.35, Y0-.53, Y1+.53, half)
            if support and clear:
                landings += 1
            else:
                errors.append(f"{f+1}F: half-level landing blocked / unsupported")

        # An old switchback would show a succession of horizontal tread heights
        # at either side of its centre. Count those heights away from storey levels.
        former = region(5.6, 9.3, 33.2, 37.7)
        count = 0
        for x in (6.605, 7.45, 8.295):
            levels = np.concatenate([former.levels(x, y) for y in np.arange(33.49, 36.46, .145)])
            levels = levels[(levels > .05) & (levels < 11.39)]
            count = max(count, len(set(np.round(levels / RISE).astype(int)) - {0, 22, 44, 66}))
        if count > 3:
            errors.append(f"old {old} contains a stepped sequence ({count} distinct heights)")
        print(f"{name}: steps {good}/66, floor entries {entries}/4, "
              f"half-landings {landings}/3, old {old} intermediate levels {count}")
        if errors:
            failures.append(f"{name} ({len(errors)}): " + " | ".join(errors[:5]))
    if failures:
        raise SystemExit("\n".join(failures))
    print("PASS: 4 stairwells, 24 flights, 264 steps, 12 half-landings, 16 floor entries.")


if __name__ == "__main__":
    verify(Path(sys.argv[1]) if len(sys.argv) > 1 else DEFAULT)
