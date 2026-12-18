# 2-Minute Go-Live Guide (100% Static GitHub Pages + Built-In Local/Codespaces Studio)

Your live portfolio on GitHub Pages is **100% static** — zero Firebase accounts, zero API keys, zero live login endpoints, and **\$0/month forever**.

---

## Step 1: Create Your GitHub Pages Repository
1. On GitHub, create a **public** repository named **`<your-username>.github.io`** (e.g., `benliew.github.io`).
2. Push this `portfolio/` folder to the `main` branch:
   ```bash
   cd /usr/local/google/home/benjaminliew/personal-projs/portfolio
   git init -b main
   git add .
   git commit -m "Initial portfolio"
   git remote add origin https://github.com/<your-username>/<your-username>.github.io.git
   git push -u origin main
   ```
3. In your GitHub repo: **Settings → Pages → Build and deployment → Source**, select **GitHub Actions**.
4. Add `https://<your-username>.github.io` to your **GitHub Profile → Website** field so visitors can open your portfolio straight from your GitHub profile.

---

## Step 2: Drop In Your Handcrafted Resume PDF
Replace `public/resume.pdf` with your real resume PDF (or point to a hosted PDF link inside **Studio Mode → Edit Profile & Resume**).

---

## Step 3: How You Update Your Portfolio Anytime (No Code Editing Needed!)
- **On your computer:** Run `npm run dev` and open `http://127.0.0.1:5173`.
- **From any browser (no local setup):** Open your repo on GitHub → click **Code → Codespaces → Create codespace on main** (60 free hrs/mo) → run `npm run dev`.

In **Local Studio Mode**, you get the full visual editor right on your live layout:
- **Edit Profile & Resume**, add **Work / Study**, sync **GitHub Repos**, drag cards/tabs to **reorder**, write new **Blog / Recipe / Game** posts in the Notion-style **Modular Block Builder**, and drop photos straight into `public/assets/`.
- Click the **eye icon** on any card, section, map, or tab to grey it out (hidden from visitors).
- Every change **auto-saves to disk** in two files:
  - `public/content.json` — contains **only visible/published items** (committed to Git).
  - `.studio-drafts.json` — keeps your greyed-out drafts & hidden items (**gitignored**, never pushed to your public GitHub repo!).
- Click **Visitor Preview** (top-right) to inspect the exact live public view, then publish in one command:
  ```bash
  git add public/
  git commit -m "Update portfolio content"
  git push
  ```
GitHub Actions runs your unit tests, builds `dist/`, and updates `https://<your-username>.github.io` in ~30 seconds!
