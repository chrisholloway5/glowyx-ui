# Glowyx UI visual direction

**Status:** chosen by the owner on 2026-12-22: **Signal's colours with Bloom's corners**.

**In one sentence:** crisp cobalt on near-white paper, with coral and sun for the effects, set in generous rounded corners and pill-shaped buttons, so it is exact enough for tools and friendly enough for products.

## Where it came from

Milestone 0 showed the owner three directions, each in light and dark, with the same components drawn in each:

- **Polar:** teal on frost, with Unbounded and Instrument Sans and 12px corners.
- **Signal:** cobalt on near-white paper, with Archivo Expanded and Archivo and 4px corners.
- **Bloom:** violet on lilac, with Gabarito and Onest, 16px corners and pill buttons.

The owner took Signal's colours and Bloom's corners. Everything this sentence does not name comes from Signal, the base of the mix: its type and its shadows.

## Colours

Every token from the spec's theming section, in OKLCH. Task 3 copies these into `packages/ui/src/styles/tokens.css` exactly: light mode goes in `:root`, and dark mode in `.dark`.

| Token | Light (`:root`) | Dark (`.dark`) |
| --- | --- | --- |
| `background` | `oklch(0.99 0.003 260)` | `oklch(0.15 0.01 265)` |
| `foreground` | `oklch(0.18 0.02 265)` | `oklch(0.97 0.004 265)` |
| `card` | `oklch(1 0 0)` | `oklch(0.19 0.012 265)` |
| `card-foreground` | `oklch(0.18 0.02 265)` | `oklch(0.97 0.004 265)` |
| `popover` | `oklch(1 0 0)` | `oklch(0.21 0.012 265)` |
| `popover-foreground` | `oklch(0.18 0.02 265)` | `oklch(0.97 0.004 265)` |
| `primary` | `oklch(0.5 0.22 265)` | `oklch(0.7 0.16 265)` |
| `primary-foreground` | `oklch(0.99 0.004 265)` | `oklch(0.15 0.03 265)` |
| `secondary` | `oklch(0.95 0.01 265)` | `oklch(0.28 0.012 265)` |
| `secondary-foreground` | `oklch(0.18 0.02 265)` | `oklch(0.97 0.004 265)` |
| `muted` | `oklch(0.955 0.006 265)` | `oklch(0.27 0.01 265)` |
| `muted-foreground` | `oklch(0.47 0.02 265)` | `oklch(0.73 0.015 265)` |
| `accent` | `oklch(0.94 0.04 30)` | `oklch(0.3 0.06 30)` |
| `accent-foreground` | `oklch(0.42 0.14 30)` | `oklch(0.91 0.05 30)` |
| `destructive` | `oklch(0.53 0.21 27)` | `oklch(0.67 0.2 27)` |
| `destructive-foreground` | `oklch(0.99 0.004 27)` | `oklch(0.15 0.03 27)` |
| `border` | `oklch(0.9 0.008 265)` | `oklch(0.32 0.012 265)` |
| `input` | `oklch(0.65 0.015 265)` | `oklch(0.52 0.015 265)` |
| `ring` | `oklch(0.55 0.22 265)` | `oklch(0.7 0.16 265)` |
| `success` | `oklch(0.5 0.13 150)` | `oklch(0.75 0.15 150)` |
| `success-foreground` | `oklch(0.99 0.004 150)` | `oklch(0.18 0.04 150)` |
| `warning` | `oklch(0.84 0.16 85)` | `oklch(0.85 0.15 85)` |
| `warning-foreground` | `oklch(0.26 0.05 70)` | `oklch(0.24 0.05 70)` |
| `info` | `oklch(0.5 0.14 230)` | `oklch(0.73 0.12 230)` |
| `info-foreground` | `oklch(0.99 0.004 230)` | `oklch(0.17 0.03 230)` |
| `glow-1` | `oklch(0.58 0.22 265)` | `oklch(0.7 0.18 265)` |
| `glow-2` | `oklch(0.7 0.19 30)` | `oklch(0.76 0.16 30)` |
| `glow-3` | `oklch(0.87 0.16 95)` | `oklch(0.88 0.15 95)` |
| `glow-dark` | `0` | `1` |

`glow-dark` is a number, not a colour: the effects' strengths differ by mode, and read it (effects design, §4.8).

The three `glow-*` tokens are the effects' default colours: cobalt, coral and sun.

