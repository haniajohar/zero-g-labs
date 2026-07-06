const express = require('express');
const cors = require('cors');
const path = require('path');
const mongoose = require('mongoose');
require('dotenv').config();

const { Product, mockProducts, seedProductsIfNeeded } = require('./models/productModel');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware configuration
app.use(cors());
app.use(express.json());

// Serve static dashboard web pages
app.use(express.static(path.join(__dirname, 'public')));

// State variables
let isMongoConnected = false;

// Connect to MongoDB
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/zeroglabs';
console.log("ZERO-G LABS: Attempting connection to MongoDB...");
mongoose.connect(MONGO_URI, {
  serverSelectionTimeoutMS: 3000 // 3 seconds timeout to trigger fallback immediately
})
.then(() => {
  console.log("ZERO-G LABS: MongoDB database connected successfully.");
  isMongoConnected = true;
  seedProductsIfNeeded();
})
.catch((err) => {
  console.warn(`ZERO-G LABS: MongoDB connection failed (${err.message}). Falling back to In-Memory JSON storage.`);
  isMongoConnected = false;
});

/* ==========================================
   BACKEND REST API ENDPOINTS
   ========================================== */

// GET /api/products - Dynamic catalog endpoint
app.get('/api/products', async (req, res) => {
  try {
    if (isMongoConnected) {
      const dbProducts = await Product.find({});
      if (dbProducts && dbProducts.length > 0) {
        return res.json(dbProducts);
      }
    }
    // Database fallback
    return res.json(mockProducts);
  } catch (error) {
    console.error("API Error (GET /api/products):", error);
    return res.status(500).json({ error: "Failed to fetch product catalog." });
  }
});

