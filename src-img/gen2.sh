#!/bin/bash
# 코덱스 이미지 생성으로 그림을 차례로 만든다. 이미 있는 파일은 건너뛴다.
cd "$(dirname "$0")"
g() { # 파일명, 프롬프트
  [ -f "$1" ] && return
  codex exec --skip-git-repo-check --sandbox workspace-write -C "$PWD" "Use your built-in image generation tool (not code) to generate ONE image and save it in the current directory as $1. Do not crop or resize afterwards. $2 Report the pixel dimensions." > "log-$1.txt" 2>&1
  echo "$1 $( [ -f "$1" ] && echo ok || echo FAIL )"
}
HP="Look at ref-black.jpg in the current directory and use it as the design reference for the headphones: premium matte black over-ear wireless noise-cancelling headphones with large oval ear cups, a flat smooth outer cap on each cup, a slim polished dark-chrome metal yoke arm that sweeps down from the padded headband and is hinged at the side of the cup, soft thick protein-leather ear cushions. Absolutely no logo, no lettering, no text, no brand marks anywhere."
STUDIO="Photorealistic high-end product photography, pure near-black seamless background (#0d0d0f) with no visible floor or horizon, soft cool rim lights picking out the edges, subtle warm kicker light, crisp detail, 16:9 landscape, generous empty dark space around the product."
g hero2.png "$HP $STUDIO Look also at hero.png and keep exactly the same headphones and lighting. The complete headphones float exactly in the centre of the frame in a three-quarter view, LARGE: the headphones occupy about 78 percent of the image height, perfectly sharp, nothing cropped."
WHITE="Look at hero.png in the current directory and use it as the design reference: the same over-ear headphones, same three-quarter pose. Square 1:1 image, pure white seamless background (#ffffff), very soft small contact shadow, bright even studio light, the headphones centred and filling about 78 percent of the frame, photorealistic product catalogue photo. Absolutely no logo, no lettering, no text."
g col-black.png "$WHITE Colour: all matte black with dark polished chrome metal yokes."
g col-white.png "$WHITE Colour: soft off-white (white smoke) body and cushions with bright polished silver metal yokes."
g col-sand.png "$WHITE Colour: warm sandy beige (driftwood sand) body and cushions with polished rose-gold copper metal yokes."
g col-violet.png "$WHITE Colour: deep saturated blue-violet (midnight violet) body and cushions with polished violet-blue metal yokes."
g col-olive.png "$WHITE Colour: muted olive green body and cushions with polished warm gold metal yokes."
g col-cherry.png "$WHITE Colour: deep cherry chocolate brown-maroon body and cushions with polished dark rose metal yokes."
M="Cinematic photograph, 3:2 landscape, natural film grain, teal and amber colour grade, shallow depth of field. A person seen only from behind or from the side with the face hidden, wearing matte black over-ear headphones with oval ear cups and a slim metal yoke (no logo). Calm, private mood inside a busy place. No readable text, no logos."
g m1.png "$M Scene: sitting by the window of a crowded subway car at rush hour, other commuters blurred, city lights streaking outside."
g m2.png "$M Scene: window seat of an airliner at dusk, wing and orange horizon outside the oval window, cabin dim."
g m3.png "$M Scene: at a wooden table by the window of a noisy cafe, laptop open, baristas and customers blurred behind."
g m4.png "$M Scene: waiting at a big-city crosswalk on a rainy night holding a clear umbrella, neon reflections on wet asphalt, traffic blurred."
g m5.png "$M Scene: on a sofa at home at night watching a film, the glow of a large screen lighting the room, back of the head toward the camera."
g m6.png "$M Scene: on an elevated train platform at dawn as a train rushes past in motion blur."
g m7.png "$M Scene: at a desk in an open-plan office in the afternoon, colleagues blurred in the background, focused on a monitor."
g m8.png "$M Scene: walking along a riverside path at sunrise, city skyline across the water, long shadow."
g m9.png "$M Scene: on a rooftop at sunset looking over a dense city, warm backlight on the headphones."
g m10.png "$M Scene: in a quiet library aisle at night under a single lamp, bookshelves receding into darkness."
K="Photograph, 3:2 landscape, natural film grain, muted colours, no people's faces, no readable text, no logos, no brand marks."
g k1.png "$K A 1960s university acoustics research bench: an oscilloscope with a green trace, a wooden loudspeaker cabinet with the grille removed, hand-drawn frequency response charts, a slide rule, warm tungsten desk lamp."
g k2.png "$K Inside the cockpit of a small propeller aircraft in flight around 1989, an aviation headset with a boom microphone resting on the glareshield, clouds and low sun through the windscreen."
g k3.png "$K Inside a modern anechoic chamber with walls covered in long grey foam wedges, a single pair of black over-ear headphones on a measurement stand in the centre under a soft spotlight."
