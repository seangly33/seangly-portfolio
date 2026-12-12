# SEANGLY.EXE — Full-Stack Interactive Portfolio

Production-structured full-stack portfolio built with clean separation between **`frontend/`**, **`backend/`**, and **`tests/`**.

## Project Architecture

```text
portfolio/
├── frontend/                       # Client-Side 120fps Web Application
│   ├── index.html                  # Main entry page, HUD & modals
│   ├── config/
│   │   └── portfolio.config.js     # <-- EDIT HERE IN VS CODE (profile, skills, chapters, projects, NPCs)
│   ├── assets/                     # Portrait, favicon, 5 campus photos
│   └── src/
│       ├── css/game.css            # Responsive styles (Desktop, Tablet, Mobile)
│       └── js/
│           ├── api.js              # Frontend API client (/api/* + FormSubmit fallback)
│           ├── sfx.js              # Traditional Khmer Pinpeat & Chapei Web Audio synthesizer
│           ├── pixelWorld.js       # 120fps 16-bit Canvas engine
│           └── game.js             # Game loop, touch controls & UI controller
│
├── backend/                        # Modular Zero-Dependency Node.js Backend
│   ├── server.js                   # HTTP server entry point & graceful shutdown
│   ├── config/env.js               # Environment variables & path configuration
│   ├── middleware/
│   │   ├── security.js             # CSP, HTTP security headers, input sanitization & auth
│   │   └── rateLimit.js            # Per-IP sliding-window rate limiter
│   ├── routes/apiRouter.js         # REST API router (/api/health, /api/culture, /api/messages)
│   ├── controllers/
│   │   ├── healthController.js     # GET /api/health
│   │   ├── cultureController.js    # GET /api/culture & /api/culture/daily
│   │   └── messageController.js    # GET / POST / DELETE /api/messages
│   ├── services/
│   │   ├── messageStore.js         # JSON persistence layer
│   │   └── staticService.js        # Hardened static file server for frontend/
│   └── data/messages.json          # Local message storage (gitignored)
│
├── tests/server.test.js            # Automated full-stack & security integration tests
├── api/                            # Optional Vercel serverless functions
├── .env.example                    # Environment variable template
├── index.html                      # GitHub Pages root redirect -> ./frontend/
└── package.json                    # npm start | npm run dev | npm test
```

## Run & Test in VS Code

```bash
# Run the full-stack server (serves frontend/ + /api/* on http://127.0.0.1:4173)
npm start

# Run the automated backend & security test suite
npm test
```
