import js from "@eslint/js";
import tseslint from "typescript-eslint";

export default tseslint.config(
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    ignores: ["node_modules/", "dist/", "output/", "coverage/", ".dependency-cruiser.cjs"],
  },
  {
    files: ["src/**/*.ts", "tests/**/*.ts"],
    rules: {
      // === Clean Code: Complexidade (Aula 21, Aula 02) ===
      "complexity": ["warn", 10],
      "max-lines-per-function": ["warn", { max: 50, skipBlankLines: true, skipComments: true }],
      "max-params": ["warn", 4],
      "max-depth": ["warn", 4],

      // === TypeScript strict ===
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_" }],
      "@typescript-eslint/explicit-function-return-type": "off",
      "@typescript-eslint/no-explicit-any": "warn",

      // === Boas práticas ===
      "no-console": ["warn", { allow: ["warn", "error"] }],
      "eqeqeq": ["error", "always"],
      "no-duplicate-imports": "error",
      "prefer-const": "error",
    },
  },
  {
    // Regras mais relaxadas para testes
    files: ["tests/**/*.ts"],
    rules: {
      "no-console": "off",
      "@typescript-eslint/no-explicit-any": "off",
      "max-lines-per-function": "off",
    },
  }
);
