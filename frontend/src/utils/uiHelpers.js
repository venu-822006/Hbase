export function getSegmentClass(segment = "") {
  const s = String(segment).toLowerCase();
  if (s.includes("premium")) return "premium";
  if (s.includes("loyal")) return "loyal";
  if (s.includes("regular")) return "regular";
  if (s.includes("low")) return "low-value";
  return "";
}

const OWNER_COLORS = [
  { bg: "rgba(37, 99, 235, 0.14)", text: "#2563eb" },
  { bg: "rgba(124, 58, 237, 0.14)", text: "#7c3aed" },
  { bg: "rgba(5, 150, 105, 0.14)", text: "#059669" },
  { bg: "rgba(217, 119, 6, 0.14)", text: "#d97706" },
];

export function getOwnerBadge(name = "Priya Nair") {
  const parts = String(name).trim().split(/\s+/);
  const initials =
    parts.length >= 2
      ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
      : String(name).slice(0, 2).toUpperCase();
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) | 0;
  const palette = OWNER_COLORS[Math.abs(hash) % OWNER_COLORS.length];
  return { initials, ...palette };
}
