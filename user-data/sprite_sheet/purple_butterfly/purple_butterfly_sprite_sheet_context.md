# Purple Butterfly Sprite Sheet --- Context

## Overview

A realistic purple butterfly with delicate wing veins, a slender body,
thin antennae, and dark wing edges accented with pale spots. The palette
is inspired by the purple and butterfly motif associated with Butterfly
Hashira.

The sprite sheet is intended for use in a 2D game, website, animation,
or interactive project. The animation depicts the butterfly opening its
wings, reaching a fully spread pose, and closing them again.

## Sprite sheet specifications

  Property                                                   Value
  ------------------------- --------------------------------------
  Image dimensions                               1774 × 887 pixels
  Image format                                                 PNG
  Color mode                                                  RGBA
  Grid layout                                   6 columns × 4 rows
  Total frames                                                  24
  Nominal cell dimensions     approximately 295.67 × 221.75 pixels
  Suggested playback                           Sequential, looping

**Important:** The generated image is 1774 × 887 pixels, so it does not
divide evenly into 6 × 4 square cells. Use proportional grid boundaries
when slicing; do not assume 256 × 256 frames or force square crops. The
cell boundaries are calculated by rounding each fraction of the full
image dimensions.

Frames are arranged from left to right, then top to bottom.

## Recommended animation settings

-   **Frame rate:** 12 FPS
-   **Frame duration:** approximately 83.3 ms
-   **Looping:** Enabled / infinite
-   **Playback order:** Left to right, top to bottom
-   **Frame count:** 24
-   **Approximate loop duration:** 2 seconds

For a slower, floating-wing effect, try 8 FPS. For a quicker flutter,
try 15--18 FPS. Check the loop transition between the last and first
frames.

## Frame coordinates

Coordinates below refer to the top-left corner of each frame, with the
origin `(0, 0)` at the top-left of the full image.

Because the image dimensions are not evenly divisible by the grid,
calculate each boundary proportionally:

``` text
x_boundary(column) = round(column * 1774 / 6)
y_boundary(row)    = round(row * 887 / 4)

column = frame_index % 6
row    = frame_index // 6

left   = x_boundary(column)
top    = y_boundary(row)
right  = x_boundary(column + 1)
bottom = y_boundary(row + 1)

crop = (left, top, right, bottom)
```

For zero-based indexing, `frame_index` ranges from `0` to `23`. For
example, frame 1 starts at `(0, 0)`, frame 2 starts at the second column
boundary, frame 7 starts at the first column of the second row, and
frame 24 starts at the sixth column of the fourth row.

The rounded boundaries may make adjacent cells differ by one pixel in
width or height. This is expected.

## Visual description

The butterfly has pale lavender-to-purple wings with fine dark veins, a
slender dark body, thin antennae, and dark outer wing borders with light
spots. Its poses progress from mostly closed wings through partially
opened wings to fully spread wings, then return toward a closed-wing
pose.

The style is intended to be realistic and detailed rather than
cartoon-like.

## Transparency and cleanup notes

-   The PNG is stored in RGBA mode and includes an alpha channel.
-   Inspect the alpha channel in the target application before using the
    sprite sheet. An alpha channel does not by itself guarantee
    perfectly clean transparency around every wing edge.
-   Check for colored fringe, stray pixels, or background artifacts
    around the butterfly. Clean these up if they are visible against the
    intended scene.
-   Do not treat a checkerboard preview or a dark preview background as
    proof that the exported pixels are fully transparent.

## Usage notes

1.  Slice the image into 6 columns × 4 rows using the proportional
    boundaries described above.
2.  Keep the same frame order when building the animation.
3.  Preserve the alpha channel when exporting individual frames.
4.  Preview the animation and adjust the FPS to get the desired
    wing-flutter speed.
5.  Check the loop transition and align the butterfly consistently to
    reduce visual jitter.
