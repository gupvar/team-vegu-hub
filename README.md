# Team VeGu: Parents & ABA Hub (`team-vegu-hub`)

A multi-role, offline-capable and GitHub/Vercel-deployable care hub for **VeGu**, currently streamlined for **Parents (`VaGu`, `ShGu`)** and the **All Kids First ABA Team (`StMa`, `VyNg`, `WiCo`, `MaGa`)**, while keeping all **Speech, OT, ABA, and IEP** goals, research-driven strategies, and printable PDFs in one living platform.

---

## What’s New (Dec 3, 2026 Upgrade)

1. **Focused Parents + ABA Login System (with Toggleable Roles):**
   - Active by default on the login screen: **👨‍👩‍👦 Parents (`parents`)** and **🧩 All Kids First ABA (`aba`)**.
   - **Building Bridges SLP/OT (`clinic`)** and **District IEP (`iep`)** remain ready to enable with one toggle inside **🔐 Parent Admin & API Keys**, while all Speech, OT, ABA, and IEP goals stay visible in the 16-week plan and trial history.
2. **✨ Google Gemini AI Worksheet Creator Framework (`/api/generate-worksheet`):**
   - Parents and ABA therapists can type any custom target (e.g., *"3D Dinosaur-to-2D Card JASPER Play Map"* or *"5-Trial Color-in-the-Lines Car Garage"*) and generate a printable, high-contrast VeGu-tailored worksheet with custom inline SVG illustrations, Bedrock print-track dots, 3–5 word adult scripts, sensory primes, and joint-attention prompts.
   - Works in **🚀 Research-Driven Mode** (NLA Gestalts, JASPER 3D→2D, Bedrock VSD, SCERTS, Functional Praxis) or **🏛️ Traditional Mode** (Structured DTT Array-of-3).
   - Includes a **Persistent Saved Worksheet History Library** (reload, re-print, delete, or email to the team) plus a smart offline builder fallback when no API key is configured.
3. **💬 Team Messaging, Persistent History & Email/Webhook Alerts (`/api/notify`):**
   - Direct Parents ↔ ABA messaging with tags (`Handoff`, `Win`, `Behavior / Trigger`, `New Worksheet`, `Question`).
   - Automated email delivery via **Resend** (`RESEND_API_KEY`) and/or **Slack / Google Chat / Teams / Discord / Zapier webhooks** (`NOTIFY_WEBHOOK_URL`), plus 1-click **📧 Open in Email App (`mailto:`)** and **📋 Copy**.
   - Filterable **Session & Trial History Log** (ABA, Speech, OT, IEP) with **Export CSV** and full JSON Backup Export/Import.
4. **Dec 3, 2026 Snapshot Backup:**
   - Pre-upgrade snapshot archived at `../backups/Dec_03_2026_Backup/` and tagged in Git as `backup-2026-12-03`.

---

## Included Printable Full-Color PDFs & Deck
1. **`Vedant_Research_Driven_Play_And_VSD_Pack.pdf` (6 Pages)** — NLA Gestalt Strips with Print Dots, JASPER 3D-to-2D Play Map, Kitchen Visual Scene Display, 3-Pit-Stop Cutting Road, SCERTS Log.
2. **`Vedant_16Week_Speech_ABA_Master_Plan.pdf` (4 Pages)** — Living 16-Week Integrated Speech & ABA Roadmap.
3. **`Vedant_ABA_Focused_Worksheets.pdf` (6 Pages)** — Built from actual `11/23` (`VyNg`), `11/24` (`WiCo`), and `11/25` (`MaGa`) ABA sessions.
4. **`Vedant_4Week_Speech_Plan_Worksheets.pdf` (6 Pages)** — 4-Week Parent-Led Home Speech & Language Curriculum.
5. **`Vedant_Module0_Baseline_Worksheets.pdf` (6 Pages)** — IEP Module 0 Baseline Probes, First–Then Board, Coping Menu, 25 Vocabulary Cards, Pre-Writing Mat, 6-Step Bathroom Routine.
6. **`Vedant_Provider_Progress_Report_Sample.pdf` (2 Pages)** — 3-RBT Clinical Analytics & Integrated ABA/IEP Matrix.
7. **`Team_Vedant_Partnership_Deck.html` (16 Slides)** — Team alignment presentation deck.

---

## Vercel Environment Variables (Safe Key Setup — Never Commit Keys to GitHub)

In your **Vercel Project → Settings → Environment Variables**, add:

| Variable | Required? | Purpose |
|---|---|---|
| `GEMINI_API_KEY` | Recommended | Enables server-side **Google Gemini AI Worksheet Creation** via `/api/generate-worksheet` (default model: `gemini-3.5-flash-lite`, with automatic fallback to `gemini-3-flash-preview`). |
| `GEMINI_MODEL` | Optional | Override default Gemini model (e.g., `gemini-3.5-flash-lite` or `gemini-3-flash-preview`). |
| `RESEND_API_KEY` | Optional | Enables automatic email alerts via `/api/notify` using [Resend](https://resend.com). |
| `RESEND_FROM_EMAIL` | Optional | Custom sender address for Resend (defaults to `Team VeGu Hub <onboarding@resend.dev>`). |
| `NOTIFY_WEBHOOK_URL` | Optional | Automatically posts team messages/worksheet alerts to Slack, Google Chat, Discord, Teams, or Zapier. |
| `KV_REST_API_URL` & `KV_REST_API_TOKEN` | Optional | Connected automatically via Vercel **Storage → Upstash Redis / Vercel KV** so logins, history, messages, and saved worksheets sync permanently across devices via `/api/sync`. |

> **Local / Quick Testing without Vercel Env Vars:** Parents can also paste a Google Gemini API key locally inside **🔐 Parent Admin & API Keys**. It is saved only in that browser's `localStorage` and is never written to GitHub.

---

## Deploying Updates (VS Code → GitHub → Vercel)
1. Open the `team-vegu-hub` folder in **VS Code**.
2. Open the **Source Control** panel (`Ctrl+Shift+G`).
3. Click **Sync Changes** (or **Push**) to push `main` to GitHub — Vercel automatically builds and deploys the updated site and `/api/*` serverless functions.

### Running Offline Locally
Double-click `index.html` in any browser, or run:
```bash
npx serve .
```
