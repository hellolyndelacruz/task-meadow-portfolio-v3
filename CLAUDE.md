# Task Meadow V3 — Lyn Dela Cruz portfolio

Single-page static site (index.html + many small CSS/JS layers, vanilla JS). Live: hellolyndelacruz.github.io/task-meadow-portfolio-v3/.
Commit author: `Lyn Dela Cruz <357300867+hellolyndelacruz@users.noreply.github.com>`.

## Status
- 2026-12-17: "V3+" upgrade (features carried over from V4) approved by Lyn and pushed to main (GitHub Pages). Ask before future deploys unless told otherwise.
- Backup of V3 before the upgrade: `C:\Users\Lyn\meadow-backups\task-meadow-portfolio-v3-2026-12-17`.

## V3+ changes (2026-12-17)
- Nav: Home, About, Services & Rates (also lit by #rates), Experience, Projects, Recommendations, Credentials (also lit by #tools), Contact. `data-also` on a link = extra section ids for the active state (script.js §4). Tablet menu is 2 columns.
- `v3plus.css` (loaded last) holds every new style: nav fit, tool logos, cert grid + lightbox (lightbox styles had been lost in commit 50ffccf; restored), projects heading, clock wall.
- Certificates: certs.js builds a 3/2/1-column grid (`.cgg`) from the hidden `.certs` articles; full-colour images in `assets/certs/` (from V4); hrefs still point at the originals/PDFs. Lightbox grows from the clicked thumbnail. "Credentials" jump row: Certificates · Education (opens About → Education tab) · Tools.
- Tools: 36 tiles use full-colour logos from V4 (`assets/logos/`, sources listed above `TOOLS` in V4 `src/build.js`). Tags W/T/P only where V4 documented the use; the rest stay untagged until Lyn confirms. tglobe.js draws `.kt-logo` tiles on white.
- Projects: heading "Selected projects & practical applications." + not-client-work disclaimer.
- Clock wall (tzwall.js, wclock.js): Manila fixed; four clocks changeable (localStorage `tm-tzwall`, reset button), date, offset vs Manila, prev/next-day chip, day/night face crossfade (`.wc-nf`). Collapsed meeting planner with DST gap/overlap notes (`wallToUtc`). "Online" under Manila replaced by "Fixed · my local time" (no live-presence claim).

## Rules
- Lyn is an aspiring VA: never invent clients, testimonials, stats or certificates. Projects are personal/training/practice.
- Mention TaskUs only in the timeline, roles and recommendations.

## Testing
Serve the folder on any static server (used port 5175). Headless Chrome via CDP; emulate `prefers-reduced-motion: no-preference` to see motion. `?intro=0` skips the globe intro.
