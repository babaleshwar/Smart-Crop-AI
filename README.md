# Smart Crop AI — AI-Based Smart Crop Recommendation System

A full-stack academic mini-project built with **React, TypeScript, Tailwind CSS, Express, and SQLite (`node:sqlite`)**, with graceful client-side fallback when run offline.

## Folder Structure

```
├── index.html
├── package.json
├── tsconfig.json
├── tsconfig.app.json
├── tsconfig.node.json
├── vite.config.ts
├── server/
│   ├── db.ts              # SQLite schema, sample seed data, and queries
│   ├── index.ts           # Express REST API (/api/health, /api/auth/*, /api/dashboard, /api/recommend, /api/analyses/:id, /api/crops)
│   └── test-engine.ts     # Automated test cases for recommendation rules & validation
└── src/
    ├── App.tsx
    ├── index.css
    ├── main.tsx
    ├── components/
    │   ├── Login.tsx
    │   ├── Sidebar.tsx
    │   ├── Dashboard.tsx
    │   ├── SoilForm.tsx
    │   ├── ResultCard.tsx
    │   └── CropCatalog.tsx
    ├── config/
    │   └── cropRules.ts   # Rule-based recommendation engine, presets, limits, & 16-crop catalog
    ├── services/
    │   └── api.ts         # Backend API client with sessionStorage offline fallback
    └── types/
        └── crop.ts
```

## Quick Start (VS Code)

```bash
npm install
npm run dev
```

- Frontend: `http://127.0.0.1:5173`
- Backend API: `http://127.0.0.1:3001`
- Demo Login: `admin` / `admin123` (demo login only, not secure)

## Test Commands

```bash
npm run test:engine
npm run build
```
