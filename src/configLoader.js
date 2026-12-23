const fs = require("node:fs/promises");
const path = require("node:path");

const OWNER = "Quiicki";
const REPO = "KGP-bot";
const BRANCH = "main";
const TIMEOUT_MS = 5000;

const TARGETS = {
  "bot-roles": "config/bot-roles.json",
  "roles": "config/roles.json",
};

async function fetchRemoteJson(filePath) {
  const url = `https://raw.githubusercontent.com/${OWNER}/${REPO}/${BRANCH}/${filePath}?t=${Date.now()}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const res = await fetch(url, { signal: controller.signal, cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (!data || typeof data !== "object" || Array.isArray(data)) {
      throw new Error("Niepoprawny format JSON (oczekiwano obiektu).");
    }
    return data;
  } finally {
    clearTimeout(timer);
  }
}

async function loadLocalJson(filePath) {
  const fullPath = path.join(process.cwd(), filePath);
  const raw = await fs.readFile(fullPath, "utf8");
  return JSON.parse(raw);
}

async function saveLocalCache(filePath, data) {
  const fullPath = path.join(process.cwd(), filePath);
  await fs.mkdir(path.dirname(fullPath), { recursive: true });
  await fs.writeFile(fullPath, JSON.stringify(data, null, 2) + "\n", "utf8");
}

async function loadConfig(target, { syncLocalCache = true } = {}) {
  const filePath = TARGETS[target];
  if (!filePath) throw new Error(`Nieznany target configu: ${target}`);

  try {
    const data = await fetchRemoteJson(filePath);
    if (syncLocalCache) {
      await saveLocalCache(filePath, data).catch((err) => {
        console.warn(`[config] Nie udało się zapisać lokalnej kopii ${filePath}: ${err.message}`);
      });
    }
    console.log(`[config] Załadowano ${filePath} z GitHuba.`);
    return { data, source: "remote" };
  } catch (err) {
    console.warn(
      `[config] Nie udało się pobrać ${filePath} z GitHuba (${err.message}). Używam lokalnego pliku.`
    );
    const data = await loadLocalJson(filePath);
    return { data, source: "local" };
  }
}

module.exports = { loadConfig };
