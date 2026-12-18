# Personal Portfolio & Beyond Work Hub

An interactive, dual-world personal portfolio and modular personal blog built with **React 19 + TypeScript + Vite + Vanilla CSS**, hosted **100% statically on GitHub Pages (`<username>.github.io`)** with a built-in **Local / Codespaces Visual Studio** that saves directly to `public/content.json`.

## Highlights

- **Zero Backend, Zero Auth Attack Surface**: Production builds are pure static HTML/CSS/JS reading `public/content.json` — no third-party database, no login endpoints, and **\$0/month** forever.
- **Built-In Visual Studio (`npm run dev` or GitHub Codespaces)**:
  - **Notion-Style Modular Block Builder** with split-pane live preview, 8 drag-reorderable block types (`Heading`, `Text`, `Image`, `Code`, `Interactive Checklist`, `Rating`, `Specs Grid`, `Callout`), 1-click starter presets (`Recipe`, `Game Log`, `Project Case Study`), and drag-and-drop WebP compression saving directly into `public/assets/`.
  - **In-Place Eye Toggles & Drag-to-Reorder** across Work, Study, GitHub Repos, Blog Posts, Beyond Work Posts, and Custom Tabs.
  - **Private Local Drafts**: Greyed-out/hidden items stay in gitignored `.studio-drafts.json` and are automatically stripped from `public/content.json` before `git push`.
- **Two-World Switcher (`Portfolio` ↔ `Beyond Work`)**: Obsidian Studio Bento dark-first showcase (Ice Cyan / Emerald) smoothly morphing to a warm editorial palette (Amber / Terracotta) for **Cooking Recipes**, **Games**, **Other Projects**, and unlimited custom tabs, plus a full Light Mode toggle.
- **Global Skill Lens + Embedded Interactive SVG Expertise Map**: Selecting expertise tags (`AI`, `Python`, `Cloud`, etc.) simultaneously filters Work Experience, Degrees/Study, GitHub Repos, and Posts with shareable `?tags=AI,Python` URLs.

## Local Studio & Development

```bash
npm install
npm run dev       # Opens Local Visual Studio (auto-saves to public/content.json)
npm test          # Runs Vitest unit test suite
npm run typecheck # Runs TypeScript strict check
npm run build     # Produces pure static dist/ bundle for GitHub Pages
```

See [SETUP_GUIDE.md](./SETUP_GUIDE.md) for the 2-minute GitHub Pages go-live checklist.
