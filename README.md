# SEANGLY.EXE — Soy Seangly Interactive Portfolio

A 120fps delta-time 16-bit side-scrolling Cambodia portfolio with a built-in zero-dependency Node.js backend (`server.js`), responsive desktop/tablet/mobile touch controls, and a single easy-to-edit config file for VS Code.

## Project Structure (Clean & VS Code Friendly)

```text
.
├── index.html                  # Main entry page + HUD + Skills/Case Modals
├── server.js                   # Node.js static server + /api/health & /api/messages API
├── package.json                # npm start / npm run dev scripts
├── vercel.json                 # Ready for 1-click Vercel static deployment
├── config/
│   └── portfolio.config.js     # <-- EDIT HERE IN VS CODE (profile, skills, chapters, NPCs, projects)
├── src/
│   ├── css/game.css            # Responsive styles (Desktop, Tablet, Mobile)
│   └── js/
│       ├── sfx.js              # 8-bit Web Audio sound effects
│       ├── pixelWorld.js       # 120fps Canvas world (pond, rain, NPCs, right-lane Scoopy, rental room)
│       └── game.js             # Delta-time game loop, touch controls & modal/API controller
├── assets/                     # Portrait, favicon, and 5 school/university photos
└── data/
    └── messages.json           # Saved visitor messages from POST /api/messages
```

## How to Edit in VS Code

1. Open this folder in VS Code.
2. Open `config/portfolio.config.js` to easily update:
   - `profile`: name, phones, email, GitHub URL
   - `skillShowcase`: skill bars and tags
   - `projects`: add or edit shipped software builds
   - `zones`: chapter titles & stories
   - `npcs`, `lattePickups`, and `accidents`

## Run Locally

```bash
npm start
```
Then open **http://127.0.0.1:4173** in any browser.

## Deploy Online (Vercel)

```bash
npx vercel --prod
```
