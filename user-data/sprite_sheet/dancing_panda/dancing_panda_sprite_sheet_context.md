# Dancing Panda Sprite Sheet --- Context

## Overview

A cute, plush-style black-and-white panda performing a cheerful dance.
The sprite sheet is intended for use in a 2D game, website, animation,
or interactive project.

## Sprite sheet specifications

  Property                             Value
  -------------------- ---------------------
  Image dimensions        1536 × 1024 pixels
  Image format                           PNG
  Color mode                            RGBA
  Grid layout             6 columns × 4 rows
  Total frames                            24
  Frame dimensions          256 × 256 pixels
  Suggested playback     Sequential, looping

Each frame occupies one 256 × 256 pixel cell. Frames are arranged from
left to right, then top to bottom.

## Recommended animation settings

-   **Frame rate:** 12 FPS
-   **Frame duration:** approximately 83.3 ms
-   **Looping:** Enabled / infinite
-   **Playback order:** Left to right, top to bottom
-   **Frame count:** 24
-   **Approximate loop duration:** 2 seconds

For a slower, relaxed dance, try 8 FPS. For a quicker dance, try 15 FPS.

## Frame coordinates

Coordinates below refer to the top-left corner of each frame, with the
origin `(0, 0)` at the top-left of the full image.

-   Column X positions: `0, 256, 512, 768, 1024, 1280`
-   Row Y positions: `0, 256, 512, 768`

For zero-based indexing:

``` text
column = frame_index % 6
row    = frame_index // 6
x      = column * 256
y      = row * 256
```

For example, frame 1 starts at `(0, 0)`, frame 2 at `(256, 0)`, frame 7
at `(0, 256)`, and frame 24 at `(1280, 768)`.

## Visual description

The panda has a rounded, soft, plush-like appearance, with black ears,
arms, and legs; a white face and belly; expressive eyes; and a cheerful
expression. Its poses vary across the sheet, including arm waves, steps,
leg lifts, sways, and celebratory movements.

## Usage notes

1.  Crop each cell as a separate 256 × 256 frame.
2.  Keep the same frame order when building the animation.
3.  Preview the animation and adjust the FPS to get the desired dance
    speed.
4.  Check the PNG alpha channel in your target application before
    relying on transparency.
5.  If the panda shifts between frames, use consistent cropping and
    alignment to reduce visual jitter.