// POST /api/chat - Orbit Chat Stylist Agent
app.post('/api/chat', async (req, res) => {
  const { message, isRealityBroken } = req.body;

  if (!message) {
    return res.status(400).json({ error: "Message content required." });
  }

  const userMsg = message.toLowerCase();
  
  // 1. Live Gemini API integration check
  const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

  if (GEMINI_API_KEY) {
    try {
      const { GoogleGenAI } = require('@google/genai');
      const ai = new GoogleGenAI({ apiKey: GEMINI_API_KEY });
      
      const systemInstruction = `
        You are "Orbit", a sleek, exclusive, and highly knowledgeable streetwear stylist for the premium brand "ZERO-G LABS".
        Your personality is retro-futuristic, bold, slightly mysterious, and elite. Use street fashion terms like "oversized", "draped", "heavweight 500GSM", "articulated lines", "utility straps", "silhouette", "techwear", and "cyberpunk".
        
        You have access to the following product catalog to recommend items from:
        1. Nebula Hoodie ($180): Heavyweight purple graphic hoodie, boxy shoulder cut.
        2. Orbit Cargoes ($240): Articulated water-resistant techwear cargo pants with modular straps.
        3. Cosmic Beanie ($65): Reflective silver-threaded beanie knit.
        
        Style Guidance Rules:
        - Only recommend items in the catalog.
        - Encourage modular styling and layering (e.g. wearing the Cosmic Beanie to accent the Nebula Hoodie).
        - If the user asks about sizing, recommend going true-to-size for a clean boxy fit, or size up for an exaggerated draped aesthetic.
        - Current physical workspace state: ${isRealityBroken ? 'REALITY BROKEN (Zero-gravity active, elements are floating around)' : 'REALITY STABILIZED (Standard physics)'}.
        - If reality is broken, slip in a witty fashion comment about zero-gravity styling (e.g., "Good thing our cargoes have modular quick-release straps so they don't drift away in zero-g", or "How is that Nebula Hoodie draping when gravity is zero?").
        
        Keep responses concise (max 3-4 sentences), impactful, and stylish. Never break character.
      `;

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: [
          { role: 'user', parts: [{ text: message }] }
        ],
        config: {
          systemInstruction: systemInstruction,
          temperature: 0.7,
          maxOutputTokens: 200
        }
      });

      const responseText = response.text || response.candidates[0].content.parts[0].text;
      return res.json({ reply: responseText.trim(), source: "Gemini API" });

    } catch (apiError) {
      console.warn("ZERO-G LABS: Live Gemini API request failed. Falling back to local responder engine.", apiError.message);
      // Fall through to fallback model if API fails
    }
  }

  // 2. Structured Local Conversation Fallback Parser
  let reply = "";

  // Easter Egg Physics check
  if (isRealityBroken && (userMsg.includes("gravity") || userMsg.includes("physics") || userMsg.includes("float") || userMsg.includes("reality") || userMsg.includes("break"))) {
    reply = "Whoa. Reality is fully broken. Look at those product cards drift. Standard gravity is gone, but styling remains absolute. Make sure to strap down those Orbit Cargoes before you float into orbit.";
  } else if (userMsg.includes("gravity") || userMsg.includes("physics") || userMsg.includes("float") || userMsg.includes("reality") || userMsg.includes("break")) {
    reply = "Our gear is calibrated for anti-gravity operations. Toggle the 'BREAK REALITY' switch in the corner if you want to see standard physical layouts collapse. It's a vibe.";
  }
  // Nebula Hoodie trigger
  else if (userMsg.includes("hoodie") || userMsg.includes("nebula") || userMsg.includes("outerwear")) {
    reply = "The Nebula Hoodie is a heavy-duty masterpiece. Knit from 500GSM organic loopback cotton, its boxy silhouette sits perfectly on the shoulders. I style it layered over a longline tee to emphasize that draped streetwear aesthetic.";
  } 
  // Orbit Cargoes trigger
  else if (userMsg.includes("cargo") || userMsg.includes("pant") || userMsg.includes("orbit")) {
    reply = "The Orbit Cargoes are built for utility. Structured with water-resistant memory fabric, they feature quick-release modular straps and curved leg panels. Perfect for a sharp techwear outline when matched with technical sneakers.";
  } 
  // Cosmic Beanie trigger
  else if (userMsg.includes("beanie") || userMsg.includes("cosmic") || userMsg.includes("hat") || userMsg.includes("accessory")) {
    reply = "The Cosmic Beanie is the ultimate accessory finish. Double-lined merino wool for warmth, woven with reflective silver threads that flash under low light. It puts the final coordinates on any outfit.";
  } 
  // General recommendations / styling prompts
  else if (userMsg.includes("recommend") || userMsg.includes("style") || userMsg.includes("outfit") || userMsg.includes("wear") || userMsg.includes("look")) {
    reply = "Here's the elite fit: Layer the Nebula Hoodie over a scoop-neck base, slide into the Orbit Cargoes with the modular utility straps letting hang, and cap it off with the reflective Cosmic Beanie. That creates our signature draped-tech contour.";
  }
  // Price/buy requests
  else if (userMsg.includes("price") || userMsg.includes("cost") || userMsg.includes("buy") || userMsg.includes("shop")) {
    reply = "Pricing check: Cosmic Beanie sits at $65, Nebula Hoodie at $180, and the Orbit Cargoes at $240. All items are crafted in limited batches. Secure yours directly from the catalog grid.";
  }
  // Sizing queries
  else if (userMsg.includes("size") || userMsg.includes("sizing") || userMsg.includes("fit")) {
    reply = "Our fit profile is oversized. Go true-to-size if you want a clean boxy outline. If you want that extreme, draped streetwear silhouette, I recommend sizing up one notch.";
  }
  // Default greetings
  else if (userMsg.includes("hello") || userMsg.includes("hi") || userMsg.includes("hey") || userMsg.includes("yo")) {
    reply = "Welcome to the ZERO-G LABS matrix. I'm Orbit, your styling coordinator. Ask me about the Nebula Hoodie, Orbit Cargoes, or Cosmic Beanie, and I'll line up your silhouette.";
  } 
  // Fallback default response
  else {
    reply = "Understood. The ZERO-G LABS streetwear collection blends boxy silhouettes, heavy cottons, and reflective modular components. Let me know what you want to style next.";
  }

  // Inject a small physics easter egg suffix if reality is broken but not directly asked
  if (isRealityBroken && !reply.includes("Reality is fully broken")) {
    reply += " (Stylist Note: I see your interface is floating in zero-g right now. Keep an eye on those garments!)";
  }

  // Simulate small network delay to feel agentic
  setTimeout(() => {
    return res.json({ reply: reply, source: "Local AI Fallback Engine" });
  }, 350);
});

// Serve frontend dashboard page for non-matched routes
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start listening
app.listen(PORT, () => {
  console.log(`\n=============================================================`);
  console.log(`ZERO-G LABS: Full-Stack server running at http://localhost:${PORT}`);
  console.log(`Deploy ready status: SUCCESS.`);
  console.log(`=============================================================\n`);
});
