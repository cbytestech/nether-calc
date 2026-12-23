# Desktop/Projects/nether-calc/make-icon.py
# Draws the 16x16 pixel-art portal icon and scales it up (nearest neighbor) to icon.png.
import zlib, struct, random

S, SCALE = 16, 16  # 16px art -> 256px png
random.seed(5)
OB = [(27, 15, 46), (45, 27, 77), (20, 10, 35), (58, 36, 96)]   # obsidian
PU = [(155, 48, 255), (199, 125, 255), (120, 30, 210), (225, 170, 255)]  # portal
px = [[(0, 0, 0, 0)] * S for _ in range(S)]
for y in range(S):
    for x in range(S):
        if x in (0, 1, S - 2, S - 1) or y in (0, 1, S - 2, S - 1):
            px[y][x] = random.choice(OB) + (255,)
        else:
            i = (x * 2 + y * 3 + (x * y) // 4) % 7
            px[y][x] = PU[0 if i < 3 else 2 if i < 5 else 1 if i < 6 else 3] + (255,)
for x, y in [(0, 0), (S - 1, 0), (0, S - 1), (S - 1, S - 1)]:  # chip the corners
    px[y][x] = (0, 0, 0, 0)

W = S * SCALE
raw = b"".join(b"\x00" + b"".join(bytes(px[y // SCALE][x // SCALE]) for x in range(W)) for y in range(W))
def chunk(t, d):
    c = struct.pack(">I", len(d)) + t + d
    return c + struct.pack(">I", zlib.crc32(t + d) & 0xffffffff)
png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", W, W, 8, 6, 0, 0, 0)) + chunk(b"IDAT", zlib.compress(raw, 9)) + chunk(b"IEND", b"")
open("icon.png", "wb").write(png)
