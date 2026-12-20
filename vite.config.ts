import { defineConfig, version, type UserConfig } from "vite";
import react from "@vitejs/plugin-react";
import tsconfigPaths from "vite-tsconfig-paths";

// https://vitejs.dev/config/
const nativePaths=Number(version.split(".")[0])>=8;
export default defineConfig({
  plugins: [react(), ...(!nativePaths?[tsconfigPaths()]:[])],
  resolve: nativePaths?({tsconfigPaths:true} as UserConfig["resolve"]):undefined,
  build: {
    rollupOptions: {
      input: [
        "index.html",
        "debug-loadouts.html",
        "debug-armors.html",
        "debug-equipment.html",
        "debug-weapons.html",
        "debug-icons.html",
      ],
    },
  },
});
