# Indus Towers Africa — Passive Site Audit & Takeover Checksheet (with Gemini AI Photo Inspector)

A 100% client-side, zero-cost-to-host web application for passive telecom tower site takeover audits, CAPA management, PowerPoint/Excel/JSON reporting, and **Gemini API AI Photo Defect & Equipment Inspection**.

## Features
- **146-Item Passive Site Audit Checksheet** across 12 engineering sections (Site Identity, Solar, Electrification EB, Battery Bank, SMPS & Rectifiers, Power Panel, DG Set & Fuel, Boundary & Safety, Earthing & Lightning, Tower Structure, Power Cables, General & Active).
- **Gemini AI Photo Defect & Equipment Inspector** (`@google/genai` Interactions API using free-tier-eligible `gemini-4-hydrogen` / `gemini-3.5-flash-lite`):
  - **Row-Level Checksheet Photo Analysis:** Snap or upload a photo on any checksheet item to detect equipment, read meters/serial plates, draft `Auditor Observations`, and suggest `Pass` / `Defect` / `Fail` + `Recorded Value`.
  - **Site Photos & Panoramic Views AI Triage:** Analyze General, Defect, and 10 Mandatory Panoramic photos (individually or in batch) to identify defects and map findings.
  - **AI Executive Summary Drafter:** Synthesize audit findings into a handover summary narrative and urgent punch list.
- **Site Photos & Geotagging:** General site photos, defect photos, and 10 mandatory panoramic views with browser GPS tagging and automatic client-side image compression.
- **Summary & Handover Sign-Off Matrix:** Readiness scoring, takeover verdict, and 4-stakeholder digital signature capture.
- **Operations & CAPA Hub:** Multi-site fleet desk, CAPA & defect remediation register, multi-site checkpoint comparator, side-by-side site benchmark, category risk matrix, and auditor submissions.
- **Client-Side Exports (No Server Needed):** Single-site & Master Fleet `.pptx` (PowerPoint), `.xlsx` (Excel), Print/PDF, and `.json` backup/restore.

## Running Locally (Free)
```bash
npm install
npm run dev
```

## Free Gemini API Setup
1. Create a free API key at [Google AI Studio](https://aistudio.google.com/apikey).
2. Either:
   - Click **AI Settings** in the top bar of the app and paste your key (stored locally in your browser's `sessionStorage` or `localStorage`), **or**
   - Copy `.env.example` to `.env.local` and set `VITE_GEMINI_API_KEY=your_key`.
3. Default model is `gemini-4-hydrogen` (or switch to `gemini-3.5-flash-lite` / `gemini-3.1-flash-lite` in AI Settings) with `store: false` for stateless free-tier compatibility.

## Deploying to the Web Free of Cost
Build the static bundle (`dist/`):
```bash
npm run build
```
Because all audit state, exports (`.pptx` / `.xlsx`), and optional BYOK Gemini calls run in the browser, you can host `dist/` at **$0/month** on:
- **Cloudflare Pages / Workers Static Assets** (`npx wrangler pages deploy dist`)
- **Firebase Hosting** (Spark free tier)
- **Vercel** (Hobby free tier — `vercel.json` included)
- **Netlify** (Starter free tier — `netlify.toml` included)
- **GitHub Pages**
