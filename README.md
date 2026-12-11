# Tangem Design, Inc. — Season 0

Static landing (no build step): `index.html` + `assets/`.
Motion: GSAP 3.15 (ScrollTrigger, SplitText) + Lenis 1.3, vendored in `assets/vendor`.

- Desktop follows the Figma frame "Direction 02 — Office v3" (1440), mobile follows "Mobile 390".
- Headlines use **PP Editorial New** if `assets/fonts/PPEditorialNew-Regular.woff2` / `-Italic.woff2` are present (licensed font, not committed), otherwise Instrument Serif.
- Videos: `assets/video` (H.264, 12 s muted loops + full films with sound).
- `noindex` + `robots.txt` keep it out of search engines.

Local preview: `python3 -m http.server` and open http://localhost:8000
