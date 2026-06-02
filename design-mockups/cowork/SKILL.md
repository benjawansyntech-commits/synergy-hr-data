---
name: synergy-group-design
description: Use this skill to generate well-branded interfaces and assets for SYNERGY GROUP and its three sub-brands — SYNTECH (technology, B2B), SYNHUB (innovation/community), and KUSTO & CO (eco café) — either for production or throwaway prototypes/mocks. Contains essential design guidelines, colors, type, fonts, logos, and UI kit components for prototyping. Bilingual (Thai-first + English).
user-invocable: true
---

Read the `README.md` file within this skill, and explore the other available files.

This is a **multi-brand** system. Three brands live under SYNERGY GROUP and must stay
visually separate — never blend the tech brands (SYNTECH/SYNHUB) with the café brand
(KUSTO & CO). Always confirm which brand a piece of work belongs to before starting.

Key files:
- `README.md` — full context, content + visual foundations, iconography, index.
- `colors_and_type.css` — all tokens. Apply a brand by adding a scope class to a
  wrapper: `.brand-syntech`, `.brand-synhub`, `.brand-kusto`, or `.brand-group`.
- `assets/logos/` — wordmarks + icon marks for all three brands; `assets/ci/` — the
  official guideline pages.
- `preview/` — token/specimen cards. `ui_kits/{syntech,synhub,kusto}/` — interactive,
  componentised recreations to copy from.

Brand cheat-sheet:
- **SYNTECH** — green `#286E50` + yellow `#FFD20A`; Prompt/Archivo; precise, technical, B2B.
- **SYNHUB** — cyan `#00A0DC` + green `#286E50`; Prompt/Nunito; energetic, community, rounder.
- **KUSTO & CO** — monochrome ink `#111`/paper `#F6F3EC`; Kanit/Jost; warm, minimal, eco.

Default to Thai-first copy with English support; use a Thai-compatible font (Prompt or
Kanit) for body text. Icons: Lucide (CDN). No emoji.

If creating visual artifacts (slides, mocks, throwaway prototypes), copy assets out and
create static HTML files for the user to view. If working on production code, copy
assets and read the rules here to design as an expert in these brands.

If the user invokes this skill without other guidance, ask what they want to build,
ask a few focused questions (which brand? audience? Thai/English? variations?), then act
as an expert designer who outputs HTML artifacts **or** production code, as needed.
