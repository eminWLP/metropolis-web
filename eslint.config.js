import js from "@eslint/js";
import tseslint from "typescript-eslint";

export default tseslint.config(
  { ignores: ["dist/**", "node_modules/**", "coverage/**", "playwright-report/**"] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    // TS dosyalarında no-undef kapalıdır (typescript-eslint); Node araç betikleri için gerekli genelTanım.
    files: ["**/*.cjs", "**/*.mjs"],
    languageOptions: {
      ecmaVersion: "latest",
      globals: {
        module: "readonly",
        require: "readonly",
        process: "readonly",
        console: "readonly"
      }
    }
  },
  {
    rules: {
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_" }],
      // ip:check gibi araç betikleri konsola yazar; gürültü olmasın diye log serbest.
      "no-console": ["warn", { allow: ["log", "warn", "error"] }]
    }
  }
);
