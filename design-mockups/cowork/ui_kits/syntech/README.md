# SYNTECH — UI Kit

High-fidelity recreation of the **SYNTECH** (Synergy Technology) corporate B2B site —
smart electronic solutions, prototype to mass production. Tone: precise, technical,
trustworthy.

> **Note:** No existing SYNTECH product code or Figma was provided, so this kit is a
> faithful *application* of the SYNERGY GROUP design foundations and CI, not a
> recreation of a pre-existing screen. Swap in real content/screens when available.

## Run
Open `index.html`. React + Babel (in-browser) + Lucide icons via CDN. Pulls tokens
from `../../colors_and_type.css` under the `.brand-syntech` scope.

## Files
- `index.html` — interactive corporate homepage (sticky header, hero, capabilities, industries tabs, process, CTA, footer, quote drawer).
- `components.jsx` — `Icon`, `STButton`, `STLogo`, `STHeader`, `STFooter`.
- `app.jsx` — `Hero`, `Capabilities`, `Industries` (interactive tabs), `Process`, `CTA`, `QuoteDrawer` (interactive form), `App`.
- `syntech.css` — kit styles (all selectors prefixed `.st-`).

## Interactions
- Industries selector — click a sector to swap the detail panel.
- "Get a quote" — opens a slide-in drawer with a working (fake) form + success state.
- Responsive: nav collapses to a burger menu under 880px.

## Brand notes
- Green `#286E50` primary, yellow `#FFD20A` for accent CTAs and the "TECH" highlight.
- Prompt for Thai/display, Archivo for Latin. Thai-first headlines.
- The "S" ribbon mark is used oversized as a hero watermark.
