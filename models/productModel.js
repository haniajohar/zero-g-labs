const mongoose = require('mongoose');

// Define Mongoose Schema
const ProductSchema = new mongoose.Schema({
  name: { type: String, required: true },
  category: { type: String, required: true },
  price: { type: Number, required: true },
  inventoryStatus: { type: String, required: true, enum: ['In Stock', 'Out of Stock', 'Limited'] },
  image: { type: String, required: true }, // CSS gradient / image reference code
  description: { type: String, required: true },
  tags: { type: [String], default: [] }
});

let Product;
try {
  Product = mongoose.model('Product');
} catch (e) {
  Product = mongoose.model('Product', ProductSchema);
}

// In-memory static catalog mock database fallback
const mockProducts = [
  {
    _id: "661e779a1f28b4a03cfa5d01",
    name: "Nebula Hoodie",
    category: "Outerwear",
    price: 180,
    inventoryStatus: "Limited",
    image: "linear-gradient(135deg, #1f1a3a 0%, #0c0813 100%)", // CSS style gradient representation
    description: "Heavyweight 500GSM brushed organic loopback cotton. Boxy drop-shoulder cut featuring deep purple nebula screen-printed graphics with high-density physical glow textures.",
    tags: ["hoodie", "purple", "streetwear", "outerwear", "oversized", "heavyweight"]
  },
  {
    _id: "661e779a1f28b4a03cfa5d02",
    name: "Orbit Cargoes",
    category: "Pants",
    price: 240,
    inventoryStatus: "In Stock",
    image: "linear-gradient(135deg, #1b262c 0%, #0f172a 100%)",
    description: "Tactical water-resistant memory fabric. Ergonomic curved leg articulation, modular quick-release utility straps, finished with anodized gunmetal hardware and cargo pockets.",
    tags: ["cargo", "pants", "cargoes", "tactical", "techwear", "black", "straps"]
  },
  {
    _id: "661e779a1f28b4a03cfa5d03",
    name: "Cosmic Beanie",
    category: "Accessories",
    price: 65,
    inventoryStatus: "In Stock",
    image: "linear-gradient(135deg, #2c3531 0%, #111e1c 100%)",
    description: "Double-layered merino wool blend construction. Micro-rib knit pattern, featuring reflective silver-threaded weave emblem showing the signature ZERO-G LABS coordinate seal.",
    tags: ["beanie", "hat", "accessory", "reflective", "silver", "wool", "knit"]
  }
];

// Helper to seed standard products into MongoDB if connected
async function seedProductsIfNeeded() {
  try {
    if (mongoose.connection.readyState === 1) {
      const count = await Product.countDocuments();
      if (count === 0) {
        await Product.insertMany(mockProducts);
        console.log("ZERO-G LABS: Database seeded successfully with default catalog products.");
      }
    }
  } catch (error) {
    console.error("ZERO-G LABS: Seeding warning: ", error.message);
  }
}

module.exports = {
  Product,
  mockProducts,
  seedProductsIfNeeded
};
