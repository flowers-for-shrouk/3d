# Flowers for Shrouk - crystal bouquet

Live page: https://flowers-for-shrouk.github.io/3d/

A WebGL rebuild of a crystal-sparkle rose bouquet: beaded burgundy and champagne roses and
buds, pleated wrapping paper with a gold ribbon bow and swallowtail ends, filigree leaves,
baby's breath, crystalline snowflakes, four-point starburst glints, and a spiral-to-heart
light trail. The bouquet assembles itself over 9.5 seconds, then idles while the trail
circles it. Drag to turn it, pinch or scroll to zoom.

## Files

- `index.html` - page shell, the gate, the credit line
- `main.js` - three.js setup, the two shaders, camera, input, animation timing
- `geom.js` - the bouquet geometry: points (beads and glints) plus the dark velvet
  occlusion mesh that gives the flowers their depth
- `three.module.js` - three.js r160

## Credit

The construction, the palette and the assembly timing follow
[3D-Sparkling-Flower-Bouquet](https://github.com/miraasefmira-jpg/3D-Sparkling-Flower-Bouquet)
by [miraasefmira-jpg](https://github.com/miraasefmira-jpg), written in Python with PyOpenGL.
This page is an independent WebGL / three.js implementation written from that description of
the scene, not a copy of the file. Credit line kept on the page: "after
3D-Sparkling-Flower-Bouquet by miraasefmira-jpg".

## Third-party licences

- **three.js r160** (MIT). Copyright (c) 2010-2024 three.js authors.
  Source: https://github.com/mrdoob/three.js

Older files still in the folder (`lily.vx`, `red_rose.glb`, the extra three.js example
modules) are left over from earlier attempts and are not used by this page.
