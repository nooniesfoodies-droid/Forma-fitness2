# Forma — Personal Fitness, Nutrition & Weight-Loss PWA

A zero-cost, offline-first Progressive Web App built with React, TypeScript, Vite, and IndexedDB. All personal data, meals, workouts, measurements, and compressed progress photos stay privately on your device.

## Features

- **100% Local & Offline-First**: Uses IndexedDB for persistent storage and a Workbox Service Worker so the app runs offline after its first load.
- **Nutrition & Open Food Facts**: Search packaged foods or look up barcodes via the free Open Food Facts API, browse the offline whole-food reference library, attach compressed meal photos, and edit every calorie/macro value before saving.
- **Interactive Workout Mode**: 7-day resistance + cardio split tailored to dumbbells (2–20 kg), kettlebells (10/15 kg), barbell, EZ bar, benches, stability ball, wall bars, pull-up bar, stationary bike, and treadmill—with consistent female anatomical illustrations, progressive overload cues, and a pause/resume rest timer.
- **Hydration, Steps, Weigh-ins, Measurements & Progress Photos**: All sections share live data with automatic JSON backup export/import.

## Free GitHub Pages Deployment

1. **Export / Download Source**: Download the project ZIP or push this repository to a free GitHub account (e.g. `https://github.com/<username>/forma-fitness`).
2. **Build Locally or via GitHub Actions**:
   - **Option A — Automated GitHub Actions (Recommended)**:
     Uses `.github/workflows/deploy.yml` with Bun and `bun.lock`. In your GitHub repository go to **Settings → Pages → Build and deployment → Source: GitHub Actions**. Every push to `main` installs dependencies with `bun install --frozen-lockfile`, builds `dist/`, and publishes to `https://<username>.github.io/<repo>/` for free.
   - **Option B — Manual `gh-pages` branch**:
     ```bash
     bun install --frozen-lockfile
     bun run build
     # Push the dist/ folder to your gh-pages branch
     ```
3. **Install on iPhone**:
   Open your GitHub Pages URL in **Safari on iPhone**, tap **Share**, and tap **Add to Home Screen**. Because `vite.config.ts` uses `base: './'`, relative icons, and `vite-plugin-pwa`, it works seamlessly on GitHub Pages subdirectories and offline!
