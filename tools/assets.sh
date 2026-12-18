#!/bin/bash
# src-img 의 원본을 화면용 JPEG 로 옮긴다.
cd "$(dirname "$0")/.."
for k in col-black col-white col-sand col-violet col-olive col-cherry; do [ -f src-img/$k.png ] && sips -Z 1000 -s format jpeg -s formatOptions 86 src-img/$k.png --out assets/$k.jpg >/dev/null; done
for k in m1 m2 m3 m4 m5 m6 m7 m8 m9 m10; do [ -f src-img/$k.png ] && sips -Z 1200 -s format jpeg -s formatOptions 80 src-img/$k.png --out assets/$k.jpg >/dev/null; done
for k in k1 k2 k3; do [ -f src-img/$k.png ] && sips -Z 1500 -s format jpeg -s formatOptions 82 src-img/$k.png --out assets/$k.jpg >/dev/null; done
ls src-img | grep -cE "^(col|m[0-9]|k[0-9]).*png"
