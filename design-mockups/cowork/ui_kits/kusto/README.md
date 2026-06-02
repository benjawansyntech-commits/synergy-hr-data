# KUSTO & CO — UI Kit

High-fidelity recreation of the **KUSTO & CO** (Kusto Café) site — an eco-friendly
downtown café & event space. Tone: warm, friendly, lifestyle, sustainable.

> **Note:** No existing KUSTO product code or Figma was provided, so this kit applies
> the CI's monochrome identity and the group foundations. Café photography is left as
> drag-and-drop `<image-slot>` placeholders for the user to fill.

## Run
Open `index.html`. React + Babel + Lucide + `image-slot.js`. Tokens from
`../../colors_and_type.css` under the `.brand-kusto` scope (monochrome ink, warm paper,
Kanit + Jost, tight radii).

## Files
- `index.html` — café homepage (centred-logo header, editorial hero, menu, story, sustainability, visit, footer, order sheet).
- `components.jsx` — `Icon`, `KBtn`, `KHeader`, `KFooter`.
- `app.jsx` — `Hero`, `Menu` (interactive category tabs + THB prices), `Story`, `Eco`, `Visit`, `OrderSheet` (working order flow), `App`.
- `kusto.css` — kit styles (prefixed `.k-`).
- `image-slot.js` — drag-and-drop photo placeholders (hero, story, visit).

## Interactions
- Menu category tabs (Coffee / Tea / Pastry / Cold) swap a bilingual price list.
- "Order ahead" opens a sheet with a working (fake) pickup-order flow + confirmation.
- Image slots: drag a photo onto any placeholder. *(Persistence is limited because the
  kit lives in a subfolder — drops hold in-session.)*

## Brand notes
- Strictly monochrome (ink `#111`, stone `#6E6E6E`, warm paper `#F6F3EC`) per the CI;
  a clay `#B8A38C` warm accent is available but used sparingly.
- Light weights, wide letter-spacing on labels, hairline rules, generous whitespace.
- Kanit (TH headings) + Jost (Latin, substituting Sukhumvit Set — see root README).
