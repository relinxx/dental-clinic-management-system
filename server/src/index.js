import app from "./app.js";
import { seedIfEmpty } from "./db/seed.js";

const PORT = Number(process.env.PORT || 5000);

async function start() {
  try {
    const seedInfo = await seedIfEmpty();
    console.log("[DB] Schema ready.", seedInfo);
  } catch (err) {
    console.error("[DB] Warning: Could not initialize/seed database on startup:", err.message);
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Server] Dental Clinic API listening on http://0.0.0.0:${PORT}`);
  });
}

start();
