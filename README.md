# Aurelle Dental

A complete one-page website for a fictional dental clinic, with an interactive porcelain molar, a scroll-driven 3D chapter and a working (demo) appointment form.

**Aurelle Dental does not exist.** Team profiles, contact details, reviews and the smile gallery are labelled placeholders.

## Run

    npm install
    npm run dev        # development
    npm run build      # type-check and build into dist/
    npm run preview    # serve dist/ on port 4180
    npm test           # browser checks against the preview (npm test -- layout | form | menu | motion)

`dist/` is static and uses relative paths, so it can be hosted anywhere. For GitHub Pages, `npm run publish:docs` copies the build into `docs/`; serve Pages from the `main` branch, `/docs` folder.

## Before real use

| What | Where |
| --- | --- |
| Address, phone, email, hours, social profiles | `src/content/site.ts` |
| Dentists, portraits, verified qualifications | `src/content/site.ts`, `public/img/team-*` |
| Real before and after photographs, with written consent | `src/content/site.ts`, `public/img/g-*` |
| Real reviews | `src/sections/Words.tsx` |
| Appointment delivery | set `VITE_BOOKING_ENDPOINT` to a URL that accepts a JSON POST. Without it the form saves in the browser only and says so |
| Privacy Policy and Terms | `src/legal.tsx`, reviewed for the clinic's country |

## Structure

- `src/content` all copy and data
- `src/sections` one component and stylesheet per section
- `src/components` header, treatment sheet, comparison slider, arch figure, buttons, pictures
- `src/scene` React Three Fiber scenes, the porcelain material and the studio lighting
- `src/lib` GSAP/Lenis setup, booking validation, capability checks
- `tools` how the assets were made: tooth sculptor, Blender scenes, image grading, line figure

## Behaviour worth knowing

- The 3D code and models load separately (about 660 KB gzipped for the hero, more when the second scene is near). Text, layout and forms work without it, and a still image takes its place without WebGL (test with `?webgl=off`).
- Offscreen canvases stop rendering. Pixel ratio is capped at 1.5 on small screens and falls further if frames drop.
- With `prefers-reduced-motion` the 3D stands still, smooth scrolling is off and all text is visible at once.

## Credits

- 3D models, study models, still lifes, reception and consultation room: made for this project, computer-generated
- Photographs: Pexels, Pexels licence (photo IDs 6812492, 6812481, 6812479, 6809651, 6812501)
- Dental arch figure: drawn on the Hairline kernel, © 2026 Lucas Marques, MIT licence
- Fonts: Libre Caslon Display and Hanken Grotesk, SIL Open Font License
