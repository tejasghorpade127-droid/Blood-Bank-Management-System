import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const seedSetting = (env.SEED_DATA || "false").trim().toLowerCase();
  if (!["true", "false"].includes(seedSetting)) {
    throw new Error("SEED_DATA must be set to either true or false in .env.");
  }

  const seedDataMode = seedSetting === "true";
  const seedAdminUsername = env.SEED_ADMIN_USERNAME || "TT1";
  const seedAdminPassword = env.SEED_ADMIN_PASSWORD || "";
  if (seedDataMode && (!seedAdminPassword || seedAdminPassword.startsWith("replace_with_"))) {
    throw new Error("Set SEED_ADMIN_PASSWORD in .env for offline seed mode.");
  }

  return {
    plugins: [react()],
    define: {
      "import.meta.env.VITE_SEED_DATA": JSON.stringify(seedDataMode),
      "import.meta.env.VITE_SEED_ADMIN_USERNAME": JSON.stringify(seedDataMode ? seedAdminUsername : ""),
      "import.meta.env.VITE_SEED_ADMIN_PASSWORD": JSON.stringify(seedDataMode ? seedAdminPassword : ""),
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
