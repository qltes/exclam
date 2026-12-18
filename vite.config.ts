import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  test: {
    // vs code can open terminals in c:\ instead of C:\, and with the default pool
    // vitest then loads itself twice and crashes
    pool: "vmThreads",
  },
});
