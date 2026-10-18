/**
 * IP kırmızı çizgi taraması: yasak marka adlarının kaynak/asset/arayüz metninde
 * geçmesini engeller (TESTING.md §6; belgeler hariç). CI adımı "npm run ip:check".
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const FORBIDDEN = [
  "cities: skylines",
  "cities skylines",
  "skylines ii",
  "paradox interactive",
  "paradox",
  "colossal order",
  "iceflake",
  "chirper"
];

const SCAN_DIRS = ["src", "scripts", "config", "tests", "public"];
const SCAN_FILES = ["index.html", "package.json", "tsconfig.json"];
const ALLOWED_EXT = new Set([
  ".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs",
  ".html", ".json", ".css", ".svg", ".txt"
]);
const SKIP_DIRS = new Set(["node_modules", "dist", "coverage", ".git", "playwright-report"]);

function* walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name)) {
        yield* walk(full);
      }
    } else {
      yield full;
    }
  }
}

const targets = [];
for (const dir of SCAN_DIRS) {
  try {
    if (statSync(join(process.cwd(), dir)).isDirectory()) {
      targets.push(...walk(join(process.cwd(), dir)));
    }
  } catch {
    // dizin yok: M0'da normal (config/ M1'de açılır)
  }
}
for (const file of SCAN_FILES) {
  try {
    if (statSync(join(process.cwd(), file)).isFile() && file !== "package-lock.json") {
      targets.push(join(process.cwd(), file));
    }
  } catch {
    // dosya yok: geç
  }
}

const offenders = [];
for (const file of targets) {
  const ext = file.slice(file.lastIndexOf(".")).toLowerCase();
  if (!ALLOWED_EXT.has(ext) || file.endsWith("package-lock.json")) continue;
  // İstisna: tarama gereci, yasak listeyi tanımlayabilmek için kendi dosyasındaki
  // adları *içermek zorundadır*. Bu dosya tarama dışındadır (TESTING §6 istisnası),
  // kural içerik dosyalarına (src, public, config) uygulanmaya devam eder.
  if (file.endsWith("ip-check.mjs")) continue;
  const text = readFileSync(file, "utf8").toLowerCase();
  for (const word of FORBIDDEN) {
    if (text.includes(word)) {
      offenders.push(`${file}: "${word}"`);
    }
  }
}

if (offenders.length > 0) {
  console.error("IP_CHECK_FAIL: yasak ad bulundu");
  for (const line of offenders) {
    console.error(` - ${line}`);
  }
  process.exit(1);
}
console.log("IP_CHECK_OK");
