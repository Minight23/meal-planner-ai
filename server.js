require("dotenv").config();
const express = require("express");
const path = require("path");
const app = express();
app.use(express.json({limit:"1mb"}));
app.use(express.static(__dirname));

app.post("/api/generate", async (req, res) => {
  const { profile, mode = "week", excludeDay } = req.body || {};
  if (!process.env.OPENAI_API_KEY) {
    return res.status(503).json({error:"IA non configurée. Le générateur intégré reste disponible."});
  }
  try {
    const prompt = `Tu es Meal Planner AI, un planificateur culinaire pour la Suisse.
Crée exactement ${mode === "single" ? "un souper" : "7 soupers"} pour ${profile.people || 4} personnes.
Objectif: ${profile.goal || "familial et sain"}.
Budget: ${profile.budget || "sans limite précise"}.
Temps: ${profile.time || "sans limite"}.
Aliments appréciés: ${profile.likes || "tous"}.
EXCLUS STRICTS: ${profile.dislikes || "aucun"}.
Allergies/intolérances: ${profile.allergies || "non précisées"}.
Style: ${profile.style || "varié"}.
Pays/prix: Suisse, CHF. Utilise des ingrédients trouvables chez Migros/Coop/Aldi/Lidl.
${excludeDay ? `Remplace uniquement le repas du jour ${excludeDay}.` : ""}
Respecte absolument les exclusions et allergies. Ne propose aucun fruit de mer et aucun poisson autre que le saumon si cela figure dans les exclusions.
Réponds uniquement en JSON valide, sans markdown, sous cette forme:
{"meals":[{"day":"Lundi","name":"Nom du plat","description":"Courte description","prepMinutes":35,"ingredients":[{"name":"Poulet","quantity":"700 g"}],"steps":["Étape 1","Étape 2"],"estimatedCostCHF":18,"tags":["Familial","Équilibré"]}],"shoppingList":[{"category":"Viande et poisson","items":[{"name":"Poulet","quantity":"700 g"}]}]}
Fournis des quantités réalistes pour le nombre de personnes.`;
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method:"POST",
      headers:{"Authorization":`Bearer ${process.env.OPENAI_API_KEY}`,"Content-Type":"application/json"},
      body:JSON.stringify({model:process.env.OPENAI_MODEL || "gpt-4.1-mini",temperature:0.8,response_format:{type:"json_object"},messages:[{role:"system",content:"Tu es un assistant culinaire précis. Réponds en français et respecte les exclusions alimentaires."},{role:"user",content:prompt}]})
    });
    if (!response.ok) throw new Error(`Erreur API (${response.status})`);
    const data = await response.json();
    const parsed = JSON.parse(data.choices[0].message.content);
    res.json(parsed);
  } catch (e) {
    res.status(500).json({error:e.message || "Impossible de générer le menu avec l'IA."});
  }
});

app.get("*", (_,res) => res.sendFile(path.join(__dirname,"index.html")));
const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`Meal Planner AI lancé sur http://localhost:${port}`));
