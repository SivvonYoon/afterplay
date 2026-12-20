"""Offline maintainer tool. Supply Galmuri11 Regular and Bold TTFs, in that order."""
import base64
import hashlib
import json
import struct
import sys
import zlib
from pathlib import Path
from PIL import ImageFont

def pack(filename):
    font = ImageFont.truetype(filename, 12)
    data = bytearray()
    for code in (*range(0xAC00, 0xD7A4), *range(0x3131, 0x3164)):
        c = chr(code)
        x, y, right, bottom = font.getbbox(c)
        mask = font.getmask(c, mode="L")
        assert x == 0 and 1 <= y <= 11 and right == bottom == font.getlength(c) == 12
        assert mask.size == (12, 12-y) and set(mask) == {0, 255}
        rows = [0]*(y-1) + [sum(1 << (11-j) for j in range(12) if mask[i*12+j])
                            for i in range(mask.size[1])]
        data.extend(struct.pack(">11H", *rows))
    return dict(source=hashlib.sha256(Path(filename).read_bytes()).hexdigest(),
                rows=base64.b64encode(zlib.compress(data, 9)).decode("ascii"))

if __name__ == "__main__":
    regular, bold = sys.argv[1:]
    path = Path(__file__).resolve().parents[1]/"art"/"hangul.json"
    path.write_bytes((json.dumps([pack(regular), pack(bold)], indent=2)+"\n").encode("ascii"))
