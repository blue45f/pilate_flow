"""Original webtoon portraits for the Atelier rig. Portrait curves are authored in mm."""
import math
from math import cos, pi, sin, tau

import bmesh
from mathutils import Quaternion, Vector
import numpy as np


PALETTE = {
    'top':       (6, 'b86c69'),
    'panel':     (6, 'a05c59'),
    'edge':      (6, 'f3b79a'),
    'inner':     (6, 'fff2dd'),
    'trouser':   (7, '2c4138'),
    'band':      (7, '374c41'),
    'grip':     (15, 'f8eddb'),
    'skin':      (5, 'f4c5a8'),
    'cheek':     (5, 'ed8d7a'),
    'lips':     (12, 'dc675e'),
    'smile':    (12, '883b37'),
    'brow':     (14, '4b332f'),
    'sclera':   (12, 'fff7ed'),
    'iris':     (12, '694231'),
    'ink':      (14, '291817'),
    'light':    (12, 'fffcf1'),
    'hair':     (13, '442d28'),
    'hairline': (13, '583a31'),
    'shadow':   (13, '271917'),
    'tie':      (15, 'c87962'),
}


STYLES = {
    'rose': {},
    'mint': {
        'hair': '242331', 'hairline': '42404d', 'shadow': '14141f', 'brow': '322630',
        'top': '638d82', 'panel': '527c72', 'edge': 'b9d9c6', 'inner': 'fff9eb',
        'band': '494654', 'trouser': '3a3945', 'iris': '664736', 'tie': '87c3a7',
        'skin': 'efb994', 'cheek': 'eb8e6c', 'lips': 'c56457', 'smile': '864333',
    },
    'oat': {
        'hair': '623525', 'hairline': '874932', 'shadow': '3b201b', 'brow': '61382a',
        'top': 'ecd9c0', 'panel': 'ceb296', 'edge': 'c78c66', 'inner': 'fcf0e5',
        'band': '77444b', 'trouser': '5a353e', 'iris': '825537', 'tie': '975764',
        'skin': 'e4a885', 'cheek': 'e5806a', 'lips': 'bd594f', 'smile': '874137',
    },
}


def palette_for(style):
    return {key: (band, STYLES[style].get(key, rgb)) for key, (band, rgb) in PALETTE.items()}


def curve(t, knots):
    """Interpolating Catmull-Rom with clamped ends, including the radius channels."""
    u = t * (len(knots) - 1)
    i = min(len(knots) - 2, int(u))
    a, b, c, d = (knots[max(0, min(len(knots) - 1, i + n))] for n in (-1, 0, 1, 2))
    t = u - i
    return b + .5 * t * ((c-a) + t * ((2*a-5*b+4*c-d) + t * (3*(b-c)+d-a)))


def profile(points):
    """Shape the dressed silhouette and soften the face while retaining skin topology."""
    x, y, z = (c.copy() for c in points.T)
    ax = np.abs(x)

    def ramp(t):
        t = np.clip(t, 0, 1)
        return t * t * (3 - 2 * t)

    # Slim the waist and upper legs gradually, avoiding joint or foot-length changes.
    body = ramp((.225-ax)/.08)
    waist = np.exp(-((z-1.045)/.152)**2) * body
    hip = np.exp(-((z-.775)/.21)**2) * body
    leg = np.exp(-((z-.677)/.185)**2)
    neck = np.exp(-((z-1.414)/.047)**2) * body
    points[:, 0] *= 1 - .105*waist - .042*hip - .248*neck
    points[:, 0] -= (x - np.sign(x) * .084) * .066 * leg
    points[:, 1] -= (y-.006) * (.086*waist + .064*hip + .092*neck)
    # Gentle tension folds radiating from the wrap seam.
    cloth = ramp((1.155-z)/.045) * ramp((z-1.001)/.035) * body
    points[:, 1] += .0018 * cloth * np.sin((z-.18*x)*136) * np.sign(y)
    front = ramp((-y-.025)/.04)
    jaw = np.exp(-((z-1.47)/.05)**2) * front
    points[:, 0] *= 1 - .13*jaw
    points[:, 2] += .013 * jaw * ramp((1.51-z)/.063)
    smile = np.exp(-((z-1.48)/.009)**2 - ((ax-.020)/.009)**2) * front
    points[:, 2] += .003 * smile
    points[:, 1] += front * (.005*np.exp(-((z-1.514)/.016)**2-(x/.018)**2) +
                              .006*np.exp(-((z-1.478)/.035)**2-(x/.026)**2))
    # Rebuild a continuous cheek / brow transition under the illustrated almond-shaped eyes.
    region = front * ramp((z-1.519)/.016) * ramp((1.582-z)/.017)
    region *= ramp((.066-ax)/.012) * ramp((ax-.004)/.011)
    target = -.0897 + 4.55*x*x
    points[:, 1] += region * (target - points[:, 1])
    nose = np.exp(-((z-1.51)/.018)**2) * ramp((.032-ax)/.016) * front
    points[:, 0] -= x * .218 * nose
    points[:, 1] += .0033 * nose
    points[:, 2] -= .002 * nose
    return points


