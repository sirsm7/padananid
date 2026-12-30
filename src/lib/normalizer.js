const TAGS_TO_REMOVE = [
  /\(KPM-MURID\)/g,
  /KPM-MURID/g,
  /\(KPM-GURU\)/g,
  /KPM-GURU/g,
  /\(KPM-PPD\)/g,
  /KPM-PPD/g,
  /\(MOE\)/g,
  /MOE/g,
];

export function normalizeName(name) {
  if (!name || typeof name !== "string") {
    return "";
  }

  let normalized = name.toUpperCase().split("@")[0];

  for (const tag of TAGS_TO_REMOVE) {
    normalized = normalized.replace(tag, "");
  }

  return normalized.replace(/\s+/g, " ").trim();
}

export function formatOU(rawOu) {
  if (!rawOu || typeof rawOu !== "string") {
    return "-";
  }

  const match = rawOu.match(/\d+$/);
  return match ? match[0] : rawOu;
}
