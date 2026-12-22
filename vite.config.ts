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
      server.middlewares.use(async (req, res, next) => {
        const url = req.url ?? "";
        if (!url.startsWith("/api/")) return next();
        const path = url.split("?")[0].replace(/\/+$/, "");
        if (path !== "/api/room") { res.statusCode = 404; res.end(); return; }
        const file = resolve(process.cwd(), path.slice(1) + ".ts"); // /api/foo -> api/foo.ts
        try {
          const mod = await server.ssrLoadModule(file);
          await (mod.default as (rq: typeof req, rs: typeof res) => unknown)(req, res);
        } catch {
          res.statusCode = 503;
          res.setHeader("Content-Type", "application/json");
          res.end(JSON.stringify({ error: "api dev unavailable" }));
        }
      });
    },
  };
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "DATABASE_URL");
  process.env.DATABASE_URL ||= env.DATABASE_URL;
  return {
    plugins: [react(), tailwindcss(), apiDevServer()],
    server: {
      host: "127.0.0.1",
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
