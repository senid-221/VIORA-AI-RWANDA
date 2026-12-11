import "dotenv/config";
import { createServer } from "node:http";
import { createApp } from "./server/app.ts";

const PORT = Number(process.env.PORT) || 3000;

async function start() {
  const app = await createApp();
  createServer(app).listen(PORT, "0.0.0.0", () => {
    console.log(`Viora AI listening on http://0.0.0.0:${PORT}`);
  });
}

if (process.env.VERCEL !== "1") {
  start().catch((error) => {
    console.error("Viora server startup failed:", error);
    process.exit(1);
  });
}
