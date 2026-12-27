---
"glowyx-ui": minor
---

Add 577 CSS variables, each of which changes one component and nothing else, such as `--glowyx-otp-field-size`, `--glowyx-kanban-card-pad` and `--glowyx-chart-frame-height`. [The list](https://glowyx-ui.com/docs/variables/) has them by component: 73 for forms, 56 for dates and times, 57 for showing data, 78 for media and AI, 62 for navigation and feedback, 9 for a page's layout, 18 for what opens over the page, 63 for charts, 41 for effects, 69 for shops, 35 for text, and 16 for nine others. With reduced motion, a longer `duration` changes nothing. Liquid Gauge now reads `--glowyx-liquid-gauge-size` from any element around it, too.
