# Forma — Personal Fitness, Nutrition & Weight-Loss PWA

A zero-cost, offline-first Progressive Web App built with React, TypeScript, Vite, and IndexedDB. All personal data, meals, workouts, measurements, and compressed progress photos stay privately on your device.

## Features

- **100% Local & Offline-First**: Uses IndexedDB for persistent storage and a Workbox Service Worker so the app runs offline after its first load.
- **Nutrition & Open Food Facts**: Search packaged foods or look up barcodes via the free Open Food Facts API, browse the offline whole-food reference library, attach compressed meal photos, and edit every calorie/macro value before saving.
- **Interactive Workout Mode**: 7-day resistance + cardio split tailored to dumbbells (2–20 kg), kettlebells (10/15 kg), barbell, EZ bar, benches, stability ball, wall bars, pull-up bar, stationary bike, and treadmill—with consistent female anatomical illustrations, progressive overload cues, and a pause/resume rest timer.
- **Hydration, Steps, Weigh-ins, Measurements & Progress Photos**: All sections share live data with automatic JSON backup export/import.

## Free Cloudflare Deployment (private repo)

The app is hosted on Cloudflare Workers using `wrangler.jsonc`, which serves the built `dist/` folder.

1. In the Cloudflare dashboard go to **Workers & Pages → Create → Import a repository** and pick `Forma-fitness2`.
2. Use these settings:
   - **Build command:** `bun install --frozen-lockfile && bun run build`
   - **Deploy command:** `npx wrangler deploy`
3. Every push to `main` then rebuilds and redeploys automatically, at `https://forma-fitness2.<your-subdomain>.workers.dev`.

## Install on iPhone

Open the app's URL in **Safari**, tap **Share**, then **Add to Home Screen**. It works offline after the first load.
