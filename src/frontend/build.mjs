// Empacota a aplicação React com esbuild.
//   npm run build  -> gera a pasta dist/ (servida pela API em http://localhost:3000)
//   npm run dev    -> recompila ao salvar e serve em http://localhost:5173 (API em localhost:3000)
import { build, context } from "esbuild";
import { cpSync, mkdirSync, rmSync } from "node:fs";

const dev = process.argv.includes("--dev");
const apiUrl = process.env.API_URL ?? (dev ? "http://localhost:3000/api" : "/api");

const opcoes = {
  entryPoints: { app: "src/main.jsx" },
  outdir: "dist",
  bundle: true,
  format: "esm",
  jsx: "automatic",
  target: ["es2020"],
  minify: !dev,
  sourcemap: dev,
  legalComments: "none",
  logLevel: "info",
  define: {
    "process.env.NODE_ENV": JSON.stringify(dev ? "development" : "production"),
    "process.env.API_URL": JSON.stringify(apiUrl)
  }
};

rmSync("dist", { recursive: true, force: true });
mkdirSync("dist", { recursive: true });
cpSync("public", "dist", { recursive: true });

if (dev) {
  const ctx = await context(opcoes);
  await ctx.watch();
  const { port } = await ctx.serve({ servedir: "dist", port: 5173 });
  console.log(`\nTab Files (desenvolvimento): http://localhost:${port}  |  API: ${apiUrl}`);
} else {
  await build(opcoes);
  console.log("Build concluido em dist/");
}
