import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Induscope's pages and 3D twin were ported as-is from a Vite app written before the
  // React Compiler rules existed. They behave correctly; these rules stay visible as
  // warnings until that code is refactored, instead of failing the build.
  {
    files: ["induscope/**/*.{ts,tsx}"],
    rules: {
      "react-hooks/set-state-in-effect": "warn",
      "react-hooks/purity": "warn",
      "react-hooks/immutability": "warn",
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // vendored third-party build output
    "public/vendor/**",
    "scripts/.raw/**",
  ]),
]);

export default eslintConfig;
