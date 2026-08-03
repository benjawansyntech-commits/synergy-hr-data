# SYNERGY GROUP — Design System

A multi-brand design system for **SYNERGY GROUP**, Thailand's tech & innovation hub
based in Pathumthani. One group identity spanning three distinct companies. The
golden rule: **keep the brands visually separate — never blend the tech brands with
the café brand.**

> **Bilingual by default.** Every output must support Thai and English. Default to
> Thai-first, English where appropriate. Body text always uses a Thai-compatible
> font (Prompt / Kanit).

---

## The three brands

| Brand | Business | Tone | Primary | Secondary |
|---|---|---|---|---|
| **SYNTECH** (Synergy Technology) | Smart electronic solutions — engineering design, rapid prototyping, high-mix low-volume mass production (B2B: automotive, smart city, healthtech, energy, industrial) | Precise, technical, trustworthy, corporate | Green `#286E50` | Yellow `#FFD20A` |
| **SYNHUB** (Synergy Innovation) | Startup incubator, accelerator, consultancy, co-working / studio space for IDEs | Energetic, community-driven, forward-looking, modern | Cyan `#00A0DC` | Green `#286E50` |
| **KUSTO & CO** (Kusto Café) | Eco-friendly downtown café & event services | Warm, friendly, lifestyle, sustainable | Ink `#111111` (mono) | Stone `#6E6E6E` / Clay `#B8A38C` |

**SYNERGY GROUP** is the parent. Its identity uses the family green as the anchor
with cyan + yellow as the two sub-brand accents (see CI page 1). The shared
**Synergy green `#286E50`** is the thread that ties SYNTECH and SYNHUB together.

**Brand promise / line:** *"Synergy with Possible — Tech Solution."* SYNERGY is a Thai
tech company offering one-stop research & development of turnkey electronics, IoT and
healthcare products/services, from prototype to mass production.

---

## Sources (provided)

These were the inputs used to build this system. They are the source of truth — kept
here in case the reader has access:

- `uploads/CI Logo All Brand 2025.pdf` — official 4-page brand guideline (group + 3 brands, colors, fonts). Rendered to `assets/ci/ci_page_[1-4].png`.
- `uploads/SYNTECH (1).png` — SYNTECH horizontal logo (green/yellow).
- `uploads/SYNHUBl (4).png` — SYNHUB horizontal logo (green/cyan).
- `uploads/Kusto _ Co_1 (2).png` — KUSTO & CO stacked lockup (monochrome).

Brand colors were pixel-sampled directly from the logo files; fonts read from the CI PDF.

---

## CONTENT FUNDAMENTALS

How copy is written across the group. Tone shifts per brand, but these hold throughout.

**Voice per brand**
- **SYNTECH** — Engineer-to-engineer. Precise, factual, specification-led. Leads with
  capability and proof ("prototype to mass production", "high-mix low-volume").
  Confident, never hype. Sentence case for body; ALL-CAPS only for the wordmark and
  short eyebrow labels (`SMART LIVING`, `TECH-SOLUTION`).
- **SYNHUB** — Momentum and community. Active verbs, second person ("Build with us",
  "ร่วมสร้าง"). Energetic but professional; invites participation. Short punchy
  headlines, optimistic.
- **KUSTO & CO** — Warm and unhurried. First-person-plural and human ("our beans",
  "วันนี้เราคั่วสด"). Lowercase, gentle, sustainability-forward. Lifestyle, not salesy.

**Shared rules**
- **Thai-first.** Lead in Thai, support with English where it aids clarity. Keep the
  two languages in clearly separate runs — never machine-mix mid-sentence.
- **Casing.** Headlines in sentence case (Thai has no case). Reserve UPPERCASE for the
  logo wordmarks and tracked eyebrow labels only. KUSTO trends lowercase for warmth.
- **Person.** Tech brands: "we" for the company, "you/your" for the client. SYNHUB
  leans "we together". KUSTO leans intimate "we/our".
- **Numbers & specs.** SYNTECH uses real numeric specs (mm, V, units/run) — they build
  trust. Avoid invented stats elsewhere; no data-slop.
- **Emoji.** Not used in any brand. Iconography carries meaning instead.
- **Tagline voice.** Aspirational triads in caps, e.g. *SYNERGY WITH POSSIBLE ·
  TECH-SOLUTION*. Use sparingly, as a sign-off.

**Examples**
- SYNTECH: "ออกแบบ ทดสอบ และผลิตจริง — จากต้นแบบสู่สายการผลิต / Design, validate, produce — from prototype to the line."
- SYNHUB: "พื้นที่ของคนสร้างสตาร์ทอัพ / Where founders build what's next."
- KUSTO: "กาแฟคั่วสดทุกเช้า ใส่ใจโลกใบเดิม / fresh-roasted every morning, kinder to the planet."

---

## VISUAL FOUNDATIONS

**Color.** Each brand owns one hue. SYNTECH = Synergy green `#286E50` with a single
high-energy yellow `#FFD20A` accent (used sparingly — CTAs, highlights, the "TECH" in
the wordmark). SYNHUB flips to cyan `#00A0DC` primary with green as the steady
secondary. KUSTO is essentially monochrome — ink, stone grey, warm paper — with an
optional clay/sage warm accent for lifestyle pieces. The group palette is green +
cyan + yellow together (parent only). Backgrounds are predominantly white / warm paper
with generous negative space; saturated brand color appears in blocks, fills, and
marks rather than washes. **No gradients** in the tech brands' core identity — flat,
confident color. KUSTO may use soft warm paper tints.