class Portrait:
    def __init__(self, mesh, paint, style):
        self.style = style
        self.mesh = mesh
        self.paint = paint

    def vertex(self, p):
        return self.mesh.verts.new(Vector(p) * .001)

    def oval(self, p, radii, style, axis=None, n=12, rings=7):
        verts = bmesh.ops.create_uvsphere(self.mesh, u_segments=n, v_segments=rings, radius=1)['verts']
        for v in verts:
            offset = Vector([v.co[i] * radii[i] for i in range(3)])
            v.co = (Vector(p) + (axis @ offset if axis else offset)) * .001
        for f in {f for v in verts for f in v.link_faces}:
            self.paint(f, style)

    def sweep(self, knots, style, horizon=(0, -1, 0), n=8, steps=10):
        """A closed, tapered lock with a parallel-transported elliptical section."""
        path = np.array(knots, dtype=float)
        samples = [curve(j / steps, path) for j in range(steps + 1)]
        prev = []
        side = None
        for j, p in enumerate(samples):
            tangent = Vector((samples[min(steps, j+1)] - samples[max(0, j-1)])[:3]).normalized()
            depth = Vector(horizon) if side is None else tangent.cross(side)
            side = depth.cross(tangent).normalized()
            if side.length < .1:
                raise ValueError('Choose a section normal perpendicular to the first span')
            depth = tangent.cross(side).normalized()
            center = Vector(p[:3])
            row = [self.vertex(center + side * (max(.12, p[3])*sin(tau*i/n)) +
                               depth * (max(.12, p[4])*cos(tau*i/n))) for i in range(n)]
            if j == 0 or j == steps:
                tip = self.vertex(center + tangent * (-.24 if j == 0 else .24))
                for i in range(n):
                    self.paint(self.mesh.faces.new([row[i-1], row[i], tip]), style)
            if prev:
                for i in range(n):
                    self.paint(self.mesh.faces.new([prev[i-1], prev[i], row[i], row[i-1]]), style)
            prev = row

    def eyes(self, sign):
        # All feature strokes follow the curved facial plane, including the eyelashes.
        def lid(values, style, steps=9):
            self.sweep([(sign*x, -89.7 + .00455*x*x - depth,
                         z + (x-29)*({'mint': .042, 'rose': 0, 'oat': -.029}[self.style]),
                         height, radius)
                        for x, z, depth, height, radius in values], style, n=6, steps=steps)

        lid([(13, 1540, .6, .4, .9), (20, 1541.8, .9, 4.15, 1.6),
             (30, 1542.8, .9, 5.75, 2), (39, 1543.1, .75, 4.65, 1.7),
             (47.5, 1544.3, .4, .35, .65)], 'sclera', 12)
        turn = Quaternion((0, 0, 1), .246 * sign)
        self.oval((29.2*sign, -88.5, 1543.1), (6.72, 1.2, 6.05), 'ink', turn, 16)
        self.oval((29.2*sign, -89.2, 1542.7), (5.72, .91, 5.47), 'iris', turn, 16)
        self.oval((29.2*sign, -89.9, 1543.8), (3.85, .67, 3.7), 'ink', turn)
        self.oval((29.2*sign-1.7, -90.55-.42*sign, 1545.35), (1.43, .48, 1.24), 'light', turn, 8, 5)
        self.oval((29.2*sign+2.15, -90.0+.55*sign, 1540.3), (.62, .37, .55), 'light', turn, 7, 4)
        lid([(12.6, 1539.5, 1, .18, .28), (19.5, 1546, 1.7, .86, .81),
             (29.6, 1548.7, 2, 1.1, .98), (39, 1547.75, 2, 1.27, 1.13),
             (46.6, 1544.95, 1.2, 1.3, .95), (52.5, 1548, .9, .18, .18)], 'ink', 13)
        lid([(37, 1537.7, 1, .21, .24), (43.6, 1540, 1, .55, .5),
             (47.6, 1544.2, 1, .78, .59)], 'brow', 6)
        lid([(12.5, 1559.6, .9, .5, .82), (24, 1562, .8, 2.04, 1.15),
             (37, 1563.0, .93, 1.84, 1.34), (48, 1561.7, 1, .71, .72),
             (51, 1560.2, .55, .2, .29)], 'brow', 11)
        for i in range(2):
            lid([(41+i*3, 1547-i, 2.1, .61, .55),
                 (45+i*4, 1550-i, 2.9, .16, .2)], 'ink', 3)

    def smile(self):
        for s in (-1, 1):
            self.sweep([(0, -92.9, 1490.25, 1.4, 1.75), (6*s, -92.9, 1490.8, 2, 1.56),
                        (14*s, -91.7, 1490.2, 1.43, 1.8), (21*s, -86, 1492, .35, .9)],
                       'lips', n=6, steps=6)
        self.sweep([(-20, -89.6, 1490.7, .2, .45), (-12, -93.3, 1486.7, 1.7, 1.12),
                    (0, -92.8, 1486.4, 2.3, 1.85), (12, -93.3, 1486.7, 1.7, 1.12),
                    (20, -89.6, 1490.7, .2, .45)], 'lips', n=6)
        self.sweep([(-20, -86.1, 1491.6, .41, 1.24), (-13, -92.7, 1488.35, .62, .95),
                    (0, -94.42, 1488.65, .64, .65), (13, -92.7, 1488.35, .62, .95),
                    (20, -86.1, 1491.6, .41, 1.24)], 'smile', n=6)

    @staticmethod
    def hairline(a):
        """Normal direction of the edge, from centre part to nape."""
        end = np.interp(math.acos(cos(a)), [0, .33, .65, .96, 1.35, 1.70, 2.04, 2.6, pi],
                        [1.12, 1.105, 1.18, 1.43, 1.615, 1.53, 1.91, 2.4, 2.62])
        return Vector((sin(end)*sin(a), -sin(end)*cos(a), cos(end)))

    @staticmethod
    def scalp(direction, offset):
        return Vector(((83+offset)*direction.x, (100+offset)*direction.y-3, 1550+(109+offset)*direction.z))

    def cap(self):
        # Keep the scalp under the locks, including the gap between ear and temple.
        segments, rows = 44, 11
        top = Vector((0, 0, 1))
        crown = self.vertex(self.scalp(top, 0))
        foot = self.vertex((0, 13, 1554))
        prev = []
        for j in range(1, rows+1):
            row = [self.vertex(self.scalp(top.slerp(self.hairline(tau*i/segments), j/rows), 0))
                   for i in range(segments)]
            for i in range(segments):
                if prev:
                    self.paint(self.mesh.faces.new([prev[i-1], prev[i], row[i], row[i-1]]), 'shadow')
                else:
                    self.paint(self.mesh.faces.new([row[i-1], row[i], crown]), 'shadow')
                if j == rows:
                    self.paint(self.mesh.faces.new([row[i-1], row[i], foot]), 'shadow')
            prev = row

    def crown(self, sign):
        # A tapered swath is swept along great circles from the hairline to the tie.
        # The angular width follows the head itself. Clumps cannot peel off the scalp.
        count, n, steps = 10, 10, 11
        tie = Vector((0, .53, .848)).normalized()
        for k in range(count):
            prev, tone = [], {}
            for j in range(steps+1):
                row = []
                t = j / steps
                curl = sin(pi*t)
                for i in range(n):
                    angle = tau*i/n
                    a = sign * (k+.5+.61*sin(angle)) * pi/count
                    a += .031*sin(4*a) - .066*cos(a) + .028*cos(3*a)
                    start = self.hairline(a)
                    d = start.slerp(tie, .89*t)
                    roll = sign * (.095 + .15*cos(a)) * curl
                    d = Quaternion(tie, roll * min(1, .06+.32*k)) @ d
                    amplitude = 2.35 + 2.4*curl + .81*cos(k*5) + .55*sin(3*pi*t+k)
                    offset = .5 + (amplitude + .8)*cos(angle) + .72*curl
                    v = self.vertex(self.scalp(d, offset))
                    row.append(v)
                    tone[v] = (.16 + .46*max(0, cos(angle))**2 + .18*cos(k*2.1+angle*4)
                               + .21*sin(t*pi*3+k*.4)*max(0, cos(angle)))
                if j == 0 or j == steps:
                    tip = self.vertex(sum((v.co for v in row), Vector()) * (1000/n))
                    for i in range(n):
                        self.paint(self.mesh.faces.new([row[i-1], row[i], tip]), 'hair', tone)
                if prev:
                    for i in range(n):
                        self.paint(self.mesh.faces.new([prev[i-1], prev[i], row[i], row[i-1]]), 'hair', tone)
                prev = row

    def fringe(self, s):
        # Large swept sections, two smaller flyaways and a tapered strand in front of the ear.
        def lock(points, hue='hair', n=8, steps=11, normal=(0, -1, 0)):
            self.sweep([(s*x - 8*max(0, 1 - abs(x)/55), y, z+1.5*s, w, d)
                        for x, y, z, w, d in points], hue, normal, n, steps)

        lock([(1, -82, 1592, 2, 2), (15, -94, 1603, 12, 6), (35, -93, 1598, 16, 7),
              (56, -76, 1572, 13, 6), (69, -51, 1553, 9, 6),
              (75, -28, 1535, 2, 2)], steps=15)
        lock([(0, -85, 1592, 6, 5), (14, -91, 1618, 13, 8), (44, -74, 1618, 18, 11),
              (73, -46, 1598, 16, 6), (81, -12, 1574, 8, 5), (71, 28, 1567, 2, 1)],
             normal=(0, -1, .35), steps=13)
        lock([(15, -90, 1603, 1, 1), (32, -98, 1593, 7, 4),
              (47, -89, 1573, 7, 4), (61, -70, 1543, 4.9, 3),
              (71, -41, 1529, 2, 2), (74, -31, 1518, .3, .27)], 'hair', 7)
        lock([(17, -94, 1601, .4, .45), (28, -101, 1588, 1.65, 1.3),
              (39, -94, 1566, 1.2, 1.2), (53, -83, 1543, .8, .65),
              (64, -68, 1534, .15, .17)], 'brow', 5)
        lock([(68, -51, 1551, 3, 2), (74, -39, 1536, 5.8, 3.4),
              (72, -48, 1515, 3.5, 2.1), (67, -58, 1499, 1.7, 1.3),
              (67, -54, 1480, .21, .21)], 'hair', 6, normal=(s, -.4, 0))
        lock([(62, -54, 1552, 1, 1), (70, -55, 1523, 2.1, 1.5),
              (64, -64, 1504, 1.0, 1), (62, -60, 1490, .2, .18)], 'brow', 5, 8)
        lock([(3, -88, 1601, .41, .3), (16, -99, 1608, 1.4, 1.2),
              (40, -98, 1591, 1.14, .92), (60, -80, 1569, .5, .51),
              (70, -51, 1550, .1, .1)], 'hairline', 5, 13)

    def bun(self):
        axis = Quaternion((1, 0, 0), -.56)
        center = Vector((0, 55, 1669))
        self.oval(center, (38, 37, 36), 'shadow', axis, 16, 9)
        # Oblique rolled coils with staggered centres, set low enough for the head envelope.
        for i in range(6):
            angle = i*tau/6
            knots = []
            for k in range(7):
                u = k/6
                a = angle + 1.96*u
                r = 9 + 26*sin(pi*u)
                position = center + axis @ Vector((r*cos(a), r*sin(a), -25+61*u+2*cos(angle*2)))
                width = 7 + 11*sin(pi*u)
                knots.append((*position, width, width*.74))
            self.sweep(knots, 'hair', axis @ Vector((cos(angle), sin(angle), -.3)), 8, 11)
        self.oval(center+axis @ Vector((0, 0, 31)), (19, 17, 10), 'hair', axis)
        for height, radius, style in [(-30, 6.5, 'tie'), (-27, 3.15, 'edge')]:
            p = center+axis @ Vector((0, 0, height))
            self.oval(p, (45, 44, radius), style, axis, 24, 6)

    def bob(self):
        # A continuous under-layer keeps the short cut opaque through the turn.
        # Part at the left temple. Shape the ends to clear the clavicles.
        segments, rows = 88, 18
        part = Vector((-.21, -.03, .977)).normalized()
        crown = self.vertex(self.scalp(part, 6))
        base = self.vertex((0, 10, 1550))
        prev, tone = [], {}
        for j in range(1, rows+1):
            row = []
            t = j/rows
            for i in range(segments):
                a = tau*i/segments
                phi = math.acos(cos(a))
                span = np.interp(phi, [0, .27, .61, .78, .88, .99, 1.13, 1.53, 2.4, pi],
                                 [1.075, 1.10, 1.25, 1.40, 1.52, 2.39, 2.64, 2.68, 2.61, 2.57])
                angle = span*t
                fall = max(0, (angle-1.55)/1.14)
                turn = a - .14*sin(angle) + .089*sin(3*angle)*sin(a)
                flutes = 21*a + .29*sin(3*a)
                base_direction = Vector((sin(turn), -cos(turn), 0))
                direction = part.slerp(base_direction, min(angle/1.55, 1))
                # End in a soft inward curl, with strand widths preserved down to the hem.
                depth = 6.1 + (2.4*cos(flutes)+.83*sin(2*flutes))*min(1, t*4)
                depth += 6.1*sin(pi*fall) - 13.4*fall**4
                point = self.scalp(direction, depth)
                point.z -= 103*fall + 7*cos(flutes)*fall**5
                v = self.vertex(point)
                tone[v] = .34+.27*cos(flutes)+.12*sin(flutes*2)+.18*sin(3*pi*t)
                row.append(v)
            for i in range(segments):
                if prev:
                    self.paint(self.mesh.faces.new([prev[i-1], prev[i], row[i], row[i-1]]), 'hair', tone)
                else:
                    self.paint(self.mesh.faces.new([row[i-1], row[i], crown]), 'hair', tone)
                if j == rows:
                    self.paint(self.mesh.faces.new([base, row[i], row[i-1]]), 'shadow')
            prev = row
        self.sweep([(-21, -80, 1613, 5, 4), (-19, -80, 1629, 11, 7),
                    (-2, -68, 1646, 17, 6), (17, -39, 1657, 14, 6),
                    (21, -10, 1651, 3, 1)], 'hair', steps=15)

    def side_part(self, sign):
        # Long part on one side, shorter tucked section on the other.
        self.sweep([(-23, -78, 1616, 6, 4), (-7, -96, 1615, 15, 9),
                    (23, -102, 1599, 16, 8), (52, -88, 1581, 10, 5),
                    (76, -61, 1569, 6, 3), (84, -34, 1546, 1, 1)]
                   if sign == 1 else
                   [(-22, -78, 1616, 6, 4), (-45, -90, 1592, 13, 8), (-70, -54, 1565, 11, 6),
                    (-79, -36, 1537, 6, 3), (-67, -55, 1501, .4, .4)], 'hair', steps=14)
        self.sweep([(sign*48, -77, 1585, 3, 1.3), (sign*63, -80, 1568, 2, 1),
                    (sign*73, -57, 1541, 1.5, 1), (sign*71, -59, 1521, .31, .23)], 'hairline', n=6)

    def plait(self, sign):
        # Interleaved locks follow the crown, with ends gathered above the nape.
        for strand in range(3):
            path = []
            for j in range(22):
                t = j/21
                a = 2.365*t
                w = tau*(3.55*t + strand/3)
                arch = Vector((sign*sin(a), -.37*cos(a)+.66*t, cos(a)+.25*t)).normalized()
                p = self.scalp(arch, 6 + 4*cos(w) - 23*t**11)
                p += Vector((0, 9*sin(w), -5*sin(w)))
                path.append((*p, 6.9, 5.2))
            self.sweep(path, 'hair' if strand != 1 else 'brow', (0, -.3, 1), n=6, steps=35)

    def topknot(self, s):
        # Two fine locks soften the silhouette over the fuller body of the fringe.
        self.sweep([(s*6, -90, 1600, .45, .4), (s*24, -103, 1596, 1.2, .71),
                    (s*42, -96, 1570+s*4, 1.7, .85), (s*57, -83, 1548, .94, .56),
                    (s*73, -48, 1531, .26, .22)], 'hair', n=5, steps=12)
        self.sweep([(s*9, -67, 1622, 1, 1), (s*36, -74, 1634, 7, 4),
                    (s*61, -58, 1620, 9, 4.4), (s*82, -24, 1590, 5, 3),
                    (s*82, 17, 1576, .8, .7)], 'hair', n=7, steps=12)

    def build(self):
        if self.style == 'mint':
            self.bob()
        else:
            self.cap()
        for s in (-1, 1):
            if self.style == 'mint':
                self.side_part(s)
            else:
                self.crown(s)
                self.fringe(s)
                if self.style == 'oat':
                    self.plait(s)
                else:
                    self.topknot(s)
            self.eyes(s)
        if self.style == 'rose':
            self.bun()
        elif self.style == 'oat':
            # Cover the gathering point with a flat woven rosette and its copper pin.
            q = Quaternion((1, 0, 0), -.61)
            for i in range(5):
                spin = q @ Quaternion((0, 0, 1), tau*i/5)
                p = Vector((0, 55, 1646)) + spin @ Vector((9, 0, 0))
                self.oval(p, (14, 9.5, 7), 'hair', spin, 10, 6)
            self.oval((0, 58, 1651), (7, 7, 4), 'edge', q, 10, 6)
        self.smile()
