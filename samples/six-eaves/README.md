# offcanon studio · 3D modeller

Japan · Remote contract work · Small architectural props and tabletop scenery

**Tools**  Blender 5.2, Python, Manifold, Trimesh and PrusaSlicer 2.9.7 on a local Windows workstation. Written feedback in English or Japanese.

## Six Eaves · December 2026

A one-piece stone lantern study for a 28 mm gaming table. Turn the piece and a crescent gives way to a clear opening, then a recessed sun. Only the front and back connect. The side carvings stop inside the stone to preserve the walls around the opening.

| Crescent and opening | Sun and rolled eaves |
| --- | --- |
| ![Single-material render showing the crescent recess and the open light chamber](crescent.png) | ![Reverse angle showing the round carving and roof ribs](sun.png) |

I shaped the shaft and lotus collars from radial sections, swept six curved ribs into the roof and cut the relief directly into the mesh. These Blender views use the exported STL with a single plain material.

**Revision notes**  The first side carvings created extra passages. I shortened the cuts and checked the exported mesh for unintended passages. I also reduced the lower row of recesses from five to three per side so each opening could be wider.

| Check | Result |
| --- | --- |
| Size in millimetres | 16.57 × 18.24 × 38.38 |
| Exported STL | 97,472 triangles, one watertight shell, one through passage |
| Upright slicing trial | 0.4 mm nozzle, 0.20 mm first layer, then 0.15 mm, three perimeters, 15% infill |
| Bed contact | A 5 mm brim cleared the slicer's adhesion warning |
| Toolpath | 255 layers with supports disabled |

This is a digital prototype. A physical test print is still needed to check the short bridge over the opening, the small recesses and the underside of the eaves.

## Miyajima · November–December 2026

[Orbit the Great Torii and inspect the Blender source](https://oppo2357.github.io/selected-work/samples/miyajima/)

A coastal landmark study for the browser. The downloadable gate model shows the relationship between the main pillars, side supports and roof. The viewer lets a reviewer compare the silhouette from several angles.
