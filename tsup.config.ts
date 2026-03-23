import { defineConfig } from "tsup";

export default defineConfig({
  entry: [
    "src/index.ts",
    "src/integrations/nextjs.ts",
    "src/integrations/express.ts",
    "src/integrations/fastify.ts",
    "src/integrations/hono.ts"
  ],
  format: ["esm", "cjs"],
  dts: true,
  sourcemap: true,
  clean: true,
  target: "es2020",
  outDir: "dist"
});
