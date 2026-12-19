# STRIKE ZONE

A Telegram Mini App / browser prototype for a landscape, realistic-style 3D FPS concept.

## Current prototype
- Three.js 3D urban blockout for the first map: **CITY WAR**
- Tactical landing screen and three selectable mode cards
- Responsive layout for mobile and desktop
- Telegram Web App SDK detection and basic setup
- Vite development and production build

## Run locally
```bash
npm install
npm run dev
```

Create a production build:
```bash
npm run build
```
The output is generated in `dist/`.

## Deploy
Deploy as a static site on Render or another HTTPS static host:
- Build command: `npm install && npm run build`
- Publish directory: `dist`

Then set the hosted HTTPS URL as the Telegram bot's Mini App URL.

## Important
This is an early visual prototype, not a playable multiplayer shooter yet. It does not currently include player movement, weapons, damage, bots, accounts, matchmaking, or authoritative multiplayer servers. Those systems should be added in separate milestones, with server-side validation for competitive matches.

## Asset licensing
Use only models, textures, animations, and audio whose licenses explicitly allow the intended use. Keep attribution and license files in `public/assets/licenses/` when required. Do not copy paid or restricted game assets.