**Gradient text** uses only cobalt and coral, each mixed 70% with `foreground` in OKLab: #2b4fb0 and #af4d44 in light mode (7.2:1 and 5.2:1), and light pastels in dark mode (9.8:1 and 10.9:1). The sun glow cannot be both readable and yellow on near-white (it is 1.4:1 raw, and olive at 3.0:1 once mixed), so it stays a background colour. A test pins the 4.5:1 floor.

### Chart colours

Milestone 5 adds five chart tokens. They take shadcn's names, so a copied chart picks up a user's own chart colours.
- **Where they come from:** the first three are the brand's three glows, each deepened in light mode until it reaches 3:1 on white. Teal and plum make five.
- **Contrast:** each is at least 3:1 against card, background and popover, as WCAG 2.2's 1.4.11 asks of a chart's marks. The figures are WCAG contrast ratios, computed with culori as the contrast test computes them.

| Token | Light (`:root`) | Dark (`.dark`) | Light vs card / background / popover | Dark vs card / background / popover |
| --- | --- | --- | --- | --- |
| `chart-1` cobalt (= `primary`) | `oklch(0.5 0.22 265)` | `oklch(0.7 0.16 265)` | 6.38 / 6.20 / 6.38 | 6.78 / 7.23 / 6.51 |
| `chart-2` coral | `oklch(0.59 0.17 38)` | `oklch(0.72 0.15 38)` | 4.43 / 4.31 / 4.43 | 7.03 / 7.49 / 6.75 |
| `chart-3` sun | `oklch(0.65 0.13 82)` | `oklch(0.87 0.14 90)` | 3.28 / 3.19 / 3.28 | 12.44 / 13.25 / 11.93 |
| `chart-4` teal | `oklch(0.6 0.09 195)` | `oklch(0.8 0.1 190)` | 3.78 / 3.68 / 3.78 | 10.30 / 10.97 / 9.88 |
| `chart-5` plum | `oklch(0.42 0.14 330)` | `oklch(0.6 0.15 330)` | 9.14 / 8.88 / 9.14 | 4.33 / 4.61 / 4.16 |

How they are used:
- Chart colours are for marks, never for text, which stays `foreground` or `muted-foreground`.
- They only tell series apart, and never mean good or bad.
- No chart draws a mark on `muted`, because light `chart-3` is 2.88:1 there.
- Gridlines are `border`, and Donut's "Other" segment is `muted-foreground`.

## Shape

- **`--radius: 1rem`** (16px), in `:root` only. It is the same in both modes.
- The radius scale is made of multiples: `--radius-sm` is `radius × 0.75` (12px), `--radius-md` is `radius × 0.875` (14px), `--radius-lg` is `radius` (16px) and `--radius-xl` is `radius × 1.25` (20px). So a radius of 0 makes cards and dialogs as square as buttons and inputs. Radio buttons, avatars, status icons, scrollbar thumbs and chart points are round at every radius. The registry's theme sets the same four steps.
- **Buttons are pills.** Button's radius is `calc(var(--radius) * 4)`. That is a full pill at the default 1rem and at any radius from 0.375rem up, and it turns square at 0. So the radius token still controls buttons, which matters for users with their own theme and for the theme customiser.
- **Inputs** use `rounded-md` (14px).
- **Cards and dialogs** use `rounded-xl` (20px).
- Small chips, such as badges, are pills too.

## Shadows

The shadows are quiet. Surfaces are separated by a 1px `border` line first and by shadow second.

- **Card:** a 1px `border` edge plus `0 1px 2px` of `foreground` at 6%.
- **Dialog and popover:** `0 12px 32px` of `foreground` at 20%, over a backdrop of `foreground` at 22%. In dark mode both use black instead (shadow at 50%, backdrop at 60%). A near-white `foreground` veil would light the page up behind the dialog and flip its depth. Both are tokens, `--popup-shadow` and `--overlay`, so every dark value follows the tokens, however an app switches them. Their light values are `foreground` written out rather than read from `--foreground`, so that an app that brings a `foreground` of its own and no dark values for these two never gets the white veil.
- **Focus:** a 3px ring of `ring` at full strength, always visible (`focus-visible:ring-[3px] focus-visible:ring-ring`), never with an opacity modifier. Button adds `ring-offset-2 ring-offset-background` to keep the ring clear of its fill.
- **Invalid:** the `destructive` border plus a 3px ring of `destructive` at 25%.

