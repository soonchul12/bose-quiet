# 헤드폰 그림에서 입자가 모일 자리를 뽑아 points.js 로 쓴다. (file:// 에서는 브라우저가 그림 픽셀을 읽지 못하므로 미리 만들어 둔다)
# 사용: python3 tools/points.py src-img/hero2.png 30000
import sys, base64, struct, random
from PIL import Image, ImageFilter
src, n = sys.argv[1], int(sys.argv[2])
im = Image.open(src).convert('RGB'); W, H = im.size
small = im.resize((W // 2, H // 2), Image.LANCZOS)
lum = small.convert('L'); edge = lum.filter(ImageFilter.FIND_EDGES)
lp, ep, cp = lum.load(), edge.load(), small.load()
w, h = small.size
bg = sorted(lp[x, y] for x in range(0, w, 7) for y in (2, h - 3))[len(range(0, w, 7))]  # 배경 밝기
cand, wts = [], []
for y in range(2, h - 2):
    for x in range(2, w - 2):
        l = lp[x, y] - bg
        v = max(0, l - 3) * 1.0 + ep[x, y] * 2.2
        if v > 6: cand.append((x, y)); wts.append(v ** 0.75)
random.seed(4)
pick = random.choices(cand, weights=wts, k=n)
out = bytearray()
for (x, y) in pick:
    u = (x + random.random()) / w; v = (y + random.random()) / h
    r, g, b = cp[x, y]; m = max(r, g, b, 1); k = max(0.45, min(1.0, (m / 255) ** 0.5 * 1.25)) * 255 / m  # 어두운 헤드폰이라 밝기를 끌어올린다
    out += struct.pack('<HHBBB', int(u * 65535), int(v * 65535), min(255, int(r * k)), min(255, int(g * k)), min(255, int(b * k)))
open('points.js', 'w').write('window.POINTS={n:%d,data:"%s"};\n' % (n, base64.b64encode(bytes(out)).decode()))
print('candidates', len(cand), 'bg', bg, 'bytes', len(out))
