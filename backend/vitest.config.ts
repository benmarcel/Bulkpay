import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    globals: true,
    environment: "node",
    setupFiles: ["dotenv/config"],
    include: ["tests/**/*.test.ts"],
    testTimeout: 15000,
  },
});