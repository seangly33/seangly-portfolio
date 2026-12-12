const { sendJson } = require("../middleware/security");

const KHMER_CULTURE = {
  heritage: "Cambodia — Kingdom of Wonder",
  instruments: [
    { name: "Roneat Ek", role: "Bamboo xylophone leading bright Pinpeat melodies" },
    { name: "Chapei Dang Veng", role: "Two-string long-neck Khmer lute for storytelling" },
    { name: "Chhing", role: "Small bronze finger cymbals keeping crisp rhythm" },
    { name: "Skor Thom", role: "Traditional double-headed ceremonial drum" }
  ],
  festivals: [
    { name: "Khmer New Year (Choul Chnam Thmey)", season: "April", vibe: "Village games, water blessings & family reunions" },
    { name: "Pchum Ben", season: "September-October", vibe: "Ancestors' Day, pagoda offerings & morning bells" },
    { name: "Water Festival (Bon Om Touk)", season: "November", vibe: "Traditional boat racing, glowing lanterns & moon salute" }
  ],
  symbols: ["Apsara Celestial Dance", "Checkered Krama Scarf", "Golden Temple Spires", "Lotus Blossom"],
  proverbs: [
    "Slowly, slowly, you reach the destination — patience builds mastery.",
    "Knowledge is the greatest treasure that no one can ever take away.",
    "Respect your roots as deeply as you reach for the sky.",
    "A calm mind and steady hands turn hard days into lasting craft."
  ]
};

function getCulture(req, res, dailyOnly) {
  const dayIndex = new Date().getDate() % KHMER_CULTURE.proverbs.length;
  const payload = dailyOnly
    ? {
        ok: true,
        proverb: KHMER_CULTURE.proverbs[dayIndex],
        instrument: KHMER_CULTURE.instruments[dayIndex % KHMER_CULTURE.instruments.length]
      }
    : {
        ok: true,
        dailyProverb: KHMER_CULTURE.proverbs[dayIndex],
        culture: KHMER_CULTURE
      };
  return sendJson(res, 200, payload, null, req.method === "HEAD");
}

module.exports = { getCulture };
