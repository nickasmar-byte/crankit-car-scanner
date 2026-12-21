# CrankIt! — Real-Time Vehicle & Landmark Scanner

A mobile-first, live-camera vehicle and landmark scanner designed in a **Samsung One UI 8.5 Liquid Glass × Vice Sunset** aesthetic. Point your phone camera at real cars or nearby landmarks to get live market valuations, performance telemetry, opt-in geo-tagging, shareable Collector Cards, and USA Brand Mastery achievements.

**Live App:** https://crankit.cloud.run

## Features
- **Live Camera Vehicle Appraisal:** Point your rear camera at real cars for instant make/model/year/trim identification, estimated US market valuation, performance bars, and street telemetry (powered by Gemini Vision).
- **Opt-In Landmark Proximity Radar:** Detect nearby real-world historical landmarks and tourist attractions via Google Maps Platform Places API (New) with One UI Now Bar and Web Push `"Nearby Scan Detected"` alerts.
- **Opt-In Scan Geo-Tagging:** Stamp where each vehicle scan took place (`Spotted at ...` with a Map link) directly on its stats readout and Cloud Garage card.
- **USA Brand Mastery & Long-Press Checklists:** Track USA model lineups across 33 brands, view an integrated checklist by long-pressing any car in **My Garage**, and unlock mastery trophies.
- **Shareable Collector Cards:** Render a 1080×1350 Vice Sunset Collector Card PNG from any vehicle readout for native mobile sharing or download.
- **Cloud Garage:** Google Sign-In + Firestore persistence with owner-only security rules (`firestore.rules`).

## Local Development

```bash
npm install
npm run build
npm start
```

### Environment Variables (Local `.env`, never committed)
- `GOOGLE_MAPS_API_KEY` — Google Maps Platform key restricted to Places API (New) for Landmark Radar.
- `GEMINI_API_KEY` — Optional server-side Gemini API key (users can also enter their own key in Vision Settings).
