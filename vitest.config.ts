import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Tests cover the pure calculation logic in src/lib, so no browser is needed.
// The "@" alias matches the one in tsconfig.json.
export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
  },
});
