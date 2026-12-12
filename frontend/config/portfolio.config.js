/* ============================================================================
   SEANGLY.EXE — EASY-TO-EDIT PORTFOLIO CONFIGURATION (VS CODE READY)
   ----------------------------------------------------------------------------
   Edit your profile, contact links, skills, chapters, NPCs, projects, or
   road incidents right here! No need to touch the rendering engine.
   ============================================================================ */

(function () {
  "use strict";

  window.SeanglyStoryData = {
    WORLD_WIDTH: 16200,
    VIRTUAL_H: 900,
    GROUND_Y: 710,

    /* ------------------------------------------------------------------------
       1. PROFILE & CONTACT DETAILS (Edit freely in VS Code)
       ------------------------------------------------------------------------ */
    profile: {
      fullName: "Soy Seangly",
      shortName: "Seangly",
      khmerName: "សយ ស៊ាងលី",
      handle: "SEANGLY.EXE",
      age: 19,
      dob: "30 August 2007",
      birthplace: "Kampong Kdei 2 Village, Kampong Kdei Commune, Chi Kreng District, Siem Reap Province",
      familyNote: "Youngest sibling (Mom, Dad, Oldest Sister & Older Brother)",
      hobbies: "Football, Friends, Solo Recharge, Tech & Open Mind",
      university: "Institute of Technology of Cambodia (ITC)",
      yearMajor: "Year 2 · Computer Science",
      specialization: "Software Engineering",
      englishProgram: "ACE Toul Kork GEP Graduate (Grades 10-12)",
      location: "Phnom Penh, Cambodia",
      portrait: "assets/seangly-portrait.jpg",
      email: "seangly.soy13@gmail.com",
      contactEndpoint: "https://formsubmit.co/ajax/seangly.soy13@gmail.com",
      phones: ["0888937379", "081813484"],
      github: "https://github.com/seangly33"
    },

    /* ------------------------------------------------------------------------
       2. SKILLS & RECRUITER SHOWCASE MODAL
       ------------------------------------------------------------------------ */
    skillShowcase: {
      highlights: ["Studying at ITC · Year 2 CS", "Software Engineering", "4 Shipped Builds", "Open-Minded Builder"],
      tracks: [
        {
          name: "Frontend & Interactive UI",
          pct: 92,
          color: "#39ff88",
          tags: ["HTML5", "CSS3", "JavaScript ES6", "Canvas 2D", "120fps Motion"]
        },
        {
          name: "Backend & Databases",
          pct: 86,
          color: "#4fd6ff",
          tags: ["Python", "Flask REST", "SQLite3 ACID", "Node.js", "USD/KHR POS"]
        },
        {
          name: "Systems & Computer Vision",
          pct: 84,
          color: "#ffc23d",
          tags: ["C / Clang ARM64", "Memory Safety", "Pillow Vision", "Ray-Casting"]
        },
        {
          name: "Software Engineering Core",
          pct: 90,
          color: "#ff8bd8",
          tags: ["Applied Math", "Data Structures", "Clean Architecture", "Git & GitHub"]
        }
      ]
    },

    /* ------------------------------------------------------------------------
       3. ANIMATED NPCS ALONG THE JOURNEY
       anim options: "heart" | "cheer" | "football" | "barista" | "camera" |
                     "music" | "code" | "lantern"
       ------------------------------------------------------------------------ */
    npcs: [
      { id: "npc-mom", name: "MOM", role: "family", anim: "heart", x: 1620, say: "Hi youngest son!", shirt: "#ff8bd8", hair: "#1a1626" },
      { id: "npc-dad", name: "DAD", role: "family", anim: "heart", x: 1860, say: "Stay strong!", shirt: "#4fd6ff", hair: "#141824" },
      { id: "npc-sister", name: "OLDEST SISTER", role: "family", anim: "cheer", x: 2120, say: "Hi little bro!", shirt: "#f472b6", hair: "#1a1626" },
      { id: "npc-brother", name: "BIG BROTHER", role: "family", anim: "cheer", x: 2380, say: "Go kick it!", shirt: "#38bdf8", hair: "#141824" },
      { id: "npc-football", name: "FOOTBALL PAL", role: "friend", anim: "football", x: 3180, say: "Pass the ball!", shirt: "#39ff88", hair: "#1b1d2e" },
      { id: "npc-komru", name: "KOMRU FRIEND", role: "friend", anim: "football", x: 3560, say: "Match after school!", shirt: "#ffc23d", hair: "#181a28" },
      { id: "npc-scoopy", name: "SCOOPY BUDDY", role: "friend", anim: "music", x: 5220, say: "Right lane safe!", shirt: "#60a5fa", hair: "#171724" },
      { id: "npc-barista", name: "LATTE BARISTA", role: "friend", anim: "barista", x: 5560, say: "Iced latte ready!", shirt: "#f59e0b", hair: "#1c1917" },
      { id: "npc-10jan", name: "10 JAN FRIEND", role: "friend", anim: "music", x: 6720, say: "Tough rain today!", shirt: "#38bdf8", hair: "#171724" },
      { id: "npc-tourist1", name: "TOURIST", role: "tourist", anim: "camera", x: 7060, say: "Love Cambodia!", shirt: "#fb7185", hair: "#78350f" },
      { id: "npc-tourist2", name: "TRAVELER", role: "tourist", anim: "camera", x: 7340, say: "Awesome shot!", shirt: "#fbbf24", hair: "#451a03" },
      { id: "npc-pp", name: "TOUL KORK PAL", role: "friend", anim: "music", x: 8820, say: "Keep grinding!", shirt: "#a855f7", hair: "#1d1a2b" },
      { id: "npc-itc", name: "ITC TEAMMATE", role: "friend", anim: "code", x: 10840, say: "2 AM debug done!", shirt: "#a50044", hair: "#141622" },
      { id: "npc-room", name: "NEIGHBOR", role: "friend", anim: "lantern", x: 14460, say: "Rest well!", shirt: "#39ff88", hair: "#1a1f2c" }
    ],

    /* ------------------------------------------------------------------------
       4. ICED LATTE PICKUPS & HARD-LIFE STREET INCIDENTS
       ------------------------------------------------------------------------ */
    lattePickups: [
      { id: "latte-1", x: 3420, y: 650, boost: 22 },
      { id: "latte-2", x: 4950, y: 650, boost: 22 },
      { id: "latte-3", x: 5580, y: 645, boost: 25 },
      { id: "latte-4", x: 6820, y: 650, boost: 22 },
      { id: "latte-5", x: 8420, y: 650, boost: 22 },
      { id: "latte-6", x: 9220, y: 645, boost: 25 },
      { id: "latte-7", x: 10280, y: 650, boost: 22 },
      { id: "latte-8", x: 11420, y: 650, boost: 25 }
    ],

    accidents: [
      { id: "cow-block", type: "cow", x: 2480, label: "MOO! COW JAM!", color: "#ffc23d", spill: 0 },
      { id: "pothole-splash", type: "pothole", x: 5320, label: "SPLASH! POTHOLE!", color: "#38bdf8", spill: 14 },
      { id: "monsoon-honk", type: "honk", x: 7420, label: "RAIN & BEEP! KEEP GOING!", color: "#fb923c", spill: 10 },
      { id: "banana-slip", type: "banana", x: 9020, label: "FLAT TIRE? PUSH THROUGH!", color: "#facc15", spill: 16 },
      { id: "segfault-bug", type: "bug", x: 10540, label: "2 AM BUG -> FIXED!", color: "#39ff88", spill: 0 }
    ],

    /* ------------------------------------------------------------------------
       5. STORY CHAPTERS (SUNRISE -> HARD-LIFE RAIN -> STARRY NIGHT)
       ------------------------------------------------------------------------ */
    zones: [
      {
        id: "start",
        code: "00",
        shortName: "DAWN",
        title: "SEANGLY.EXE · DAWN OF A DREAMER",
        era: "AGE 1-2 · SUNRISE",
        ageBadge: "AGE 1-2 · BABY",
        accent: "#ff9b54",
        x: 0,
        bubble: "",
        mood: "",
        skyTop: "#4e56b8",
        skyBottom: "#ffbd88",
        nightMix: 0.08
      },
      {
        id: "level-01",
        code: "01",
        shortName: "FIRST STEPS",
        title: "CHAPTER 01: YOUNGEST HEART, FIRST STEPS",
        era: "30 AUG 2007 · SUNRISE",
        ageBadge: "AGE 1-2 · CRAWLING",
        accent: "#ffc23d",
        x: 1550,
        bubble: "Youngest sibling in Kampong Kdei 2—crawling on red dirt roads with family and cows.",
        mood: "YOUNGEST SIBLING",
        skyTop: "#2b82e3",
        skyBottom: "#ffe4b5",
        nightMix: 0
      },
      {
        id: "level-02",
        code: "02",
        shortName: "POND & PRIMARY",
        title: "CHAPTER 02: EARLY ROOTS & FOOTBALL FIELDS",
        era: "AGE 3-6 & GR 1-6 · MORNING",
        ageBadge: "AGE 3-11 · KOMRU PRIMARY",
        accent: "#39ff88",
        x: 3100,
        bubble: "Age 3-11 at Hun Sen Komru Primary—football with friends and crossing the village pond bridge.",
        mood: "FOOTBALL + VILLAGE POND",
        skyTop: "#1f85e5",
        skyBottom: "#aee0ff",
        nightMix: 0
      },
      {
        id: "level-03",
        code: "03",
        shortName: "SECONDARY",
        title: "CHAPTER 03: RED DIRT TO OPEN ROADS",
        era: "GRADES 7-9 · MIDDAY HEAT",
        ageBadge: "AGE 12-14 · RIGHT-LANE SCOOPY",
        accent: "#4fd6ff",
        x: 4700,
        bubble: "Kampong Kdei secondary—long hot rides in the right lane, Math, Tech, and iced lattes.",
        mood: "HEAT & HUSTLE",
        skyTop: "#1876dc",
        skyBottom: "#9bd7ff",
        nightMix: 0
      },
      {
        id: "level-04",
        code: "04",
        shortName: "SIEM REAP",
        title: "CHAPTER 04: LEAVING HOME & MONSOON ROADS",
        era: "GRADE 10 · RAIN OR SHINE",
        ageBadge: "AGE 15 · AWAY FROM HOME",
        accent: "#ff8bd8",
        x: 6350,
        bubble: "Left home at 15 for 10 Jan 1979 & ACE—riding through monsoon rain built real grit.",
        mood: "HARD LIFE · GRIT",
        skyTop: "#2b4d8f",
        skyBottom: "#9bb5d6",
        nightMix: 0.22
      },
      {
        id: "level-05",
        code: "05",
        shortName: "PHNOM PENH",
        title: "CHAPTER 05: ALONE IN THE CAPITAL",
        era: "GRADES 11-12 · SUNSET",
        ageBadge: "AGE 16-18 · CLASS OF 2025",
        accent: "#ffc23d",
        x: 8050,
        bubble: "Moved solo to Phnom Penh for AIS & ACE Toul Kork (2025)—budgeting rent, traffic, and study.",
        mood: "INDEPENDENT · 2025",
        skyTop: "#4947a6",
        skyBottom: "#ff8c66",
        nightMix: 0.42
      },
      {
        id: "level-06",
        code: "06",
        shortName: "AT ITC",
        title: "CHAPTER 06: THE CODE AWAKENING AT ITC",
        era: "UNIVERSITY · TWILIGHT",
        ageBadge: "AGE 19 · BARCA + AT ITC",
        accent: "#39ff88",
        x: 9800,
        bubble: "Studying Computer Science at ITC—first C code at uni, 2 AM debugging, never quitting.",
        mood: "AT ITC · SOFTWARE ENG Y2",
        skyTop: "#1a286e",
        skyBottom: "#b35888",
        nightMix: 0.72
      },
      {
        id: "level-07",
        code: "07",
        shortName: "PROJECTS",
        title: "CHAPTER 07: THE ENGINEERING WORKSHOP",
        era: "NIGHT SHIFT · CODING",
        ageBadge: "AGE 19 · SYSTEMS BUILDER",
        accent: "#4fd6ff",
        x: 11600,
        bubble: "Click any shop below to inspect shipped software—or tap SKILLS in the top bar.",
        mood: "INSPECT REAL CODE",
        skyTop: "#0c133b",
        skyBottom: "#2a2b66",
        nightMix: 0.94
      },
      {
        id: "level-08",
        code: "08",
        shortName: "RENTAL ROOM",
        title: "FINAL CHAPTER: STARLIGHT & QUIET RECHARGE",
        era: "STARRY NIGHT · GOOD NIGHT",
        ageBadge: "AGE 19 · SLEEPING (Z z Z)",
        accent: "#39ff88",
        x: 14750,
        bubble: "Back in my small Phnom Penh rental room—hard days build strong engineers. Rest well!",
        mood: "SOLO RECHARGE · Z z Z",
        skyTop: "#05071b",
        skyBottom: "#141a46",
        nightMix: 1.0
      }
    ],

    /* ------------------------------------------------------------------------
       6. SHIPPED PROJECTS (Add new objects here to show new cards!)
       ------------------------------------------------------------------------ */
    projects: [
      {
        id: "gallery-pos",
        x: 11720,
        color: "#39ff88",
        shortTitle: "GALLERY POS",
        badge: "FULL-STACK · USD/KHR",
        blurb: "Coffee & Bakery POS with dual USD/KHR checkout, 13-table map & SQLite3.",
        title: "Gallery Reserve — Enterprise Coffee & Bakery POS",
        year: "2026",
        role: "Software Engineering Architect",
        category: "Full-Stack",
        summary:
          "Production point-of-sale platform built in Phnom Penh featuring real-time dual-currency checkout (USD and KHR at 4,100), a 13-table floor plan, loyalty CRM (+10 pts/$1), Web Audio feedback, and a Flask + SQLite3 ACID backend.",
        highlights: ["Dual Currency USD/KHR", "13-Table Floor Plan", "SQLite3 ACID", "Web Audio Engine"],
        metrics: [
          { label: "Menu Catalog", value: "43 Items" },
          { label: "Exchange Rate", value: "4,100 KHR" },
          { label: "API Routes", value: "13" }
        ],
        architecture:
          "Modular Vanilla ES frontend communicates over HTTP JSON with a Python Flask API backed by SQLite3 (categories, products, orders, order_items, customers, store_settings). Each checkout atomically decrements stock and credits loyalty points.",
        engineering:
          "To keep 40+ drink cards smooth at 120fps on touch terminals, backdrop blur is isolated to fixed chrome while menu cards use pre-composited studio PNGs and GPU transforms.",
        snippet: `POST /api/orders\n{\n  "table_number": "T-04",\n  "currency": { "usd": 12.50, "khr": 51250 },\n  "promo_code": "VELVET20",\n  "loyalty_award": "+125 pts"\n}`
      },
      {
        id: "vision-cutout-pipeline",
        x: 12100,
        color: "#4fd6ff",
        shortTitle: "VISION CUTOUT",
        badge: "COMPUTER VISION · PILLOW",
        blurb: "Ray-casting Python contour isolator creating 600x600 studio PNGs.",
        title: "Studio Cutout Vision Pipeline",
        year: "2026",
        role: "Computer Vision Engineer",
        category: "Computer Vision",
        summary:
          "Automated Python + Pillow pipeline that extracts coffee cans, tapered cups, whipped-cream toppings, and bakery platters out of busy promo posters into clean 600x600 studio PNG assets.",
        highlights: ["Ray-Casting Bounds", "5 Extraction Modes", "Perimeter Erosion"],
        metrics: [
          { label: "Assets Cleaned", value: "41 Drinks" },
          { label: "Output Canvas", value: "600x600" },
          { label: "Edge Feather", value: "3px + 1s" }
        ],
        architecture:
          "Implements five domain-tuned extraction modes (can, cup, whip, food_round, food) paired with category-calibrated pastel radial studio backdrops.",
        engineering:
          "Combines RGB color-distance flood-filling from perimeter seeds with a 3px MinFilter erosion pass and 1.0px Gaussian alpha feathering to strip poster halos cleanly.",
        snippet: `THEMES["matcha"] = ((255,255,255), (241,249,244))\nmask = mask.filter(ImageFilter.MinFilter(3))\nmask = mask.filter(ImageFilter.GaussianBlur(1.0))`
      },
      {
        id: "liquid-glass-system",
        x: 12480,
        color: "#ff8bd8",
        shortTitle: "LIQUID GLASS",
        badge: "UI SYSTEM · 120FPS",
        blurb: "Zero-dependency optical glass tokens, specular rims & 3D motion.",
        title: "Liquid Glass & 3D Web Optical System",
        year: "2026",
        role: "Frontend Systems Engineer",
        category: "Systems & UI",
        summary:
          "Zero-dependency CSS & Vanilla JS UI material system combining backdrop saturation boosts, masked 1px diagonal specular rims, cursor-tracked caustics, and WCAG fallbacks.",
        highlights: ["Specular Rim Mask", "Zero Dependencies", "120fps Scroll"],
        metrics: [
          { label: "Bundle Size", value: "< 18 KB" },
          { label: "Frame Target", value: "120fps" },
          { label: "Accessibility", value: "WCAG AA" }
        ],
        architecture:
          "Separates semantic CSS tokens, optical surface masks, and rAF-throttled pointer/scroll kinematics so themes swap cleanly via root data attributes.",
        engineering:
          "Uses CSS mask-composite: exclude on ::before pseudo-elements for crisp 1px directional bevels without extra DOM nodes.",
        snippet: `.glass-card::before {\n  padding: 1px;\n  mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);\n  mask-composite: exclude;\n}`
      },
      {
        id: "c-systems-suite",
        x: 12860,
        color: "#ffc23d",
        shortTitle: "C SYSTEMS",
        badge: "C / CLANG · ARM64",
        blurb: "Single-return C compute kernels with strict domain & memory safety.",
        title: "Algorithmic C & Systems Compute Suite",
        year: "2025",
        role: "University CS Developer",
        category: "Systems & UI",
        summary:
          "Collection of disciplined single-return C binaries engineered at ITC with explicit input sanitization, negative radicand domain guards, and zero-leak string handling.",
        highlights: ["Single-Return Flow", "Domain Safety", "Apple Silicon Native"],
        metrics: [
          { label: "Dependencies", value: "libc + libm" },
          { label: "Memory Leaks", value: "0 Bytes" },
          { label: "Target Arch", value: "arm64" }
        ],
        architecture:
          "Structures every computational path around deterministic single-exit control flow, separating validation, math evaluation, and guarded output.",
        engineering:
          "Pre-evaluates radicands and denominators before invoking sqrt() or cbrt(), preventing NaN propagation across edge inputs.",
        snippet: `double inside_sqrt = pow(x, 3) - pow(y, 2);\nif (inside_sqrt < 0) printf("Undefined\\n");\nelse printf("f3 = %.4lf\\n", (sqrt(inside_sqrt) - 3.0 * y) / 2.0);`
      }
    ],

    arsenal: [
      {
        name: "SOFTWARE ENGINEERING",
        color: "#39ff88",
        items: ["HTML5", "CSS3", "JavaScript ES6", "Canvas 2D / 3D", "System Design", "Clean Architecture", "Web Audio API"]
      },
      {
        name: "BACKEND & DATA",
        color: "#4fd6ff",
        items: ["Python", "Flask REST", "SQLite3 ACID", "Node.js", "JSON APIs", "USD/KHR Commerce", "Auth & State"]
      },
      {
        name: "MATH, SYSTEMS & VISION",
        color: "#ffc23d",
        items: ["C / Clang", "Applied Math", "Pillow Vision", "Contour Ray-Casting", "Data Structures", "Discrete Math"]
      },
      {
        name: "JOURNEY & HABITS",
        color: "#ff8bd8",
        items: ["At ITC · Year 2 CS", "AIS Toul Kork (2025)", "ACE Toul Kork GEP", "Football & Iced Latte", "Open-Minded & Solo Focus"]
      }
    ]
  };
})();
