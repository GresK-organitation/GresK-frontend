import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: ["app/**", "components/**", "hooks/**", "lib/**"],
    ignores: ["lib/api/**"],
    rules: {
      "no-restricted-globals": ["error", { name: "fetch", message: "Las peticiones viven en lib/api." }],
    },
  },
  {
    files: ["**/*.tsx"],
    rules: {
      // Una etiqueta sin su campo no le dice nada a un lector de pantalla: si solo rotula un grupo, es un <span>.
      "jsx-a11y/label-has-associated-control": ["error", { depth: 6, assert: "either" }],
      "jsx-a11y/alt-text": "error",
      "jsx-a11y/anchor-is-valid": "error",
      "jsx-a11y/aria-role": "error",
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "coverage/**",
    "playwright-report/**",
    "test-results/**",
  ]),
]);

export default eslintConfig;