**Type.** Display & Thai: **Prompt** (geometric humanist sans, full Thai support) for
SYNTECH/SYNHUB/Group; **Kanit** for KUSTO (TH). Latin support: **Archivo** for
SYNTECH/Group, **Nunito** (rounder, friendlier) for SYNHUB, and a light geometric
(**Jost**, substituting Sukhumvit Set) for KUSTO. Weights run 300–800; headlines use
600–700 with slight negative tracking, eyebrows are uppercase + wide tracking. Body
runs at 1.6 line-height for bilingual legibility.

**Spacing.** 4px base unit, generous. Whitespace is a brand value ("modern, clean,
professional, generous whitespace"). Sections breathe at 64–128px; component padding
at 16–32px.

**Backgrounds.** Mostly solid white or warm paper. No busy patterns. The logo marks
(the SYNTECH "S" infinity ribbon, SYNHUB twin-circle Venn) can be used oversized,
cropped, and low-contrast as a watermark / hero motif. No stock-photo gradients, no
mesh, no noise on tech brands; KUSTO may use real photography (warm, natural light).

**Imagery vibe.** SYNTECH — clean product/engineering shots, cool-neutral, crisp.
SYNHUB — candid people/community, bright and warm-natural. KUSTO — warm, soft, natural
daylight, earthy tones, film-like; sustainability cues (plants, kraft, ceramics).

**Animation.** Restrained and functional. Fades + small translateY rises on entrance,
`--ease-out` cubic-bezier, 120–360ms. No bounces on tech brands; SYNHUB may use a
slightly springier feel. KUSTO: slow, gentle cross-fades. Respect
`prefers-reduced-motion`.

**Hover / press.** Hover = darken primary ~8% (use `--brand-primary-deep`) or lift one
elevation step. Press = scale 0.98 + remove lift. Links: color shift to primary +
underline. Focus = 3px brand-tinted ring (`--sh-focus`).

**Borders & radius.** Hairline borders `--line` (1px, neutral). Radius is brand-coded:
SYNTECH medium/technical (`12px`), SYNHUB rounder/friendlier (`14–30px`), KUSTO tight &
refined (`2–14px`). Pills (`999px`) for tags/chips across all.

**Shadows.** Soft, low, green-tinted (`--sh-1/2/3`). Elevation is subtle — cards rely
more on hairline borders + tint fills than heavy drop shadows. No hard or colored
neon shadows.

**Transparency & blur.** Used lightly — sticky headers get a `backdrop-filter: blur`
with translucent white. Brand-color overlays on hero imagery at ~10–18% for legibility
(protection scrims rather than capsules). Avoid glassmorphism as decoration.

**Cards.** White surface, `--r-md`/`--r-lg` corners, 1px `--line` border, `--sh-1`
resting → `--sh-2` on hover. Tint-fill variants use `--brand-tint`. No colored
left-border-accent trope.

---

## ICONOGRAPHY

- **System:** line icons, consistent **1.75–2px stroke**, rounded joins/caps —
  matching the geometric-humanist letterforms. We standardize on **Lucide**
  (CDN: `https://unpkg.com/lucide@latest`) as the closest match to the brand's clean,
  even-stroke style. *(Substitution flagged — no proprietary icon set was provided in
  the CI. If SYNERGY has a house icon set, send it and we'll swap.)*
- **KUSTO** uses the **same Lucide set at a lighter visual weight** (1.5px feel) to suit
  its refined, minimal aesthetic; prefers outline over fill.
- **Fill vs stroke:** stroke/outline by default. Use solid-fill icons only for active
  nav states or status dots.
- **Brand marks as icons:** the SYNTECH "S" ribbon and SYNHUB twin-circle mark double as
  app icons / favicons (`assets/logos/syntech-mark.png`, `synhub-mark.png`). KUSTO uses
  its capsule-"K" monogram.
- **Emoji:** never used. **Unicode glyphs:** avoided as UI icons (only real arrows/×
  where unavoidable). No hand-drawn one-off SVGs — use the icon set.

---

## INDEX — what's in this system

**Root**
- `README.md` — this file (context, content + visual foundations, iconography, index).
- `colors_and_type.css` — all design tokens: brand palettes, neutrals, semantic colors, type scale, spacing, radius, shadow, motion. Brand scopes via `.brand-syntech` / `.brand-synhub` / `.brand-kusto` / `.brand-group`.
- `SKILL.md` — Agent-Skill manifest so this folder works as a downloadable Claude skill.

**`assets/`**
- `logos/` — wordmarks (`*-wordmark.png` / `kusto-lockup.png`) + icon marks (`*-mark.png`) for all three brands.
- `ci/` — the official CI guideline pages rendered to PNG (`ci_page_1-4.png`).

**`preview/`** — the small specimen cards shown in the Design System tab (colors, type, spacing, components per brand).

**`ui_kits/`** — high-fidelity, interactive recreations per surface:
- `syntech/` — SYNTECH corporate / engineering B2B site.
- `synhub/` — SYNHUB innovation community / program landing.
- `kusto/` — KUSTO & CO café site & menu.

**`fonts/`** — webfont notes (fonts are loaded from Google Fonts CDN; see `colors_and_type.css`).

---

## Font substitution notes (please confirm)

- **Sukhumvit Set** (KUSTO Latin body, per CI) is an Apple system font, not web-available.
  Substituted with **Jost** (light geometric) to match KUSTO's airy minimal logo. Flagged.
- **Iconography:** no house icon set was provided — standardized on **Lucide**. Flagged.
- All other CI fonts (Prompt, Archivo, Nunito, Kanit) are available on Google Fonts and used as specified.
