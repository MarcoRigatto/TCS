export const STATUS = ["Não iniciada", "Aprendendo", "Em prática", "Dominada"];
export const DIFICULDADES = ["Iniciante", "Intermediária", "Avançada"];
export const TIPOS_FONTE = ["Guitar Pro", "PDF", "Site externo", "YouTube", "Songsterr", "Ultimate Guitar", "Outro"];

export function normalizar(valor) {
  return String(valor ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").trim().toLowerCase();
}

export function classeStatus(status) {
  return {
    "Aprendendo": "status-aprendendo",
    "Dominada": "status-dominada",
    "Em prática": "status-em-pratica",
    "Não iniciada": "status-nao-iniciada"
  }[status] || "status-nao-iniciada";
}

export function urlValida(valor) {
  try { return ["http:", "https:"].includes(new URL(valor).protocol); }
  catch { return false; }
}

export function hostDaUrl(url) {
  try { return new URL(url).hostname.replace(/^www\./, ""); }
  catch { return url; }
}

// Sugere o tipo da fonte a partir do endereço colado pelo usuário.
export function detectarTipoFonte(url) {
  let endereco;
  try { endereco = new URL(url); } catch { return ""; }
  const host = endereco.hostname.toLowerCase();
  const caminho = endereco.pathname.toLowerCase();
  if (host.includes("youtube.com") || host === "youtu.be") return "YouTube";
  if (host.includes("songsterr.com")) return "Songsterr";
  if (host.includes("ultimate-guitar.com")) return "Ultimate Guitar";
  if (caminho.endsWith(".pdf")) return "PDF";
  if (/\.(gp|gp3|gp4|gp5|gpx|ptb)$/.test(caminho)) return "Guitar Pro";
  return "Site externo";
}

export function iniciais(texto) {
  const palavras = String(texto ?? "").trim().split(/\s+/).filter(Boolean);
  return (palavras[0]?.[0] || "♪") + (palavras[1]?.[0] || "");
}

export function formatarData(iso) {
  const data = new Date(iso);
  if (Number.isNaN(data.getTime())) return "";
  return data.toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" });
}

let contador = 0;
export function novaChave() {
  contador += 1;
  return `k${Date.now().toString(36)}${contador}`;
}
