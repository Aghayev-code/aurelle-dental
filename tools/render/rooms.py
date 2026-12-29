"""Architectural visualisations of the fictional AURELLE reception and consultation room (metres).
Usage: python rooms.py <raw glb dir> <out dir> <reception|consult> [width] [samples]"""
import bpy, sys, math
from mathutils import Vector
RAW, OUT, NAME = sys.argv[1:4]; W = int(sys.argv[4]) if len(sys.argv) > 4 else 480; SPP = int(sys.argv[5]) if len(sys.argv) > 5 else 24
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
sc.render.engine = 'CYCLES'; sc.cycles.samples = SPP; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 9; sc.cycles.diffuse_bounces = 6
sc.cycles.caustics_refractive = sc.cycles.caustics_reflective = False; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'
sc.render.threads_mode = 'FIXED'; sc.render.threads = 2
def lin(h): return tuple(((c / 255 + .055) / 1.055) ** 2.4 if c > 10 else c / 3295 for c in bytes.fromhex(h)) + (1,)
def mat(n, c, rough=.6, metal=0, bump=0, scale=4, stretch=(1, 1, 1), vary=None, sheen=0):
    m = bpy.data.materials.new(n); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = lin(c); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal; b.inputs['Sheen Weight'].default_value = sheen
    if bump or vary:
        tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = stretch; nt.links.new(tc.outputs['Object'], mp.inputs['Vector'])
        t = nt.nodes.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = scale; t.inputs['Detail'].default_value = 8; t.inputs['Roughness'].default_value = .62; nt.links.new(mp.outputs['Vector'], t.inputs['Vector'])
        if bump: u = nt.nodes.new('ShaderNodeBump'); u.inputs['Strength'].default_value = bump; u.inputs['Distance'].default_value = .012; nt.links.new(t.outputs['Fac'], u.inputs['Height']); nt.links.new(u.outputs['Normal'], b.inputs['Normal'])
        if vary: r = nt.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .32; r.color_ramp.elements[1].position = .68; r.color_ramp.elements[0].color = lin(vary); r.color_ramp.elements[1].color = lin(c); nt.links.new(t.outputs['Fac'], r.inputs['Fac']); nt.links.new(r.outputs['Color'], b.inputs['Base Color'])
    return m
plaster = mat('plaster', 'EFE9DF', .85, bump=.35, scale=2.6, vary='E6DED1'); trav = mat('trav', 'DDD2C0', .38, bump=.12, scale=3, stretch=(1, 7, 1), vary='CABBA4')
oak = mat('oak', 'A98A66', .5, bump=.2, scale=5, stretch=(9, 9, .6), vary='8F7252'); brass = mat('brass', 'C8A673', .26, 1); boucle = mat('boucle', 'EDE6DA', .95, bump=1., scale=70, sheen=.6); dark = mat('dark', '2A2926', .6); pearl = mat('pearl', 'F1ECE3', .32, bump=.05, scale=2)
def fin(o, m, bev=0, smooth=True):
    o.data.materials.append(m)
    if bev: b = o.modifiers.new('b', 'BEVEL'); b.width = bev; b.segments = 6; b.limit_method = 'ANGLE'
    bpy.context.view_layer.objects.active = o; o.select_set(True)
    if smooth: bpy.ops.object.shade_auto_smooth()
    return o
def box(x0, x1, y0, y1, z0, z1, m, bev=0):
    bpy.ops.object.select_all(action='DESELECT'); bpy.ops.mesh.primitive_cube_add(size=1, location=((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)); o = bpy.context.object; o.scale = (x1 - x0, y1 - y0, z1 - z0); bpy.ops.object.transform_apply(location=False); return fin(o, m, bev)
def extrude(pts, h, m, loc=(0, 0, 0), axis='z', bev=0):
    c = bpy.data.curves.new('c', 'CURVE'); c.dimensions = '2D'; c.fill_mode = 'BOTH'; c.extrude = h / 2; c.bevel_depth = bev; c.bevel_resolution = 4
    for ring in pts:
        s = c.splines.new('POLY'); s.points.add(len(ring) - 1); s.use_cyclic_u = True
        for p, q in zip(s.points, ring): p.co = (*q, 0, 1)
    o = bpy.data.objects.new('e', c); sc.collection.objects.link(o); o.location = loc; c.materials.append(m)
    if axis == 'y': o.rotation_euler = (math.pi / 2, 0, 0)
    return o
def archp(cx, w, h, n=40): return [(cx - w / 2, -.02)] + [(cx - w / 2 * math.cos(math.pi * i / n), h - w / 2 + w / 2 * math.sin(math.pi * i / n)) for i in range(n + 1)] + [(cx + w / 2, -.02)]
def cyl(r, z0, z1, x, y, m, bev=0, v=128):
    bpy.ops.object.select_all(action='DESELECT'); bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=z1 - z0, location=(x, y, (z0 + z1) / 2), vertices=v); return fin(bpy.context.object, m, bev)
