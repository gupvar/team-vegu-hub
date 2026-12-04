# Installing Team VeGu Mobile on Your Motorola Android Phone

You have **three easy ways** to put Team VeGu Mobile on your Motorola phone — all using your **exact same Login ID & Password** (`parents` / `vegu2026`, `aba` / `aba2026`, or whatever you customize in Parent Admin).

---

## Option 1 (Fastest — 10 Seconds, No APK Needed): Install via Chrome (PWA)

1. Push `team-vegu-hub` to GitHub (Vercel deploys automatically).
2. On your **Motorola phone**, open **Google Chrome** and go to:
   `https://<your-vercel-domain>/mobile`
3. Tap the **⋮ menu** (top-right in Chrome) → tap **Add to Home screen** → **Install app**.
4. A real **Team VeGu** icon appears on your home screen, opens full-screen without a browser bar, and uses your Motorola camera & camcorder directly!

---

## Option 2 (Real `.apk` File — No Android Studio Needed!): 1-Click Cloud Build via GitHub Actions

This repo includes `.github/workflows/build-android-apk.yml`, which automatically builds a real `TeamVeGu-Hub.apk` on GitHub's cloud servers:

1. Push your `team-vegu-hub` changes to GitHub (`git push` or VS Code **Sync Changes**).
2. Open `https://github.com/gupvar/team-vegu-hub` → click the **Actions** tab.
3. Click **Build Team VeGu Android APK** (or click **Run workflow**).
4. Wait ~2–3 minutes for the green checkmark ✅, then scroll to **Artifacts** and download **`TeamVeGu-Hub-Android-APK`** (unzip it to get `TeamVeGu-Hub.apk`).
5. **Put `TeamVeGu-Hub.apk` on your Motorola phone**:
   - **Easiest:** Open GitHub Actions right in Chrome on your Motorola phone and download the zip, extract in Motorola **Files**, and tap `TeamVeGu-Hub.apk`!
   - **Or via USB / Google Drive:** Copy `TeamVeGu-Hub.apk` to your phone's `Downloads` folder (via USB cable or Google Drive) and tap it in the **Files** app.
6. **Allow installing APK on Motorola (one-time prompt):**
   - Android will say *"For your security, your phone currently isn't allowed to install unknown apps from this source."*
   - Tap **Settings** → toggle ON **Allow from this source** (for Files or Chrome) → press **Back** → tap **Install**.
7. Open **Team VeGu Hub**, verify your **Hub Server URL** (`https://<your-vercel-domain>`) at the bottom of the login card, and sign in with `parents` / `vegu2026` (or `aba` / `aba2026`)!

---

## Option 3 (Local Build on Windows with Android Studio)

If you ever want to build or USB-install directly from your PC:

1. Install **Android Studio** (includes JDK 17 + Android SDK).
2. In PowerShell inside `team-vegu-hub\android-app`:
   ```powershell
   npm install
   npm run cap:sync
   npm run android
   ```
3. In Android Studio:
   - Click **Build → Build Bundle(s) / APK(s) → Build APK(s)** to create `app-debug.apk`, OR
   - Connect your Motorola phone via USB (with **Settings → About phone → tap Build number 7 times → Developer options → USB debugging ON**) and press **▶ Run** to install directly!

---

## Tip for Full Cloud Video Streaming Across Devices

- **Photos** sync automatically across every phone & computer via `/api/sync`.
- **Videos** are always saved full-resolution in your phone's local vault (and their thumbnail + notes sync to the Hub immediately).
- To enable automatic **cloud video streaming** so ABA therapists & the Desktop Hub can play uploaded videos directly:
  1. In your Vercel project → **Storage → Create Database → Blob** (free tier).
  2. Connect it to your project (this sets `BLOB_READ_WRITE_TOKEN` automatically) and redeploy!
