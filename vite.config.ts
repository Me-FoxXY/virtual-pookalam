import { defineConfig, loadEnv, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { resolve } from "node:path";

/**
 * Serves the Vercel-style /api serverless functions during `vite dev` by
 * loading each handler on demand. In production Vercel runs these files
 * directly; this plugin only affects local development.
 */
function apiDevServer(): Plugin {
  return {
    name: "atham-api-dev-server",
    configureServer(server) {
      // Dev-only: without a DATABASE_URL locally, Prisma throws an async init
      // error that would otherwise crash the dev process. Swallow just that so
      // the app keeps running (API handlers already return empty results).
      const isPrismaEnvError = (e: unknown) => {
        const m = String((e as { message?: string })?.message ?? e);
        return m.includes("DATABASE_URL") || m.includes("PrismaClientInitializationError") || m.includes("P1012");
      };
      process.on("unhandledRejection", (e) => {
        if (!isPrismaEnvError(e)) throw e;
      });
      process.on("uncaughtException", (e) => {
        if (!isPrismaEnvError(e)) throw e;
      });

      server.middlewares.use(async (req, res, next) => {
        const url = req.url ?? "";
        if (!url.startsWith("/api/")) return next();
        const path = url.split("?")[0].replace(/\/+$/, "");
        const file = resolve(process.cwd(), path.slice(1) + ".ts"); // /api/foo -> api/foo.ts
        try {
          const mod = await server.ssrLoadModule(file);
          await (mod.default as (rq: typeof req, rs: typeof res) => unknown)(req, res);
        } catch (e) {
          res.statusCode = 503;
          res.setHeader("Content-Type", "application/json");
          res.end(JSON.stringify({ error: "api dev unavailable", detail: String(e) }));
        }
      });
    },
  };
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // Expose server-side env (DATABASE_URL, Discord, AUTH_SECRET) to the dev /api.
  const env = loadEnv(mode, process.cwd(), "");
  for (const k of [
    "DATABASE_URL",
    "DISCORD_CLIENT_ID",
    "DISCORD_CLIENT_SECRET",
    "AUTH_SECRET",
    "DISCORD_GUILD_ID",
    "DISCORD_INVITE",
    "DISCORD_BOT_TOKEN",
    "DISCORD_ANNOUNCEMENT_CHANNEL_ID",
    "DISCORD_WEBHOOK_URL"
  ]) {
    if (env[k] && !process.env[k]) process.env[k] = env[k];
  }

  return {
    plugins: [react(), tailwindcss(), apiDevServer()],
    server: {
      host: true,
    },
    base: "./",
    build: {
      target: "es2020",
      chunkSizeWarningLimit: 1200,
      rollupOptions: {
        output: {
          manualChunks: {
            three: ["three", "@react-three/fiber", "@react-three/drei"],
            react: ["react", "react-dom"],
          },
        },
      },
    },
  };
});
