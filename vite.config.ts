import { fileURLToPath, URL } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { nitro } from "nitro/vite";
import { defineConfig, loadEnv } from "vite";
import tsConfigPaths from "vite-tsconfig-paths";

const INITIAL_SHELL_ENV_KEYS = new Set(Object.keys(process.env));

export default defineConfig(({ command, mode, isPreview }) => {
  if (command === "serve") {
    const serverEnv = loadEnv(mode, process.cwd(), "");
    for (const [key, value] of Object.entries(serverEnv)) {
      if (!INITIAL_SHELL_ENV_KEYS.has(key)) {
        process.env[key] = value;
      }
    }
  }

  return {
    server: {
      port: 8080,
    },
    resolve: {
      alias: {
        "@": fileURLToPath(new URL("./src", import.meta.url)),
      },
      dedupe: [
        "react",
        "react-dom",
        "react/jsx-runtime",
        "react/jsx-dev-runtime",
        "@tanstack/react-query",
        "@tanstack/query-core",
      ],
    },
    plugins: [
      tailwindcss(),
      tsConfigPaths({ projects: ["./tsconfig.json"] }),
      tanstackStart(),
      ...(command === "build" || isPreview ? [nitro()] : []),
      viteReact(),
    ],
  };
});
