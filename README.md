# Pema Tsering · Software Portfolio

I build software for analysing data and solving practical problems. My background in biochemistry led me to programming through biological modelling and data analysis. This repository contains my React portfolio, the source for three featured projects, and write-ups on algorithms and scientific research.

[Live portfolio](https://pematsering.vercel.app/) · [LinkedIn](https://www.linkedin.com/in/pema-tsering-kcl/)

## Selected projects

- **[Payment Review](projects/payment-review/README.md)** · Python, Flask, PostgreSQL. A dashboard that uses SQL window functions to suggest recurring payments, flags amount changes, and saves review decisions. I validated the import against a workbook of 6,567 transactions and tested reimports and the review workflow. [Recurring-payment query](projects/payment-review/sql/recurring.sql)
- **[Wordle Assistant](projects/wordle-assistant/README.md)** · Python, JavaScript. A command-line solver and browser demo that narrow the answer list from each round of feedback, handle repeated letters, and suggest the next guess. [Browser solver](src/features/wordle/solver.js)
- **[YouTube Interface Clone](projects/youtube-clone/README.md)** · HTML, CSS. A guided frontend project with a responsive video grid, keyboard-accessible navigation, and a native search form that opens YouTube results. [Demo source](projects/youtube-clone/index.html)

![Payment Review dashboard showing recurring payments, payment history, and confirm and dismiss controls](public/projects_images/payment-review-recurring.png)

## The portfolio website

Built with React, React Router, Vite, and Tailwind CSS. The site includes an interactive Wordle terminal and FASTA analyser, a Codeforces profile with charts and worked solutions, and research summaries with downloadable PDFs. Light and dark themes, keyboard navigation, and reduced-motion controls are available across the portfolio.

## Run locally

Use Node.js 22.22 or later. From the repository root, run:

```sh
npm ci
npm run dev
```

Open the URL printed by Vite, usually `http://localhost:5173`. The build prepares the standalone HTML/CSS demo automatically. Payment Review runs separately with Flask and PostgreSQL. Its setup is in the [project README](projects/payment-review/README.md).

## Build and test

```sh
npm run build
npm run lint
npm run test:a11y
```

The Playwright suite runs axe scans and checks keyboard navigation, reflow and reduced motion in both themes. It uses fixtures for the Codeforces API. See the [accessibility audit](docs/accessibility.md) for browser setup, scope and manual checks.

## Find your files

| What to find | Location |
| --- | --- |
| Routes and page components | [`src/App.jsx`](src/App.jsx), [`src/pages/`](src/pages/) |
| Project, challenge and research write-ups | [`src/content/`](src/content/) |
| Shared layout, navigation and styling | [`src/components/`](src/components/), [`src/styles/global.css`](src/styles/global.css) |
| Interactive demos, Codeforces and preferences | [`src/features/`](src/features/) |
| Standalone project source | [`projects/`](projects/) |
| Browser and accessibility tests | [`tests/accessibility/`](tests/accessibility/) |

See the [architecture guide](docs/architecture.md) and [development guide](docs/development.md) for the repository structure, content editing and demo asset workflow.

## Deployment

The portfolio is deployed on Vercel with the Vite preset, `npm run build`, and the `dist` output directory. [`vercel.json`](vercel.json) routes direct page visits to the React application.
