# e-withme — page brief and style spec (taste-index method)

Built with the Taste Index playbook (github.com/admud/taste-index, CC0): brief → style spec → copy → build →
critique against the taste checklist.

## Brief
- **Audience:** self-taught developers working through freeCodeCamp.
- **One job:** open « Pour vous » and get a ranked list of lessons.
- **Core claim:** tell it what you want to learn and see the freeCodeCamp lessons that match, with the reason for each.
- **Proof:** 464 real freeCodeCamp blocks, 5 algorithms you can compare, and a live ranking in the hero.

## Score of the previous design (taste checklist)
Generic AI tells present: purple-to-pink gradient on dark, glowing borders everywhere, three identical step cards,
one sans-serif at similar sizes, decoration (aurora) instead of the product. Scroll-jacking (pinned horizontal section),
bouncy elastic motion. → 5 tells × −2: start again from the references.

## Style spec
- **Type:** display Inter Tight 600, −3% tracking, line-height 1.02; body Inter 400 17/1.6; numbers and scores JetBrains Mono.
  Scale 76 / 48 / 30 / 21 / 17 / 14 (fluid with clamp).
- **Colour:** paper #F4F3EF, surface #FFFFFF, ink #16161A, muted #5E5C57 (7:1 on paper), line #DEDBD3,
  dark band #16161A with text #F4F3EF. **One accent: ultramarine #2C3DF5**, only for the primary action, rank numbers,
  score bars and the active state. No gradients.
- **Spacing:** 8px base; sections 128px desktop / 72px mobile; content max 1200px; 12-column grid, left-aligned text.
- **Shape:** radius 14px for panels, 999px for buttons and chips; 1px borders, no glow, one soft shadow for floating UI only.
- **Imagery:** the product itself: the live ranking, the “parce que” chips and the comparison table, rendered in code. No stock, no 3D, no illustrations.
- **Motion:** fade-up 12px, 320ms ease-out, once, on scroll; count-up on key numbers; score bars grow 400ms. No scroll-jacking, no bounce, no custom cursor. Everything off with prefers-reduced-motion.
- **Section rhythm:** split hero with live demo → quiet proof row → steps beside a product snippet → full-bleed dark band with the comparison table → editorial methods table → closing CTA → dense footer.
- **Avoid:** gradients, glow, glassmorphism, emoji, coloured headings, centred body copy, identical card grids on the landing page, “supercharge/unlock/elevate”, more than one accent, decorative backgrounds.

## Exception : Explorer

À la demande d'ANWAR, la page Explorer (`#explorer`) suit les codes des plateformes vidéo : fond sombre, lumières en dégradé qui prennent la teinte de la certification survolée, affiches animées et parallaxe. Le reste du site garde les règles ci-dessus.
