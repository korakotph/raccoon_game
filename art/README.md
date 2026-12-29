# Raccoon demo art

Every sheet is a single row with no spacing. Use zero-based frame indices. Frame sizes, counts and names for each PNG are in sprites.json.

## Game-ready names

- raccoon.png, hat_1.png and hat_2.png use 128 x 128 frames. Order: idle x2, walk x4, jump, fall, climb x2, search x2, caught. Draw hats on the same frame index, origin and flip as the body. Tint the body only. The cap is hat 1.
- officer.png uses 128 x 160 frames. Order: idle, walk x4, alert. Dedicated officer_walk, officer_alert and officer_chase sheets use 76 x 72 frames.
- trashcan.png uses 96 x 112 frames. Order: closed, open, empty.
- den.png is a single 160 x 160 image.

## Other assets

- Individual raccoon and hat animation sheets use 72 x 64 frames. Suggested rates in frames per second: idle 4, walk 10, jump 8 (one pass), climb 8, search 10 and caught 6 (one pass).
- props.png contains trash closed, trash open, rope, ladder and den. Rope and ladder segments stack vertically.
- platform.png contains left, middle and right pieces. Repeat the middle piece for longer platforms.
- vision_cone.png faces right with its apex at left-center. Flip for left-facing officers and scale it to match the detection area.
- Stack bg_sky, bg_skyline and bg_alley from farthest to nearest. Suggested horizontal scroll factors: 0, 0.2 and 0.45. Sky is opaque. Skyline and alley are transparent above the buildings.
- food.png and ui.png frame names are in sprites.json.

The optional crate.png, dumpster.png, building.png and street.png are standalone images for future game integration. The UI and vision cone retain the initial artwork. Some animation frames reuse painted poses.
