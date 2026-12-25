# Nilam

A scroll-driven property website built with Next.js 16, React 19, Three.js, GSAP and Lenis.

The project, name, text, drawings and 3D scene are original. Nilam is an invented place, so every name, number and price is a placeholder for you to replace.

## Run it

You need Node.js 20.9 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:3000. For a production build, run `npm run build` and then `npm start`.

Judge smoothness on the production build. Development mode is slower.

## Change the content

Almost all text, plots, house types, prices, contact details and links are in `content/site.ts`.

| To change | Edit |
| --- | --- |
| Name, contact details, opening hour of the scene | `site` in `content/site.ts` |
| Plots and their availability | `plots` in `content/site.ts` |
| House types and their figures | `houseTypes` in `content/site.ts` |
| Plot positions on the hill | `PLOTS` in `lib/scene/terrain.ts` (ids must match) |
| Floor plans | `SETS` in `components/Plan.tsx` |
| Colours, type sizes, spacing | top of `styles/site.css` |
| Light at each hour | `KEYS` in `lib/scene/hours.ts` |
| Camera route through the scene | `FLIGHT` in `lib/scene/hillside.ts` |
| House images | replace the files in `public/renders` |
| Page headline on /houses | `components/PlotList.tsx` |

## Connect the visit form

The form posts to `app/api/enquiry/route.ts`, which checks the fields and prints the request in the server log. **It does not send email yet.** Add your email service or CRM at the `TODO` in that file before going live.

## Re-render the images

With `npm run dev` running, open `/studio`. It shows the bare 3D scene and exposes it as `hill` in the browser console. For example:

```js
hill.still(STILLS["ridge"], 18.2, 1500, 1500) // shot, hour, width, height
```

Then right-click the picture and save it. `/studio` returns a 404 in production.

## Structure

```
app/          routes: /, /houses, /visit, /api/enquiry
components/   sections, header, footer, page transition (Shell.tsx)
content/      all text and data
lib/scene/    the 3D world: terrain, houses, light, materials, camera
styles/       one stylesheet
```

## Notes

- The scene lowers its resolution by itself on slower devices, and pauses when it is off screen.
- Visitors who prefer reduced motion get no smooth scrolling, wipes or camera easing.
- If WebGL is unavailable, the hero shows `public/renders/hero.jpg`.
- Font: Anek Malayalam, SIL Open Font License, bundled through Fontsource.
- GSAP is free for commercial use under its standard licence: https://gsap.com/standard-license
