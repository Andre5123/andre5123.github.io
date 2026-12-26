# andre's room

My portfolio: [andre5123.github.io](https://andre5123.github.io)

The homepage is an isometric room drawn entirely in SVG by `script.js`, a tiny hand-rolled isometric engine with no libraries or image assets. Every object in the room is a project; click one and it opens as a 2000s-style IM window. Below the room, the same content sits in plain panels for anyone who just wants to read.

- Plain HTML, CSS and JavaScript. No framework, no build step: open `index.html`.
- Animation runs on the compositor only (Web Animations on transform/opacity), so the scene holds 60 fps.
- Motion turns off for visitors who ask their system for reduced motion.
- `projects/` has the longer write-ups. `index-98.html` is the original Windows 98 version, kept as an easter egg.
