# Dominion Contract: prototype website

A prototype website for [Dominion Contract](https://www.dominioncontract.com/), a family-owned commercial flooring
contractor in Norfolk, Virginia, founded in 1984. Built as a portfolio piece to show what a modern, fast, accessible
site for a regional contractor can look like.

> **Prototype only.** This is not the official Dominion Contract website, and its forms aren't connected. Every
> company fact, client and project comes from the company's current public site. Pages are marked `noindex` so
> search engines don't confuse the prototype with the real site.

**Live preview:** https://cox4hm.github.io/dominion-site/

![Homepage](docs/screenshot.png)

## What changed from the current site

| Current site | Redesign |
|---|---|
| Generic "Unrivaled Quality Guaranteed" headline over a stock-style photo | A headline that says who they serve, with a hero that animates a commercial floor being laid |
| Client list buried at the bottom of the Projects page | Named clients (Sentara, CHKD, ODU, JEB Little Creek…) right under the hero, and a filterable list of 44 clients |
| Logo overlaps the navigation | Clean sticky header with the phone number and a quote button always in reach |
| Products as paragraphs of text | A showroom-style sample board with a drawn swatch for each material |
| Contact details scattered across pages | A dedicated contact page with a map, hours and a quote form |

## Pages

- **Home:** hero, clients, sample board, how a job runs, markets, featured projects, story, showroom, careers, quote form
- **Products & services:** a five-question floor finder that matches the space to a material (and starts a quote with it filled in), then six materials and three services, with a section menu that tracks your scroll position
- **Projects:** featured projects and 44 clients you can filter by market
- **About:** the 1984 to today timeline, values, and the team
- **Careers:** six openings, each with an Apply button that fills in the application form
- **Contact:** phone, email, showroom address, hours, map and quote form
- **About this prototype:** why it exists, a clickable diagram of how the floor finder scores materials and how the pages are built, a dated history, and what going live would take (linked from the footer)
- **404:** "This floor hasn't been laid yet."

## Design

- **Color** from the logo: deep navy and navy for weight, silver and steel for structure, and the logo's amber
  (`#DE8A29`) only for actions and the diamond motif.
- **Type:** Archivo, using its width axis for extra-wide headlines that echo the wide "CONTRACT" in the logo.
- **The diamond** from the logo is the recurring shape: section markers, list bullets, team badges, the form's
  confirmation check.
- **The swatches** (carpet tile, VCT, sheet vinyl, porcelain, hardwood, sports maple) are hand-drawn SVG, so the site
  looks finished before any photography.

## Motion, and why each piece is there

Every animation borrows from installing a floor, or answers something the visitor did:

| Where | What happens | Why |
|---|---|---|
| Hero | Carpet tiles lay themselves in a quarter-turn pattern; the headline appears behind a moving edge | It's literally what the company does |
| Sample board | Each swatch unrolls left to right with a highlight on the leading edge | Like a roll of carpet being spread |
| How a job runs | A line fills across the four steps as you scroll; numbers light as it passes | A job progressing |
| Projects | Photos reveal from one edge to the other | Flooring going down edge to edge |
| Timeline | The line draws downward and each year lands as it arrives | History accumulating |
| Menu, tabs, filters | Indicators glide to your choice; filtered clients slide to new positions (FLIP animation) | Shows what changed |
| Between pages | The header stays put while the page slides in from the side you're heading toward in the menu, and the amber underline glides to the new page's menu item (cross-document View Transitions) | Feels like one app, and you always know where you are |
| Page loads | Pages download in the background when you hover a link (Speculation Rules), so they open almost instantly | No waiting between pages |
| Phone menu | Slides down and its links settle in one after another, then slides away on close | Opens like a drawer instead of popping |
| Products menu | One highlight slides along the section menu as you scroll | Shows where you are on a long page |
| Buttons and form fields | Buttons press in slightly; fields lift to white with a soft amber glow when you type in them | Confirms each tap and shows which field is active |

All motion is off when the visitor's system asks for reduced motion, and no content is hidden if scripts don't run.

## Built with

Plain HTML, CSS and JavaScript (no framework, no build dependencies), and a short Python script that assembles
the pages from shared parts:

```
src/            each page's body, plus the shared footer and the drawn swatches
build.py        wraps every page in the same head (SEO, share preview, structured data) and header
css/site.css    the whole design system
js/site.js      menu, tabs, filters, scroll tracking, reveals, forms, photo loading
img/            logo mark, share image, project photos
```

```bash
python build.py          # rebuild the pages after editing anything in src/
python -m http.server    # preview at http://localhost:8000
```

Also included: schema.org business data (`HomeAndConstructionBusiness`), Open Graph and Twitter share previews,
keyboard-accessible tabs and menus, visible focus states, labeled form fields with inline validation, and a
responsive layout checked down to a 390 px phone.

## About

Designed and built by **Harper Cox** (James Madison University, Integrated Science and Technology) as a prototype for a
family business. Company content © Dominion Contract.

## Photos

The photos are free stock images from [Unsplash](https://unsplash.com/license), shown straight from Unsplash's image
service. They stand in for Dominion's own job photos, and the project cards are marked "Representative photo". To use
real photos, put them in `img/photos/` with the names listed in `img/photos/README.txt` and run `python build.py`.

- Open office with carpet tile, glass-walled rooms and a potted fig: [unsplash.com/photos/6182SnH84II](https://unsplash.com/photos/6182SnH84II)
- Gray carpet tile under rows of office chairs: [unsplash.com/photos/QLhqloXuSQw](https://unsplash.com/photos/QLhqloXuSQw)
- Bright office corridor with a striped floor and yellow glass walls: [unsplash.com/photos/gFKcJNeNvhw](https://unsplash.com/photos/gFKcJNeNvhw)
- School hallway with blue lockers and a polished resilient floor: [unsplash.com/photos/yRqSdeq9_gg](https://unsplash.com/photos/yRqSdeq9_gg)
- Clinic corridor with a seamless sheet floor and waiting benches: [unsplash.com/photos/Pk-KuizxQv8](https://unsplash.com/photos/Pk-KuizxQv8)
- Long lobby with large-format polished tile and tall windows: [unsplash.com/photos/VLHNfKF1Uec](https://unsplash.com/photos/VLHNfKF1Uec)
- Long room with a light hardwood floor and windows down one side: [unsplash.com/photos/610ZXDQRt0Y](https://unsplash.com/photos/610ZXDQRt0Y)
- Wood-paneled sports hall with a hardwood court and goals: [unsplash.com/photos/PXcx8cT3ojI](https://unsplash.com/photos/PXcx8cT3ojI)
- Indoor arena with a sports floor, court markings and red seating: [unsplash.com/photos/okCrVJ6hI7o](https://unsplash.com/photos/okCrVJ6hI7o)
- Bright lounge with soft seating and a light floor: [unsplash.com/photos/Y8iPobrCbJc](https://unsplash.com/photos/Y8iPobrCbJc)
- Empty classroom with desks on a polished floor: [unsplash.com/photos/PDRFeeDniCk](https://unsplash.com/photos/PDRFeeDniCk)
- Clean white corridor with a light resilient floor: [unsplash.com/photos/7ttdoSqHlrI](https://unsplash.com/photos/7ttdoSqHlrI)
- Installer kneeling to set a floor tile: [unsplash.com/photos/VYn_OPplC34](https://unsplash.com/photos/VYn_OPplC34)
- Crew in safety vests finishing a large commercial floor: [unsplash.com/photos/lXJp_XFNJ9U](https://unsplash.com/photos/lXJp_XFNJ9U)
