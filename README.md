# Forma — Personal Fitness, Nutrition & Weight-Loss PWA

A zero-cost, offline-first Progressive Web App built with React, TypeScript, Vite, and IndexedDB. All personal data, meals, workouts, measurements, and compressed progress photos stay privately on your device.

## Features

- **100% Local & Offline-First**: Uses IndexedDB for persistent storage and a Workbox Service Worker so the app runs offline after its first load.
- **Nutrition & Open Food Facts**: Search packaged foods or look up barcodes via the free Open Food Facts API, browse the offline whole-food reference library, attach compressed meal photos, and edit every calorie/macro value before saving.
- **Interactive Workout Mode**: 7-day resistance + cardio split tailored to dumbbells (2–20 kg), kettlebells (10/15 kg), barbell, EZ bar, benches, stability ball, wall bars, pull-up bar, stationary bike, and treadmill—with consistent female anatomical illustrations, progressive overload cues, and a pause/resume rest timer.
- **Hydration, Steps, Weigh-ins, Measurements & Progress Photos**: All sections share live data with automatic JSON backup export/import.

## Free GitHub Pages Deployment

Every push to `main` builds the app with Bun and publishes `dist/` to GitHub Pages via `.github/workflows/deploy.yml`, at `https://nooniesfoodies-droid.github.io/Forma-fitness2/`. If Pages is not yet switched on, go to **Settings → Pages → Build and deployment → Source: GitHub Actions**.

The Cloudflare Workers setup (`wrangler.jsonc`) also still works if the `workers.dev` address becomes reachable.

## Install on iPhone

Open the app's URL in **Safari**, tap **Share**, then **Add to Home Screen**. It works offline after the first load.
