"""Renders the AURELLE still-life photographs with Blender Cycles.
Usage: python stills.py <raw glb dir> <out dir> <scene> [width] [samples]"""
import bpy, sys, math, random
from mathutils import Vector, Matrix, Euler
RAW, OUT, NAME = sys.argv[1:4]; WIDTH = int(sys.argv[4]) if len(sys.argv) > 4 else 500; SPP = int(sys.argv[5]) if len(sys.argv) > 5 else 24
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
sc.render.engine = 'CYCLES'; sc.cycles.samples = SPP; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 10
sc.cycles.caustics_refractive = sc.cycles.caustics_reflective = False
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'
sc.render.threads_mode = 'FIXED'; sc.render.threads = 2
def lin(h): return tuple(((c / 255 + .055) / 1.055) ** 2.4 if c > 10 else c / 3295 for c in bytes.fromhex(h)) + (1,)
IVORY, PEARL, CHAMP, GRAPH, DARK = map(lin, ('F5F2EC', 'EAE7E0', 'C5A77B', '242421', '171816'))

def mat(name, col, rough=.4, metal=0, sss=0, coat=0, bump=0, bscale=3., trans=0, ior=1.45):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = col; b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    b.inputs['Subsurface Weight'].default_value = sss; b.inputs['Subsurface Radius'].default_value = (1.4, 1.0, .65); b.inputs['Subsurface Scale'].default_value = 1.
    b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = .06; b.inputs['Transmission Weight'].default_value = trans; b.inputs['IOR'].default_value = ior
    if bump:
        n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = bscale; n.inputs['Detail'].default_value = 6
        c = nt.nodes.new('ShaderNodeTexCoord'); nt.links.new(c.outputs['Object'], n.inputs['Vector'])
        u = nt.nodes.new('ShaderNodeBump'); u.inputs['Strength'].default_value = bump; u.inputs['Distance'].default_value = .1
        nt.links.new(n.outputs['Fac'], u.inputs['Height']); nt.links.new(u.outputs['Normal'], b.inputs['Normal'])
    return m
porcelain = lambda c='EFE9DC', s=.35: mat('porcelain', lin(c), .2, sss=s, coat=.35, bump=.12, bscale=.9)
gold = lambda: mat('champagne', lin('C9A877'), .24, metal=1, bump=.03, bscale=14)
stone = lambda c: mat('stone', c, .75, bump=.25, bscale=1.2)

cache = {}
def load(n):
    if n not in cache:
        bpy.ops.import_scene.gltf(filepath=f'{RAW}/{n}.glb'); o = [q for q in bpy.context.selected_objects if q.type == 'MESH'][0]
        o.data.transform(o.matrix_world); o.data.materials.clear(); cache[n] = o.data; bpy.data.objects.remove(o)
    return cache[n]
def put(n, m, loc=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1), M=None):
    me = load(n).copy(); me.materials.append(m); o = bpy.data.objects.new(n, me); sc.collection.objects.link(o)
    o.matrix_world = M if M else Matrix.LocRotScale(Vector(loc), Euler([math.radians(a) for a in rot]), Vector(scale)); return o
def box(dim, loc, m, bev=.4, rot=0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=(0, 0, math.radians(rot))); o = bpy.context.object; o.scale = dim; bpy.ops.object.transform_apply(location=False, rotation=False)
    b = o.modifiers.new('b', 'BEVEL'); b.width = bev; b.segments = 5; o.data.materials.append(m); bpy.ops.object.shade_smooth(); return o
def cyl(r, h, loc, m, bev=.4):
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=h, location=loc, vertices=160); o = bpy.context.object
    b = o.modifiers.new('b', 'BEVEL'); b.width = bev; b.segments = 5; o.data.materials.append(m); bpy.ops.object.shade_auto_smooth(); return o
def cyc(m, back=60, z=0):
    pts = [(-0, -150)] + [(back - 30 + 30 * math.sin(a), 30 - 30 * math.cos(a)) for a in [i * math.pi / 32 for i in range(17)]] + [(back, 260)]
    pts[0] = (-150, 0); v = [(x, y, h + z) for y, h in pts for x in (-300, 300)]
    f = [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(len(pts) - 1)]
    me = bpy.data.meshes.new('cyc'); me.from_pydata(v, [], f); me.materials.append(m); o = bpy.data.objects.new('cyc', me); sc.collection.objects.link(o)
    for p in me.polygons: p.use_smooth = True
