# IDEA-ONE UI Direction

## Design concept

Create a calm, premium study workspace with a warm coffeehouse atmosphere:

- **Mood:** focused, cozy, intelligent, tactile
- **Visual language:** editorial typography, soft paper surfaces, espresso contrast, subtle grain
- **Interaction language:** smooth transitions, gentle elevation, deliberate hover states
- **Avoid:** overly bright neon colors, excessive glassmorphism, noisy animation, crowded dashboards

The interface should feel like a beautifully designed study journal rather than a generic productivity app.

## Color system

Use warm neutrals as the foundation and reserve accent colors for actions and progress.

| Token | Hex | Use |
|---|---|---|
| Espresso | `#2D211B` | Main text, navigation, strong contrast |
| Dark roast | `#4A352A` | Headings, active controls |
| Coffee | `#78543D` | Primary accent and links |
| Caramel | `#B98255` | Highlights, progress, hover accents |
| Oat | `#E9DDCC` | Borders, muted surfaces |
| Cream | `#F6F0E7` | Main page background |
| Paper | `#FFFDF8` | Cards and content panels |
| Sage | `#75816B` | Success and completed states |
| Terracotta | `#B96D52` | Warnings and destructive actions |

Use a light cream background with paper cards. Keep borders low-contrast and use shadows sparingly.

## Typography

Use a two-font system:

- **Display/headings:** `Fraunces`, `Cormorant Garamond`, or another expressive serif
- **Interface/body:** `Manrope`, `DM Sans`, or `Inter`

Recommended hierarchy:

- Page title: large serif, tight line-height
- Section heading: serif or semibold sans
- Body and controls: clean sans-serif
- Metadata: uppercase sans-serif with letter spacing

Do not use the display font for long paragraphs, buttons, or dense task data.

## Layout direction

### App shell

- Replace the heavy dashboard feeling with a warm, spacious workspace.
- Keep the sidebar narrow and quiet.
- Use a sticky top bar with the current workspace title, date, theme switcher, and profile action.
- On mobile, collapse navigation into a slide-over panel.

### Dashboard

Use an editorial dashboard composition:

1. A welcoming hero panel with the current date and a short focus prompt.
2. Focus metrics in compact paper cards.
3. A large primary workspace card for the selected tool.
4. A smaller right rail for today’s schedule, streak, or quick actions.

Use asymmetric card sizes instead of a uniform grid wherever the content allows it.

### Tool pages

Each tool should have:

- A clear page heading and one-sentence description.
- One visually dominant primary action.
- Consistent paper-card surfaces.
- Empty states that feel intentional and helpful.
- Compact filters and secondary actions.

## Motion system

Motion should communicate hierarchy and state, not decorate every element.

### Page transitions

- Fade and slide content upward by 12–20px on entry.
- Stagger cards by 40–70ms.
- Keep transitions between 250ms and 500ms.
- Use a soft ease-out curve for entering content.

### Hover states

- Lift interactive cards by 2–4px.
- Increase shadow softly rather than using a strong glow.
- Shift accent colors toward caramel.
- Scale images to `1.02`–`1.04` on image-card hover.

### Focus timer

- Animate progress smoothly rather than jumping between values.
- Use a subtle breathing pulse while the timer is active.
- Show completion with a short warm highlight and reduced-motion-safe fallback.

### Navigation

- Animate the active indicator with a shared layout transition.
- Use a short slide/fade transition for the mobile menu.
- Keep navigation motion under 300ms.

### Reduced motion

Respect `prefers-reduced-motion`. Disable parallax, cursor effects, large transforms,
and looping decorative animations when the preference is enabled.

## Surface and component style

### Cards

- Background: `Paper`
- Border: `Oat` at low opacity
- Radius: medium, approximately 16–22px
- Shadow: soft and diffuse
- Padding: generous on primary cards, compact on data cards

### Buttons

- Primary: espresso background with cream text
- Secondary: transparent cream/oat border
- Accent: coffee or caramel for focused actions
- Use clear pressed and keyboard-focus states

### Inputs

- Warm paper background
- Espresso text
- Oat border
- Coffee focus ring
- Helpful labels above fields rather than placeholder-only instructions

### Empty states

Use a short illustration, calm message, and one direct action. Avoid technical
database/API language in user-facing empty states.

## Suggested visual details

- Very subtle paper grain overlay at low opacity.
- Small coffee-bean or line-art motifs only in decorative areas.
- Soft radial background gradients behind hero sections.
- Thin divider rules inspired by editorial print layouts.
- Small uppercase labels for dates, categories, and status.
- Rounded progress bars with caramel fill and cream tracks.

## Accessibility requirements

- Maintain readable contrast between espresso text and cream surfaces.
- Never communicate status through color alone.
- Add visible keyboard focus styles.
- Keep all motion optional through reduced-motion support.
- Ensure buttons and controls have descriptive accessible names.
- Preserve usable layouts at 200% browser zoom.

## Implementation map for the current frontend

| Existing area | Recommended update |
|---|---|
| `src/index.css` | Add the coffee palette, typography, surfaces, shadows, and motion utilities |
| `src/components/layout/AppLayout.jsx` | Establish the warm shell, top bar, and page transition boundary |
| `src/components/layout/Sidebar.jsx` | Simplify navigation and add an animated active indicator |
| `src/components/layout/ContentPanel.jsx` | Use paper surfaces, editorial spacing, and responsive card composition |
| `src/components/layout/ThemeSwitcher.jsx` | Keep theme switching but style it as a compact paper control |
| `src/components/metrics/MetricsPanel.jsx` | Convert metrics into compact editorial cards with animated values |
| `src/components/metrics/FocusTimer.jsx` | Add calm progress motion and an active-session breathing state |
| `src/components/tools/*.jsx` | Normalize headings, cards, buttons, inputs, empty states, and hover behavior |
| `src/context/ThemeContext.jsx` | Preserve theme support while moving the default theme toward cream/espresso |

## Reference inspiration

These references are for visual study and interaction ideas, not for copying
their code or content:

- [CoffeeCraft](https://github.com/Snehil-70/Coffee_Shop) — warm beige palette and Framer Motion
- [Lumovix Coffee](https://github.com/lumovixsolution/CoffeeShop) — sticky frosted header and micro-interactions
- [Beanro](https://github.com/pratikshajadhav08/coffee-shop) — editorial layout, scroll reveals, cursor glow, and magnetic buttons
- [Coffee Cafe UI](https://github.com/Sawmika/coffee) — reusable React sections and animated content structure
- [Cozy Cup Café](https://github.com/mbsira/Cafe-website) — serif/sans pairing and editorial spacing
- [Animated Portfolio UI](https://github.com/Upnit-b/Portfolio-Website) — page transitions, sliders, and interaction patterns

## Recommended implementation order

1. Establish the color and typography tokens.
2. Rework the app shell and sidebar.
3. Add page-entry and card stagger transitions.
4. Restyle the dashboard metrics and focus timer.
5. Normalize tool cards, controls, and empty states.
6. Add subtle grain and decorative details last.
7. Test responsive layouts, keyboard navigation, and reduced motion.