def light(loc, to, sx, sy, p, col=(1, .95, .88)):
    l = bpy.data.lights.new('l', 'AREA'); l.shape = 'RECTANGLE'; l.size, l.size_y, l.energy, l.color = sx, sy, p, col; o = bpy.data.objects.new('l', l); o.location = loc; o.rotation_euler = (Vector(to) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); o.visible_camera = False; sc.collection.objects.link(o)
def sun(rot, s, ang=1.2):
    l = bpy.data.lights.new('s', 'SUN'); l.energy = s; l.angle = math.radians(ang); l.color = (1, .9, .76); o = bpy.data.objects.new('s', l); o.rotation_euler = [math.radians(a) for a in rot]; sc.collection.objects.link(o)
def cam(loc, to, lens, asp, sh=0):
    c = bpy.data.cameras.new('c'); c.lens = lens; c.shift_y = sh; o = bpy.data.objects.new('c', c); o.location = loc; o.rotation_euler = (Vector(to) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(o); sc.camera = o; sc.render.resolution_x = W; sc.render.resolution_y = round(W / asp)
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.93, .95, 1, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 1.1
def tooth(x, y, z, s, rot, m):
    bpy.ops.import_scene.gltf(filepath=f'{RAW}/molar.glb'); o = [q for q in bpy.context.selected_objects if q.type == 'MESH'][0]; o.data.transform(o.matrix_world); o.data.materials.clear(); o.data.materials.append(m); o.matrix_world.identity(); o.rotation_mode = 'XYZ'; o.location = (x, y, z + 13.2 * s); o.scale = (s,) * 3; o.rotation_euler = (0, 0, math.radians(rot))
porc = mat('porc', 'F3EDE2', .2); porc.node_tree.nodes['Principled BSDF'].inputs['Coat Weight'].default_value = .4

if NAME == 'reception':
    box(-6, 6, -6, 7, -.1, 0, trav); box(-6, 6, -6, 7, 3.6, 3.75, plaster)
    for i in range(-5, 7): box(i - .003, i + .003, -6, 7, -.001, .0012, dark)
    # back wall with two arched openings, corridor behind
    extrude([[(-6, 0), (6, 0), (6, 3.6), (-6, 3.6)], archp(2.75, 1.35, 2.75)], .42, plaster, (0, 4.2, 0), 'y')
    box(-6, 6, 7, 7.2, 0, 3.6, plaster); box(1.2, 1.35, 4.4, 7, 0, 3.6, plaster); box(4.2, 4.35, 4.4, 7, 0, 3.6, plaster)
    # a shallow niche holding the porcelain sculpture
    extrude([archp(-3.25, 1.45, 2.5)], .02, mat('niche', 'B9A78D', .9, bump=.3), (0, 3.985, .2), 'y')
    cyl(.36, 0, .84, -3.25, 3.4, trav, .02); tooth(-3.25, 3.4, .84, .056, 24, porc)
    # fluted reception desk, a long capsule in plan
    L, R = 1.75, .52; cx, cy = -.15, 1.65
    def caps(r, n=26): return [(L * 1 + r * math.cos(a), r * math.sin(a)) for a in [-math.pi / 2 + math.pi * i / n for i in range(n + 1)]] + [(-L + r * math.cos(a), r * math.sin(a)) for a in [math.pi / 2 + math.pi * i / n for i in range(n + 1)]]
    extrude([caps(R - .07)], .1, brass, (cx, cy, .05)); extrude([caps(R)], .86, pearl, (cx, cy, .53)); extrude([caps(R + .07)], .05, trav, (cx, cy, .99), bev=.008)
    ring = caps(R, 26); per = []
    for i in range(len(ring)):
        a, b = Vector(ring[i]), Vector(ring[(i + 1) % len(ring)]); k = max(1, round((b - a).length / .066)); per += [a.lerp(b, j / k) for j in range(k)]
    c = bpy.data.curves.new('fl', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = .031; c.bevel_resolution = 5; c.materials.append(pearl)
    for p in per: s = c.splines.new('POLY'); s.points.add(1); s.points[0].co = (p.x + cx, p.y + cy, .1, 1); s.points[1].co = (p.x + cx, p.y + cy, .96, 1)
    sc.collection.objects.link(bpy.data.objects.new('fl', c))
    # pendant line above the desk, bench, vase
    box(cx - 1.5, cx + 1.5, cy - .025, cy + .025, 2.42, 2.46, brass, .004)
    e = mat('glow', 'FFF1DC'); b = e.node_tree.nodes['Principled BSDF']; b.inputs['Emission Color'].default_value = (1, .85, .66, 1); b.inputs['Emission Strength'].default_value = 9; box(cx - 1.48, cx + 1.48, cy - .016, cy + .016, 2.408, 2.42, e)
    for q in (-1.3, 1.3): cyl(.004, 2.46, 3.6, cx + q, cy, brass)
    box(3.9, 5.1, -1.6, 1.6, .16, .42, boucle, .11); box(4.75, 5.15, -1.6, 1.6, .3, .86, boucle, .13); box(4.0, 5.0, -1.5, 1.5, .0, .15, oak)
    box(5.35, 5.5, -6, 4.2, 0, 3.6, plaster)
    # tall window wall on the left throws the light
    for y in (-3.4, -1.55, .3, 2.15): box(-5.0, -4.75, y - .16, y + .16, 0, 3.6, plaster)
    box(-5.0, -4.75, -6, 4.2, 2.95, 3.6, plaster); box(-5.0, -4.75, -6, 4.2, 0, .12, plaster)
    sun((0, -67, 16), 9); light((-5.6, -.5, 1.8), (0, 0, 1), 7, 3, 210, (.93, .96, 1)); light((2.75, 5.8, 3.4), (2.75, 5.8, 0), 1.6, 1.6, 75, (1, .84, .66)); light((0, -5, 3.2), (0, 2, .5), 6, 2, 60)
    cam((.55, -5.7, 1.42), (-.3, 2, 1.42), 31, 1.75, .0)
if NAME == 'consult':
    box(-4, 4, -5, 4, -.1, 0, trav); cyl(1.75, 0, .018, -.3, .9, mat('rug', 'CDBFA9', .95, bump=.9, scale=60, sheen=.5), .008); box(-4, 4, -5, 4, 3.2, 3.3, plaster); box(-4, 4, 3, 3.2, 0, 3.2, plaster); box(2.6, 2.8, -5, 3, 0, 3.2, plaster)
    extrude([archp(-.35, 1.9, 2.5)], .02, mat('n2', 'BCAA90', .9, bump=.35), (0, 2.985, 0), 'y')
    cyl(.62, .70, .74, -.3, 1.15, trav, .012); cyl(.11, .02, .7, -.3, 1.15, brass, .01); cyl(.34, 0, .025, -.3, 1.15, brass, .008); tooth(-.3, 1.2, .74, .0165, 35, porc)
    def chair(x, y, r):
        n = len(sc.collection.objects); cyl(.36, .2, .44, 0, 0, boucle, .09)
        pts = [(.40 * math.cos(a), .40 * math.sin(a)) for a in [math.radians(12 + 156 * i / 30) for i in range(31)]]; c = bpy.data.curves.new('b', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = .15; c.bevel_resolution = 8; c.use_fill_caps = True; c.materials.append(boucle)
        for z in (.62,): s = c.splines.new('NURBS'); s.points.add(30); s.use_endpoint_u = True; [setattr(p, 'co', (*q, z, 1)) for p, q in zip(s.points, pts)]
        sc.collection.objects.link(bpy.data.objects.new('b', c)); cyl(.3, .0, .2, 0, 0, oak, .01)
        for q in (pts[0], pts[-1]): bpy.ops.mesh.primitive_uv_sphere_add(radius=.15, location=(*q, .62), segments=48, ring_count=24); fin(bpy.context.object, boucle)
        e = bpy.data.objects.new('e', None); sc.collection.objects.link(e)
        for o in list(sc.collection.objects)[n:]:
            if o is not e: o.parent = e
        e.location = (x, y, 0); e.rotation_euler = (0, 0, math.radians(r))
    chair(-1.35, .75, 62); chair(.78, 1.0, -58)
    g = mat('glow', 'FFF1DC'); b = g.node_tree.nodes['Principled BSDF']; b.inputs['Emission Color'].default_value = (1, .86, .68, 1); b.inputs['Emission Strength'].default_value = 5
    bpy.ops.mesh.primitive_uv_sphere_add(radius=.15, location=(-.3, 1.15, 1.92), segments=64, ring_count=32); fin(bpy.context.object, g); cyl(.005, 2.07, 3.2, -.3, 1.15, brass)
    box(-3.1, -2.9, -5, -1.6, 0, 3.2, plaster); box(-3.1, -2.9, 1.7, 3, 0, 3.2, plaster); box(-3.1, -2.9, -5, 3, 2.7, 3.2, plaster)
    sun((0, -62, 14), 8); light((-3.7, 0, 1.5), (0, 1, 1), 3.4, 2.6, 120, (.94, .97, 1)); light((0, -4.5, 2.6), (0, 1, .6), 4, 2, 45)
    cam((.15, -3.9, 1.25), (-.2, 1.2, 1.12), 34, .8)
sc.render.image_settings.file_format = 'PNG'; sc.render.filepath = f'{OUT}/{NAME}.png'; bpy.ops.render.render(write_still=True)
