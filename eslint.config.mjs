import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";

const eslintConfig = defineConfig([
  ...nextVitals,
  // Leftover files from the old prototype that the app no longer uses.
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts", "app.js", "check-calendar.js", "neon.ts"]),
]);

export default eslintConfig;
