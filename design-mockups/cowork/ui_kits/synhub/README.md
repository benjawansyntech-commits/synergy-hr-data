# SYNHUB — UI Kit

High-fidelity recreation of the **SYNHUB** (Synergy Innovation) community landing —
startup incubator, accelerator, consultancy and studio space. Tone: energetic,
community-driven, forward-looking.

> **Note:** No existing SYNHUB product code or Figma was provided, so this kit applies
> the SYNERGY GROUP design foundations and CI rather than recreating a pre-existing
> screen.

## Run
Open `index.html`. React + Babel + Lucide via CDN. Tokens from
`../../colors_and_type.css` under the `.brand-synhub` scope (cyan primary, rounder
radii, Nunito for Latin).

## Files
- `index.html` — interactive landing (header, hero with live "applications open" pill, programs tabs, partner wall, events list, footer, apply modal).
- `components.jsx` — `Icon`, `SHButton`, `SHLogo`, `SHHeader`, `SHFooter`.
- `app.jsx` — `Hero`, `Programs` (interactive tabs), `Community`, `Events`, `ApplyModal` (2-step form), `App`.
- `synhub.css` — kit styles (prefixed `.sh-`).

## Interactions
- Programs selector — click a program to swap the detail panel.
- "Apply now" — opens a 2-step modal (form → success), with a celebratory state.
- Event rows have hover + RSVP affordance; nav collapses under 880px.

## Brand notes
- Cyan `#00A0DC` primary, Synergy green `#286E50` as the steady secondary band.
- Rounder corners + pill buttons + soft blurred blobs convey energy.
- Nunito (Latin) is friendlier than SYNTECH's Archivo; Prompt for Thai/display.