## Form controls

- **Frames** look like Input: `rounded-md`, `border border-input`, `bg-background`, `shadow-xs` and `placeholder:text-muted-foreground`. They come in Button's three heights: `h-8`, `h-10` (the default) and `h-11`; Textarea is `min-h-20`. The text is 16px on a small screen and under a finger, so that iOS doesn't zoom in, and 13, 14 or 16px otherwise. The classes are in `lib/field-styles.ts`.
- **Read-only:** `bg-muted`, with full-strength text.
- **Focus:** a frame adds `border-ring` to the full-strength ring. A control drawn as a filled shape (Toggle, Checkbox, Radio, Switch, the Slider thumb) adds `ring-offset-2 ring-offset-background`, as Button does. A frame around a focused inner input uses `focus-within:`.
- **Disabled:** `cursor-not-allowed opacity-50`.
- **Invalid:** the `destructive` border plus a 3px ring of `destructive` at 25%. Error text is `text-destructive text-sm`.
- **Checked** (Checkbox, Radio, Switch): `bg-primary` and `border-primary`, with marks in `primary-foreground`.
- **Pressed** (Toggle): `border-primary bg-primary/10 text-foreground`.
- **Highlighted option** in a list: `bg-muted`, the hover colour of Button's ghost and outline variants, with a 1px inset ring of `input` (`inset-ring inset-ring-input`). `muted` is only 1.14:1 against `popover` in light and 1.18:1 in dark; the ring is 3.2:1 in both, and the highlight is the only sign of focus in a list. The arrow keys stop at disabled options too: there the ring is `foreground`, which the option's 50% opacity brings to 3.5:1 in light and 4.9:1 in dark.
- **Motion:** state transitions take 150 ms and respect reduced motion.
- **Overlays** (dialog, select and combobox popups) sit at `z-50`, so page chrome with a z-index cannot cover them.

## Type

- **Archivo** (SIL Open Font License), a variable font with width and weight axes, from Google Fonts.
  - **Display:** Archivo at width 125% (Archivo Expanded), weight 800, tracking -0.02em.
  - **Interface:** Archivo at width 100%, weights 400 to 600.
- The components do not ship a font. They inherit the page's font, so users keep their own. Archivo is for the docs site (loaded with `next/font/google`) and the social preview.

## Contrast

These are WCAG 2.2 contrast ratios computed from the OKLCH values above. Every text pair clears AA's 4.5:1 in both modes. The lowest is `destructive` on `muted`, a highlighted Delete item: 5.16:1 in light mode and 4.59:1 in dark mode. Task 3's contrast test checks these pairs.

| Text on surface | Light | Dark |
| --- | --- | --- |
| `foreground` on `background` | 18.29:1 | 18.04:1 |
| `card-foreground` on `card` | 18.82:1 | 16.93:1 |
| `popover-foreground` on `popover` | 18.82:1 | 16.25:1 |
| `primary-foreground` on `primary` | 6.20:1 | 7.23:1 |
| `secondary-foreground` on `secondary` | 16.26:1 | 13.38:1 |
| `muted-foreground` on `background` | 6.64:1 | 8.22:1 |
| `muted-foreground` on `muted` | 5.99:1 | 6.30:1 |
| `accent-foreground` on `accent` | 7.51:1 | 10.51:1 |
| `destructive-foreground` on `destructive` | 5.71:1 | 6.02:1 |
| `success-foreground` on `success` | 5.50:1 | 8.89:1 |
| `warning-foreground` on `warning` | 9.49:1 | 10.39:1 |
| `info-foreground` on `info` | 5.66:1 | 8.18:1 |
| `destructive` on `background` | 5.72:1 | 6.00:1 |
| `destructive` on `card` | 5.89:1 | 5.63:1 |
| `destructive` on `popover` | 5.89:1 | 5.40:1 |
| `muted-foreground` on `popover` | 6.83:1 | 7.41:1 |
| `popover-foreground` on `muted` | 16.50:1 | 13.82:1 |
| `destructive` on `muted` | 5.16:1 | 4.59:1 |

The fill of a highlighted option, `muted` on `popover`, is 1.14:1 in light mode and 1.18:1 in dark mode. The contrast test holds dark mode to at least the light figure, because a keyboard user finds their place by it.

