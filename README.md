# 🧪 Zero-G Labs

Welcome to **Zero-G Labs**—the full-stack e-commerce engine and central catalog architecture powering high-concept, orbital streetwear. 

The platform features a futuristic, cyber-aesthetic storefront displaying high-end tactical gear engineered for zero-gravity environments.

---

## 🚀 Features & Architecture

* **Futuristic UI:** Neon-accented, high-fidelity catalog tracking orbital SKUs (`Nebula Hoodie`, `Orbit Cargoes`, etc.).
* **Dual-Layer Storage Engine:** Hybrid data layer that attempts a secure connection to MongoDB, with an automatic graceful fallback to an **In-Memory JSON storage system** if the local database is offline.
* **Real-time Live Reloading:** Integrated with `nodemon` for rapid backend and data-model development.

---

## 📂 Project Structure

* `server.js` — The main entry point initializing the Express server and handling database connection logic.
* `models/` — Schemas defining products, SKUs, inventory counts, and dimensions.
* `public/` — The frontend client interface, assets, and styling for the orbital storefront.

---

## 🛠️ Getting Started

### 1. Installation
Clone the repository and install the required node modules:
```bash
git clone [https://github.com/YOUR_GITHUB_USERNAME/zero-g-labs.git](https://github.com/YOUR_GITHUB_USERNAME/zero-g-labs.git)
cd zero-g-labs
npm install
