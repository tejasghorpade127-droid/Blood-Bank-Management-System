import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const seedSetting = (env.VITE_ENABLE_SEED_DATA ?? env.SEED_DATA ?? "false").trim().toLowerCase();
  if (!["true", "false"].includes(seedSetting)) {
    throw new Error("VITE_ENABLE_SEED_DATA must be set to either true or false.");
  }

  const seedDataMode = seedSetting === "true";
  const seedAdminUsername = env.VITE_DEMO_ADMIN_USERNAME || env.SEED_ADMIN_USERNAME || "TT1";

  return {
    plugins: [react()],
    define: {
      "import.meta.env.VITE_ENABLE_SEED_DATA": JSON.stringify(seedDataMode),
      "import.meta.env.VITE_SEED_DATA": JSON.stringify(seedDataMode),
      "import.meta.env.VITE_DEMO_ADMIN_USERNAME": JSON.stringify(seedDataMode ? seedAdminUsername : ""),
    },
    server: {
      host: "127.0.0.1",
      ...(seedDataMode ? {} : { proxy: { "/api": "http://127.0.0.1:3001" } }),
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks: {
            three: ["three"],
          },
        },
      },
    },
  };
});
