# Rules for this project

- Do only what the prompt specifies. If anything is unclear, unspecified,
  or needs a judgment call (design, layout, wording, behavior), STOP and
  ask me before doing it. List the open questions; don't pick an answer.
- Never add, remove, or restyle anything I didn't explicitly ask for.
- Never make design decisions on my behalf, even small ones.
- After making changes, report only what was done. If you noticed something
  outside the scope, mention it as a question, don't fix it.

# Working preferences

- Keep responses short and plain. No em dashes, no "it's not X, it's Y"
  phrasing, no padded wrap-ups.
- Commit each finished, verified change locally on `redesign` without
  asking. Never push, and never merge to `main`, without my explicit
  approval each time. `main` deploys the live site via GitHub Pages.
- Portfolio copy only states facts I've given you. Leave unknowns as
  placeholders. Never imply the site was hand-coded; it's built with
  Claude Code under my direction.
- Keep `index.js` and `package.json` (Express server). The live site
  doesn't use them, but they're for a school assignment.
- Call the planned murloc piece for the About section an "interactive
  artifact", never a "toy".

# Current state (2026-12-14)

- Work happens on `redesign`, which is pushed to GitHub but not merged
  to `main`.
- Dark-only identity: `#070708` background, a single blue accent
  `#0A3CFF` with glows, Schibsted Grotesk.
- No hero section. The header shows "Dylan James Gordon"; on the
  homepage it's the page's only H1 and links to `#top`. Next to it is a
  muted line, "Game Designer, specializing in systems and technical
  design", on every page and hidden below 1024px. That line is a test I
  may keep or drop.
- Homepage order: Rap Wizards (details row, intro, 3-column cards
  linking to five case study pages under `/rap-wizards/`), About
  (headshot and bio), then the footer with contact links.
- A Tron light-cycle animation was tried in the hero and removed.
- Local preview: run `python -m http.server 8137` from `public/`.

# Open questions

- Remove the rule that shrinks the headshot to 96px under 480px?
- Should contact links live only in the footer?

# Deferred to-dos

- Personal logo
- Interactive artifact for About (murlocs reacting to the cursor could
  seed it)
- Key art per project
- Real copy in place of placeholders
- Resume update (HTML5 dev and PM roles, title match)
- Favicon
