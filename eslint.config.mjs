import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";

export default defineConfig([
  ...nextVitals,
  {
    files: ["frontend/**/*.{js,jsx,ts,tsx}"],
    settings: {
      next: {
        rootDir: "frontend/",
      },
    },
  },
  globalIgnores([
    "frontend/.next/**",
    "frontend/out/**",
    "frontend/build/**",
    "frontend/next-env.d.ts",
  ]),
]);
