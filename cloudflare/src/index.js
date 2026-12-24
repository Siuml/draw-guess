import { Hono } from "hono";
import { cors } from "hono/cors";
import { registerDrawRoutes } from "./routes/draw.js";
import { registerWerewolfRoutes } from "./routes/werewolf.js";
import { registerAnimeRoutes } from "./routes/anime.js";
import { registerItoRoutes } from "./routes/ito.js";

const app = new Hono();

app.use("/api/*", cors());

registerDrawRoutes(app);
registerWerewolfRoutes(app);
registerAnimeRoutes(app);
registerItoRoutes(app);

app.all("/api/*", (c) => c.json({ ok: false, message: "API endpoint not found" }, 404));

// Fallback to Cloudflare Workers Static Assets (web/)
app.all("*", (c) => {
  if (c.env.ASSETS) {
    return c.env.ASSETS.fetch(c.req.raw);
  }
  return c.text("Not Found", 404);
});

export default app;
