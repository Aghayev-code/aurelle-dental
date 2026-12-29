"""Simplifies the sculpted meshes and writes compact GLBs (KHR_mesh_quantization, no decoder needed).
usage: pack.py <raw dir> <src/scene/models>"""
import sys, json, struct
import numpy as np, trimesh, fast_simplification
from scipy.spatial import cKDTree
RAW, OUT = sys.argv[1:3]
for name, faces in (('molar', 34000), ('crown', 20000), ('abutment', 9000), ('implant', 26000)):
    m = trimesh.load(f'{RAW}/{name}.glb', force='mesh', process=False); v = np.asarray(m.vertices, 'f8'); f = np.asarray(m.faces)
    n = np.asarray(m.vertex_normals, 'f8'); c = np.asarray(m.visual.vertex_colors)[:, :3].astype('f8')
    if len(f) > faces: v2, f2 = fast_simplification.simplify(v.astype('f4'), f.astype('i4'), 1 - faces / len(f), agg=3)
    else: v2, f2 = v, f
    d, i = cKDTree(v).query(v2, k=4); w = 1 / (d + 1e-6); w /= w.sum(1, keepdims=True)   # normals and baked data come from the full sculpture
    n2 = (n[i] * w[..., None]).sum(1); n2 /= np.linalg.norm(n2, axis=1, keepdims=True); c2 = (c[i] * w[..., None]).sum(1)
    order = {}; idx = np.empty(f2.size, 'u4')
    for k, a in enumerate(f2.ravel()): idx[k] = order.setdefault(int(a), len(order))
    o = np.fromiter(order.keys(), 'i8'); v2, n2, c2 = v2[o], n2[o], c2[o]
    s = np.abs(v2).max(); p = np.round(v2 / s * 32767).astype('<i2')
    P = np.zeros((len(p), 4), '<i2'); P[:, :3] = p; N = np.zeros((len(p), 4), 'i1'); N[:, :3] = np.round(n2 * 127)
    C = np.full((len(p), 4), 255, 'u1'); C[:, :3] = np.clip(np.round(c2), 0, 255)
    I = idx.astype('<u2' if len(p) < 65536 else '<u4'); blobs = [P.tobytes(), N.tobytes(), C.tobytes(), I.tobytes()]
    views, buf = [], b''
    for q, b in enumerate(blobs):
        views.append({'buffer': 0, 'byteOffset': len(buf), 'byteLength': len(b), 'target': 34963 if q == 3 else 34962, **({'byteStride': [8, 4, 4][q]} if q < 3 else {})}); buf += b + b'\0' * (-len(b) % 4)
    g = {'asset': {'version': '2.0', 'generator': 'aurelle pack.py'}, 'extensionsUsed': ['KHR_mesh_quantization'], 'extensionsRequired': ['KHR_mesh_quantization'], 'scene': 0, 'scenes': [{'nodes': [0]}],
         'nodes': [{'mesh': 0, 'name': name, 'scale': [float(s)] * 3}], 'meshes': [{'primitives': [{'attributes': {'POSITION': 0, 'NORMAL': 1, 'COLOR_0': 2}, 'indices': 3}]}],
         'accessors': [{'bufferView': 0, 'componentType': 5122, 'normalized': True, 'count': len(p), 'type': 'VEC3', 'min': (p.min(0) / 32767).tolist(), 'max': (p.max(0) / 32767).tolist()},
                       {'bufferView': 1, 'componentType': 5120, 'normalized': True, 'count': len(p), 'type': 'VEC3'}, {'bufferView': 2, 'componentType': 5121, 'normalized': True, 'count': len(p), 'type': 'VEC4'},
                       {'bufferView': 3, 'componentType': 5123 if I.dtype.itemsize == 2 else 5125, 'count': I.size, 'type': 'SCALAR'}], 'bufferViews': views, 'buffers': [{'byteLength': len(buf)}]}
    j = json.dumps(g, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
    data = struct.pack('<4sII', b'glTF', 2, 12 + 8 + len(j) + 8 + len(buf)) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(buf), 0x004E4942) + buf
    open(f'{OUT}/{name}.glb', 'wb').write(data); print(name, len(f2), 'tris', len(data) // 1024, 'KB', 'y', v2[:, 1].min().round(1), v2[:, 1].max().round(1))
