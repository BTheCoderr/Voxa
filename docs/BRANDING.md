# Voxa branding

Voxa is a calm, premium place to rehearse a real conversation. Campaign line: **Practice before it matters.**

## Colors

Tokens live in `constants/theme.ts`. Everything is derived from five approved colors.

| Name | Hex | Use |
|---|---|---|
| Deep Plum | `#301938` | Text, immersive screens, today's practice card |
| Warm Ivory | `#FFFAF1` | Default canvas |
| Apricot | `#FFAB72` | Primary action, always with plum text |
| Soft Lavender | `#EFD9EC` | Selected states and badges; a lighter tint is used for cards |
| Rich Grape | `#702C86` | Links and accents on ivory |

No navy, cyan or teal. Plum is reserved for welcome, live voice and the practice card.
Use `<GradientBackground tone="plum">` or `<GlassPanel tone="plum">` (or `"lavender"` for selected surfaces) and text
picks readable colors by itself.

### Dark mode

iOS follows the system setting: `#210F26` canvas, `#412344` panels, ivory text and lavender secondary text.
Apricot actions and lavender selections do not change. `adaptiveColor()` in `constants/adaptiveColor.ts` returns a native
dynamic color, so never do string math on a `palette` value. Android stays light.

## Logo and icon

Direction A, the folded V. Vector masters are in `docs/branding/`.

| File | Role |
|---|---|
| `assets/images/icon.png` | App icon, 1024 square, no transparency, plum `#320837` from the original artwork |
| `assets/images/icon-deep-plum.png` | Same icon on the palette plum `#301938` |
| `assets/images/adaptive-icon.png` | Android foreground, transparent |
| `assets/images/splash-icon.png` | Launch mark, transparent, shown 160 pt wide on `#301938` |
| `assets/images/brand/` | In-app lockups and waveform |

To switch the icon to the palette plum, set `expo.icon` to `./assets/images/icon-deep-plum.png` and
`expo.android.adaptiveIcon.backgroundColor` to `#301938` in `app.json`.

## Type

System font in the app (San Francisco on iOS). The wordmark is Figtree Bold (SIL Open Font License), outlined in the artwork.