def light(loc, to, size, power, col=(1, .965, .91), shape='RECTANGLE', sy=None):
    l = bpy.data.lights.new('l', 'AREA'); l.shape = shape; l.size = size; l.size_y = sy or size; l.energy = power; l.color = col
    o = bpy.data.objects.new('l', l); o.location = loc; o.rotation_euler = (Vector(to) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(o)
def world(col, s):
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; n = w.node_tree.nodes['Background']; n.inputs[0].default_value = col; n.inputs[1].default_value = s
def cam(loc, to, lens=85, aspect=1., fstop=None, shift=(0, 0)):
    c = bpy.data.cameras.new('c'); c.lens = lens; c.clip_end = 2000; c.shift_x, c.shift_y = shift; o = bpy.data.objects.new('c', c); o.location = loc
    o.rotation_euler = (Vector(to) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(o); sc.camera = o
    if fstop: c.dof.use_dof = True; c.dof.focus_distance = (Vector(to) - Vector(loc)).length; c.dof.aperture_fstop = fstop
    sc.render.resolution_x = WIDTH; sc.render.resolution_y = round(WIDTH / aspect)

# ---- the dental arch, shared by the study models
SP = [4.35, 11.75, 18.95, 26.3, 33.3]; KIND = ['central', 'lateral', 'canine', 'premolar', 'premolar']; LKIND = ['lower', 'lower', 'lcanine', 'premolar', 'premolar']; LSP = [2.65, 8.0, 13.95, 20.8, 27.8]
def arch(s, a=27., b=39.):
    t, d = 0., 0.; ds = .002
    while d < abs(s): d += math.hypot(a * math.cos(t), b * math.sin(t)) * ds; t += ds
    t = math.copysign(t, s); p = Vector((a * math.sin(t), b * math.cos(t), 0)); n = Vector((math.sin(t) / a, math.cos(t) / b, 0)).normalized(); return p, n
def tooth_row(m, kinds, sps, upper, tweak={}, z=0, inset=0, a=27., b=39.):
    for sd in (-1, 1):
        for i, (k, s) in enumerate(zip(kinds, sps)):
            dx, dy, dz, rz, ry, sx, szz = tweak.get((sd, i), tweak.get(i, (0, 0, 0, 0, 0, 1, 1)))
            p, n = arch(sd * (s + dx), a, b); ang = math.atan2(-n.x, n.y) + math.radians(rz * sd)
            L = Matrix.Translation(Vector((0, -2.1 + dy, dz))) @ Matrix.Rotation(math.radians(ry * sd), 4, 'Y') @ Matrix.Diagonal((sx * sd, 1, szz, 1))
            M = Matrix.Translation(p - n * inset) @ Matrix.Rotation(ang, 4, 'Z') @ L
            if upper: M = Matrix.Scale(-1, 4, (0, 0, 1)) @ M
            put(k, m, M=Matrix.Translation((0, 0, z)) @ M)
def study(tw_u, tw_l, tooth):
    g = mat('gum', lin('C4AC9C'), .55, sss=.2, bump=.35, bscale=1.6)
    tooth_row(tooth, KIND, SP, True, tw_u, z=10.4); put('gum', g, M=Matrix.Translation((0, 0, 10.4)) @ Matrix.Scale(-1, 4, (0, 0, 1)))
    k = .865; tooth_row(tooth, LKIND, LSP, False, tw_l, z=-7.3, a=27 * k, b=39 * k); put('gum', g, M=Matrix.Translation((0, 0, -7.6)) @ Matrix.Diagonal((k, k, 1, 1)))
def study_view(bg=lin('E4DDD1')):
    world((1, .97, .93, 1), .35); cyc(stone(bg), back=60, z=-22)
    for o in list(sc.collection.objects):      # the models face the camera (-y)
        if o.name.split('.')[0] in KIND + LKIND + ['gum']: o.matrix_world = Matrix.Rotation(math.pi, 4, 'Z') @ o.matrix_world
    light((-70, -110, 70), (0, -30, 0), 60, 95000); light((95, -90, 10), (0, -30, 0), 50, 22000, (1, .93, .85)); light((0, 10, 110), (0, 10, 0), 80, 30000)
    cam((0, -190, 5), (0, -30, 1.2), 122, 1.5, 9)

def scene():
    if NAME == 'cosmetic':
        world((1, .97, .92, 1), .22); cyc(stone(lin('E9E3D8')), 55); p = porcelain()
        box((17, 13, 9), (-13, 4, 4.5), stone(lin('DED6C8')), .5, 8); box((13, 12, 4), (3.5, 0, 2), stone(lin('D3C8B6')), .5, -6)
        put('central', p, (-13, 4, 11.4), (0, 0, 190)); put('canine', p, (3.5, 0, 6.4), (0, 0, 170)); put('lateral', p, (17.5, -6, 2.4), (0, 0, 200))
        light((-75, -22, 38), (0, 0, 6), 7, 125000); light((40, -90, 80), (0, 0, 5), 70, 26000, (.95, .97, 1)); cam((12, -130, 30), (1.2, 0, 9.6), 112, 1.25, 7)
    if NAME == 'veneers':
        world((1, .97, .92, 1), .12); cyc(stone(lin('D9CFBF')), 75); v = mat('v', lin('F3EBDD'), .16, sss=.55, coat=.5, bump=.06)
        for i in range(5):
            a = (i - 2) * 17; put('veneer', v, M=Matrix.Translation((0, 0, 1.2)) @ Matrix.Rotation(math.radians(a), 4, 'Y') @ Matrix.Translation(((i - 2) * 2.6, (i - 2) * -1.5, 9)) @ Matrix.Rotation(math.radians(185), 4, 'Z') @ Matrix.Translation((0, -1, 0)))
        cyl(17, 3, (0, 0, -.2), gold(), .3)
        light((25, 62, 46), (0, 0, 12), 26, 70000, (1, .9, .76)); light((-70, -60, 60), (0, 0, 10), 40, 26000); cam((-6, -135, 24), (0, 0, 13.2), 100, .8, 6)
    if NAME == 'implants':
        world((1, .95, .88, 1), .05); cyc(stone(lin('2B2A27')), 80, -26); g = gold()
        put('crown', porcelain(), (0, 0, 13.5), (0, 0, 20)); put('abutment', g, (0, 0, 5.8), (0, 0, 20)); put('implant', g, (0, 0, 0), (0, 0, 20))
        light((-60, -30, 40), (0, 0, 2), 14, 70000, sy=70); light((62, 20, 20), (0, 0, 0), 10, 30000, (1, .9, .78), sy=80); light((0, -90, 90), (0, 0, 10), 40, 7000); cam((0, -150, 22), (0, 0, 2.2), 122, .75)
    if NAME == 'macro':   # the implant lying across the frame, close enough to read the thread
        world((1, .95, .88, 1), .05); cyc(stone(lin('1D1B17')), 120, -3.2); g = gold()
        R = Matrix.Translation((0, 0, 0)) @ Matrix.Rotation(math.radians(38), 4, 'Z') @ Matrix.Rotation(math.radians(90), 4, 'Y')
        put('implant', g, M=R @ Matrix.Translation((0, 0, 9)) @ Matrix.Rotation(math.radians(40), 4, 'Z')); put('crown', porcelain(), (7.5, 12.5, -2.6), (0, 0, 25))
        light((-46, 26, 40), (0, 2, 0), 26, 90000, sy=70); light((44, 34, 30), (2, 4, 0), 10, 60000, (1, .86, .7), sy=60); light((-10, -50, 46), (0, 0, 0), 14, 16000, sy=50); cam((-10, -56, 40), (1.2, 4.4, 1.2), 114, .9, 8)
    if NAME == 'ortho':
        world((1, .97, .93, 1), .5); cyc(stone(lin('E7E1D6')), 100, -3.5)
        w = porcelain('E9E1D2', .25); tooth_row(w, KIND, SP, False)
        objs = [o for o in sc.collection.objects if o.name.split('.')[0] in KIND]; bpy.ops.object.select_all(action='DESELECT')
        dup = []
        for o in objs: q = o.copy(); q.data = o.data.copy(); sc.collection.objects.link(q); dup.append(q)
        for q in dup: q.select_set(True)
        bpy.context.view_layer.objects.active = dup[0]; bpy.ops.object.join(); q = bpy.context.object; bpy.ops.object.transform_apply()
        # A thin formed tray: one smooth skin over the row, cut open along the gum line.
        for typ, kw in (('REMESH', dict(mode='VOXEL', voxel_size=.24)), ('SMOOTH', dict(iterations=14, factor=.6)), ('DISPLACE', dict(strength=.62, mid_level=0)), ('SMOOTH', dict(iterations=10, factor=.5))):
            md = q.modifiers.new(typ, typ); [setattr(md, k, v) for k, v in kw.items()]; bpy.ops.object.modifier_apply(modifier=md.name)
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.bisect(plane_co=(0, 0, 2.6), plane_no=(0, 0, 1), clear_inner=True); bpy.ops.object.mode_set(mode='OBJECT')
        h = q.modifiers.new('h', 'SOLIDIFY'); h.thickness = .35; h.offset = 1; bpy.ops.object.shade_smooth()
        al = bpy.data.materials.new('aligner'); al.use_nodes = True; nt = al.node_tree; nt.nodes.clear()
        out, mx, tr, gl, lw = [nt.nodes.new('ShaderNode' + n) for n in ('OutputMaterial', 'MixShader', 'BsdfTransparent', 'BsdfGlossy', 'LayerWeight')]
        tr.inputs[0].default_value = (.93, .95, .95, 1); gl.inputs['Roughness'].default_value = .06; lw.inputs[0].default_value = .22
        nt.links.new(lw.outputs['Fresnel'], mx.inputs[0]); nt.links.new(tr.outputs[0], mx.inputs[1]); nt.links.new(gl.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], out.inputs[0])
        q.data.materials.clear(); q.data.materials.append(al); q.location = (0, 0, 6.2); q.rotation_euler = (math.radians(4), math.radians(-5), 0)
        light((-80, 40, 90), (0, 20, 0), 34, 90000); light((90, 90, 60), (0, 20, 0), 24, 45000); light((0, -90, 40), (0, 20, 5), 12, 14000, sy=60); cam((52, -96, 82), (1.5, 18, 6.5), 80, 1.6)
    if NAME == 'smile':
        world((1, .95, .88, 1), .06); cyc(stone(lin('26251F')), 140, -3); p = porcelain('EFE8DA', .4)
        tooth_row(p, KIND, SP, False)
        for sd in (-1, 1):
            P, n = arch(sd * 42.3); put('molar', p, M=Matrix.Translation(P - n * 1.5 + Vector((0, 0, 1.8))) @ Matrix.Rotation(math.atan2(-n.x, n.y), 4, 'Z') @ Matrix.Scale(.93, 4))
        light((-85, 60, 40), (0, 20, 0), 16, 85000, sy=60); light((70, -20, 70), (0, 20, 0), 40, 12000, (1, .88, .74)); cam((0, 8, 150), (0, 17.5, 0), 74, 1.)
    FIX = {i: (0, 0, 0, 0, 0, 1, 1) for i in range(5)}
    if NAME == 'g-align-after': study(FIX, FIX, porcelain('ECE4D4')); study_view()
    if NAME == 'g-align-before':
        U = {(1, 0): (-.5, -.9, .5, -13, 4, .97, .97), (-1, 0): (.1, .7, -.2, 9, -3, .97, .99), (1, 1): (-.6, 1.5, 1.2, 20, 8, 1, .97), (-1, 1): (-.5, -1.5, .2, -18, -5, 1, 1), (1, 2): (-.1, 1.3, 1.5, 12, 5, 1, 1), (-1, 2): (.2, .9, .3, -14, 5, 1, 1), 3: (0, -.2, .2, 6, 0, 1, 1), 4: FIX[4]}
        Lw = {(1, 0): (0, .9, .9, -16, 5, 1, 1), (-1, 0): (.2, -.7, .1, 14, -6, 1, 1), (1, 1): (-.4, -1.1, -.4, 16, 8, 1, 1), (-1, 1): (0, .9, 1.0, -15, -4, 1, 1), 2: (0, .6, .5, 13, 5, 1, 1), 3: FIX[3], 4: FIX[4]}
        study(U, Lw, porcelain('ECE4D4')); study_view()
    if NAME == 'g-shape-before':
        U = {(1, 0): (-.1, .2, .1, 0, 0, .86, .8), (-1, 0): (.0, .2, .1, 0, 3, .87, .76), 1: (-.2, 0, .2, -3, 0, .76, .8), 2: (0, 0, .2, 0, 0, .93, .84), 3: FIX[3], 4: FIX[4]}
        study(U, FIX, porcelain('ECE4D4')); study_view()
    if NAME == 'g-shade-before': study(FIX, FIX, porcelain('D3B98A')); study_view()
    if NAME == 'g-shade-after': study(FIX, FIX, porcelain('F3EEE4')); study_view()
    if NAME.startswith('team-'):
        world((1, .96, .9, 1), .1); k = NAME[5:]; bg = {'central': 'CFC5B5', 'implant': '34322E', 'canine': 'B9AD9B'}[k]; cyc(stone(lin(bg)), 60, 0)
        if k == 'implant': g = gold(); put('crown', porcelain(), (0, 0, 15.6), (0, 0, 25)); put('abutment', g, (0, 0, 15.4), (0, 0, 25)); put('implant', g, (0, 0, 15.4))
        else: put(k, porcelain(), (0, 0, 2.5), (0, 0, 200 if k == 'central' else 165), (1.35,) * 3)
        light((-60, -25, 45), (0, 0, 9), 14, 42000, sy=40); light((50, -70, 40), (0, 0, 9), 60, 6000); cam((0, -130, 20), (0, 0, 11.5), 105, .8, 8)
scene()
sc.render.image_settings.file_format = 'PNG'; sc.render.filepath = f'{OUT}/{NAME}.png'; bpy.ops.render.render(write_still=True)
