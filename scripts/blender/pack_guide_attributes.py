"""Compact the studio rig's linear colors and blend weights using core glTF types."""
import json
from pathlib import Path
import struct

import numpy as np


def compact_attributes(path: Path) -> int:
    # Blender writes separate, tightly packed buffer views and a single mesh primitive.
    raw = path.read_bytes()
    magic, version, total, json_length, kind = struct.unpack_from('<4sIII4s', raw)
    if (magic, version, total, kind) != (b'glTF', 2, len(raw), b'JSON'):
        raise ValueError('Expected a binary glTF 2.0 export')
    doc = json.loads(raw[20:20 + json_length])
    binary = raw[28 + json_length:]
    attrs = doc['meshes'][0]['primitives'][0]['attributes']
    changes = {}
    for key, width in [('WEIGHTS_0', 4), ('COLOR_0', 3)]:
        accessor = doc['accessors'][attrs[key]]
        index = accessor['bufferView']
        view = doc['bufferViews'][index]
        count = accessor['count']
        if (accessor['type'] != f'VEC{width}' or accessor['componentType'] != 5126
                or accessor.get('byteOffset', 0) or view['byteLength'] != count * width * 4
                or 'byteStride' in view):
            raise ValueError(f'Expected packed float {key}')
        values = np.frombuffer(binary, '<f4', count=count * width,
                               offset=view.get('byteOffset', 0)).reshape(count, width)
        if not np.isfinite(values).all() or values.min() < 0 or values.max() > 1.00001:
            raise ValueError(f'Invalid {key}')
        packed = np.rint(values * 65535).astype(np.int32)
        if key == 'WEIGHTS_0':
            # Integer weights on each row must add to exactly 65535.
            packed[np.arange(count), packed.argmax(axis=1)] += 65535 - packed.sum(axis=1)
        else:
            packed = np.column_stack((packed, np.full(count, 65535)))
        if packed.min() < 0 or packed.max() > 65535:
            raise ValueError(f'Out of range {key}')
        accessor.update(componentType=5123, type='VEC4', normalized=True)
        changes[index] = packed.astype('<u2').tobytes()
    data = bytearray()
    for index, view in enumerate(doc['bufferViews']):
        start = view.get('byteOffset', 0)
        payload = changes.get(index, binary[start:start + view['byteLength']])
        view.update(byteOffset=len(data), byteLength=len(payload))
        data.extend(payload)
        data.extend(b'\0' * (-len(data) % 4))
    doc['buffers'][0]['byteLength'] = len(data)
    meta = json.dumps(doc, separators=(',', ':')).encode()
    meta += b' ' * (-len(meta) % 4)
    size = 28 + len(meta) + len(data)
    path.write_bytes(struct.pack('<4sIII4s', magic, version, size, len(meta), kind) + meta
                     + struct.pack('<I4s', len(data), b'BIN\0') + data)
    return size
