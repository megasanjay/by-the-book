# By the Book

A small game for memorizing blackjack basic strategy. It's an installable PWA that works offline.

## Features

- **How to play**: a beginner's guide to blackjack. It covers card values, how a round works, hard vs soft hands, what each button does, why the dealer's card matters, ten rules of thumb, and a glossary.
- **Learn mode**: hands are dealt with the correct play already selected and the explanation open. Read it and press next. Nothing is scored.
- **Practice**: you get a two-card hand and the dealer's upcard and pick the play. Every answer explains why it's correct, gives a rule to remember, and has optional detail on your hand and the dealer's card. Hands you get wrong come up more often.
- **Hints**: before you answer, you can ask for a hint. It describes your hand and the dealer's card without giving the answer. Hands where you used a hint don't count toward your progress.
- **Chart**: the full strategy chart for your table rules, with a "how to read this" guide. Tap any cell for an explanation, or switch on quiz mode to hide the answers.
- **Timed quiz**: a 60-second review once you know the chart, with your mistakes listed at the end.
- **Rules**: 4-8 decks, with settings for H17/S17, double after split, and late surrender.
- **Keyboard**: `H` hit, `S` stand, `D` double, `P` split, `R` surrender, `Space` next hand.

This is an educational tool. Basic strategy keeps losses to a minimum, but it doesn't beat the casino.

Progress is stored in `localStorage`. There's no backend.

## Development

Requires [mise](https://mise.jdx.dev) (or Node 26 + pnpm 12).

```bash
mise install
pnpm install
pnpm dev
```

| Script         | What it does                        |
| -------------- | ----------------------------------- |
| `pnpm dev`     | Dev server at http://localhost:3000 |
| `pnpm build`   | Static build to `.output/public`    |
| `pnpm preview` | Serve the static build              |
| `pnpm lint`    | Lint with [oxlint](https://oxc.rs)  |
| `pnpm fmt`     | Format with [oxfmt](https://oxc.rs) |
| `pnpm check`   | Lint + format check                 |

The service worker is only built in production, so use `pnpm build && pnpm preview` to test install and offline behavior.

## Deploying

`pnpm build` produces a fully static site in `.output/public`. You can host it on any static host (Netlify, Cloudflare Pages, GitHub Pages, and so on).

## Strategy source

The strategy is the multi-deck basic strategy from the [Wizard of Odds](https://wizardofodds.com/games/blackjack/strategy/4-decks/), in `app/utils/strategy.ts`.

PWA icons are generated at build time from `public/logo.svg` (see `pwa-assets.config.ts`).
