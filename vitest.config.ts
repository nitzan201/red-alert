import { defineConfig } from "vitest/config";
import path from "path";

// Same aliases as vite.config.ts, without the plugins the tests don't need.
export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
      "@/assets": path.resolve(__dirname, "./src/assets"),
      "@/const": path.resolve(__dirname, "./src/const"),
      "@/util": path.resolve(__dirname, "./src/util"),
      "@/viewer": path.resolve(__dirname, "./src/viewer"),
      "@data": path.resolve(__dirname, "./src/data"),
      "@context": path.resolve(__dirname, "./src/context"),
      "@/component": path.resolve(__dirname, "./src/components"),
    },
  },
});
