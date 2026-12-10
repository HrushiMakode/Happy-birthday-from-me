# Fairy Sprite Sheet --- Context

## Overview

A cute, colorful fairy character with a cheerful cartoon style wielding a glowing star wand. The sheet shows a sequence of hovering, winding up, casting a magic spell, twirling, and returning to an idle pose for use in a 2D game, website, animation, or interactive project.

## Sprite sheet specifications

  Property                           Value
  ------------------ ---------------------
  Image dimensions      1536 × 1024 pixels
  Image format                         PNG
  Grid layout           6 columns × 4 rows
  Total frames                          24
  Frame dimensions        256 × 256 pixels
  Playback             Sequential, looping

Each frame occupies one 256 × 256 pixel cell. Frames are arranged from left to right, then top to bottom.

## Recommended animation settings

-   **Frame rate:** 12 FPS
-   **Frame duration:** approximately 83.3 ms
-   **Looping:** Enabled / infinite (or single-shot for spell-cast triggers)
-   **Playback order:** Left to right, top to bottom
-   **Frame count:** 24
-   **Approximate loop duration:** 2 seconds

Try 8 FPS for a slower, graceful spell cast or 15 FPS for a snappier, more energetic magic animation.

## Frame coordinates

Coordinates refer to the top-left corner of each frame, with `(0, 0)` at the top-left of the full image.

-   Column X positions: `0, 256, 512, 768, 1024, 1280`
-   Row Y positions: `0, 256, 512, 768`

For zero-based indexing:

```text
column = frame_index % 6
row    = frame_index // 6
x      = column * 256
y      = row * 256
```

Examples: frame 1 starts at `(0, 0)`, frame 2 at `(256, 0)`, frame 7 at `(0, 256)`, and frame 24 at `(1280, 768)`.

## Visual description

The fairy has warm light-brown hair adorned with small green leaves, expressive teal eyes, pointed ears, iridescent pastel wings, and a petal-layered dress transitioning from violet-pink to mint green. She holds a wooden wand topped with a glowing golden star. Across the 24 frames, she hovers gently, raises her wand to gather energy, sweeps it forward to unleash a swirling trail of rainbow magic and sparkles, performs a joyful celebratory spin, and settles back into a relaxed hovering stance.

## Usage notes

1.  Crop each cell as a separate 256 × 256 frame.
2.  Keep the frames in their original row-major order.
3.  Preview the animation and adjust FPS to achieve the desired casting speed.
4.  Remove the solid white background (via color-keying or alpha masking) in your target application before relying on transparency, as the generated image has an opaque background.
5.  If the fairy shifts slightly between frames, use consistent anchor-point alignment (e.g., centering on her torso) to reduce visual jitter.

## Asset file

`watermarked_img_9066733603859530783.png`