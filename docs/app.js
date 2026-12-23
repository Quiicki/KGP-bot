const OWNER = "Quiicki";
const REPO = "KGP-bot";
const BRANCH = "main";

const FILES = {
  "bot-roles": "config/bot-roles.json",
  "roles": "config/roles.json"
};

const selectEl = document.getElementById("fileSelect");
const editorEl = document.getElementById("editor");
const statusEl = document.getElementById("status");

function setStatus(msg, isError = false) {
  statusEl.textContent = msg;
  statusEl.style.borderLeft = `4px solid ${isError ? "#ef4444" : "#22c55e"}`;
}

async function loadFile() {
  const key = selectEl.value;
  const path = FILES[key];
  const url = `https://raw.githubusercontent.com/${OWNER}/${REPO}/${BRANCH}/${path}?t=${Date.now()}`;
  setStatus(`Pobieranie ${path}...`);
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const text = await res.text();
    const parsed = JSON.parse(text);
    editorEl.value = JSON.stringify(parsed, null, 2) + "\n";
    setStatus(`Wczytano ${path}.`);
  } catch (err) {
    setStatus(`Błąd wczytywania ${path}: ${err.message}`, true);
  }
}

function validateAndFormat() {
  try {
    const parsed = JSON.parse(editorEl.value);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new Error("JSON musi być obiektem.");
    }
    editorEl.value = JSON.stringify(parsed, null, 2) + "\n";
    setStatus("JSON poprawny i sformatowany.");
    return true;
  } catch (err) {
    setStatus(`Niepoprawny JSON: ${err.message}`, true);
    return false;
  }
}

document.getElementById("reloadBtn").addEventListener("click", loadFile);
document.getElementById("formatBtn").addEventListener("click", validateAndFormat);
selectEl.addEventListener("change", loadFile);

document.getElementById("copyBtn").addEventListener("click", async () => {
  if (!validateAndFormat()) return;
  await navigator.clipboard.writeText(editorEl.value.trim());
  setStatus("Skopiowano JSON do schowka. Wklej go w Actions -> Update bot config -> Run workflow.");
});

loadFile();
