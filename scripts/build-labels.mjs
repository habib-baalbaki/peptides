import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { generateQR } from "./lib/qr.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT_DIR = path.join(ROOT, "social-media", "labels");
fs.mkdirSync(OUT_DIR, { recursive: true });
const LOGO_B64 = fs.readFileSync(path.join(ROOT, "scripts", "lib", "nxt-logo-b64.txt"), "utf8").trim();

const BATCH = "XN2601HYP";
const EXP = "05/2028";

const LABELS = [
  {
    id: "ghk-cu",
    file: "ghk-cu-50mg",
    title: "GHK-CU",
    strength: "50MG",
    code: "NX-GHK-050",
    // Coral-rose to violet metallic foil gradient
    stops: ["#f9a8a0", "#ef7d75", "#d946ef", "#9333ea", "#5c35b1", "#c4b5fd"],
    url: "https://nxtcanada.ca/products/ghk-cu",
  },
  {
    id: "tesamorelin",
    file: "tesamorelin-5mg",
    title: "TESAMORELIN",
    strength: "5MG",
    code: "NX-TES-005",
    stops: ["#bef264", "#8cc63f", "#4d7c0f", "#a3e635", "#65a30d"],
    url: "https://nxtcanada.ca/products/tesamorelin",
  },
  {
    id: "ipamorelin",
    file: "ipamorelin-5mg",
    title: "IPAMORELIN",
    strength: "5MG",
    code: "NX-IPA-005",
    stops: ["#fdba74", "#d9623b", "#9a3412", "#fb923c", "#c2410c"],
    url: "https://nxtcanada.ca/products/ipamorelin",
  },
  {
    id: "bpc157",
    file: "bpc157-10mg",
    title: "BPC-157",
    strength: "10MG",
    code: "NX-BPC-010",
    stops: ["#bae6fd", "#5aa9e6", "#1d4ed8", "#7dd3fc", "#2563eb"],
    url: "https://nxtcanada.ca/products/bpc157",
  },
  {
    id: "tb500",
    file: "tb500-10mg",
    title: "TB500",
    strength: "10MG",
    code: "NX-TB-010",
    stops: ["#f472b6", "#8a1f4c", "#4c0519", "#be185d", "#831843"],
    url: "https://nxtcanada.ca/products/tb500",
  },
  {
    id: "ss31",
    file: "ss31-10mg",
    title: "SS-31",
    strength: "10MG",
    code: "NX-SS31-010",
    stops: ["#e7e5e4", "#9ca3af", "#57534e", "#d6d3d1", "#78716c"],
    url: "https://nxtcanada.ca/products/ss31",
  },
  {
    id: "dsip",
    file: "dsip-5mg",
    title: "DSIP",
    strength: "5MG",
    code: "NX-DSIP-005",
    stops: ["#fca5a5", "#dc2626", "#7f1d1d", "#ef4444", "#991b1b"],
    url: "https://nxtcanada.ca/products/dsip",
  },
  {
    id: "selank",
    file: "selank-10mg",
    title: "SELANK",
    strength: "10MG",
    code: "NX-SEL-010",
    stops: ["#f9a8d4", "#b8528a", "#701a75", "#e879f9", "#9d174d"],
    url: "https://nxtcanada.ca/products/selank",
  },
  {
    id: "semax",
    file: "semax-10mg",
    title: "SEMAX",
    strength: "10MG",
    code: "NX-SEM-010",
    stops: ["#93c5fd", "#2f6fb5", "#1e3a8a", "#60a5fa", "#1d4ed8"],
    url: "https://nxtcanada.ca/products/semax",
  },
];

function wavePaths() {
  const lines = [];
  for (let i = 0; i < 16; i++) {
    const dy = i * 2.2;
    const op = (0.14 + (i % 4) * 0.03).toFixed(2);
    lines.push(
      `<path d="M 0 ${26 + dy} C 65 ${8 + dy}, 115 ${46 + dy}, 185 ${24 + dy} S 240 ${12 + dy}, 256 ${26 + dy}" fill="none" stroke="#94a3b8" stroke-width="0.65" opacity="${op}"/>`
    );
  }
  return lines.join("\n      ");
}

function qrSvg(url, x, y, size) {
  const mat = generateQR(url);
  const n = mat.length;
  const mod = size / n;
  let rects = `<rect x="${x - 4}" y="${y - 4}" width="${size + 8}" height="${size + 8}" fill="#ffffff" rx="2"/>`;
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (mat[r][c]) {
        rects += `<rect x="${(x + c * mod).toFixed(2)}" y="${(y + r * mod).toFixed(2)}" width="${(mod + 0.05).toFixed(2)}" height="${(mod + 0.05).toFixed(2)}" fill="#111827"/>`;
      }
    }
  }
  return rects;
}

function buildLabelSvg(item, inline = false) {
  const gradId = `titleGrad_${item.id}`;
  const logoGradId = `logoFoil_${item.id}`;
  const logoMaskId = `logoMask_${item.id}`;
  const whiteFilterId = `toWhite_${item.id}`;
  const bandId = `bandGrad_${item.id}`;
  const bgId = `bgGrad_${item.id}`;
  const clipId = `labelClip_${item.id}`;

  const titleFill = `url(#${gradId})`;
  const titleStops = item.stops
    .map((c, idx) => {
      const pct = Math.round((idx / (item.stops.length - 1)) * 100);
      return `<stop offset="${pct}%" stop-color="${c}"/>`;
    })
    .join("\n      ");

  const titleFontSize =
    item.title.length >= 11 ? 21 : item.title.length >= 9 ? 23.5 : 26;

  const sizeAttrs = inline
    ? `width="50mm" height="22mm" viewBox="0 0 500 220"`
    : `xmlns="http://www.w3.org/2000/svg" width="50mm" height="22mm" viewBox="0 0 500 220"`;

  return `<svg ${sizeAttrs}>
  <defs>
    <clipPath id="${clipId}">
      <rect x="1" y="1" width="498" height="218" rx="12" ry="12"/>
    </clipPath>
    <linearGradient id="${bgId}" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#f8f9fb"/>
      <stop offset="50%" stop-color="#f1f3f6"/>
      <stop offset="100%" stop-color="#e9ecf1"/>
    </linearGradient>
    <linearGradient id="${bandId}" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#cfd4dc" stop-opacity="0.9"/>
      <stop offset="70%" stop-color="#e2e6ec" stop-opacity="0.65"/>
      <stop offset="100%" stop-color="#f1f3f6" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="${logoGradId}" x1="0%" y1="0%" x2="100%" y2="35%">
      <stop offset="0%" stop-color="#334155"/>
      <stop offset="22%" stop-color="#94a3b8"/>
      <stop offset="40%" stop-color="#64748b"/>
      <stop offset="55%" stop-color="#0ea5e9"/>
      <stop offset="72%" stop-color="#8b5cf6"/>
      <stop offset="88%" stop-color="#cbd5e1"/>
      <stop offset="100%" stop-color="#1e293b"/>
    </linearGradient>
    <filter id="${whiteFilterId}">
      <feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 1 0"/>
    </filter>
    <mask id="${logoMaskId}">
      <image href="data:image/png;base64,${LOGO_B64}" x="62" y="24" width="124" height="32" preserveAspectRatio="xMidYMid meet" filter="url(#${whiteFilterId})"/>
    </mask>
    <linearGradient id="${gradId}" x1="0%" y1="0%" x2="100%" y2="30%">
      ${titleStops}
    </linearGradient>
  </defs>

  <g clip-path="url(#${clipId})">
    <!-- Base Pearl Background -->
    <rect x="0" y="0" width="500" height="220" fill="url(#${bgId})"/>

    <!-- Subtle Wave Ribbon on Left -->
    <g>
      ${wavePaths()}
    </g>

    <!-- Original NX/T Logo Mark with Reflective Metallic Foil -->
    <rect x="62" y="24" width="124" height="32" fill="url(#${logoGradId})" mask="url(#${logoMaskId})"/>

    <!-- Metallic Product Name Band -->
    <rect x="0" y="84" width="252" height="36" fill="url(#${bandId})"/>

    <!-- Product Name (Reflective Metallic Foil + Subtle Specular Edge) -->
    <text x="124" y="109.7" text-anchor="middle" font-family="'Segoe UI', Arial, Helvetica, sans-serif" font-weight="800" font-size="${titleFontSize}" letter-spacing="0.4" fill="#ffffff" opacity="0.7">${item.title}</text>
    <text x="124" y="109" text-anchor="middle" font-family="'Segoe UI', Arial, Helvetica, sans-serif" font-weight="800" font-size="${titleFontSize}" letter-spacing="0.4" fill="${titleFill}">${item.title}</text>

    <!-- Strength + Compliance (Left Bottom) -->
    <text x="124" y="156" text-anchor="middle" font-family="'Segoe UI', Arial, Helvetica, sans-serif" font-weight="800" font-size="18" fill="#111827">${item.strength}</text>
    <text x="124" y="175" text-anchor="middle" font-family="'Segoe UI', Arial, Helvetica, sans-serif" font-weight="600" font-size="9.2" fill="#1f2937">Research Use Only</text>
    <text x="124" y="191" text-anchor="middle" font-family="'Segoe UI', Arial, Helvetica, sans-serif" font-weight="500" font-size="8.4" fill="#374151">Manufactured in GMP-Compliant Facility</text>

    <!-- Subtle vertical divider -->
    <line x1="254" y1="14" x2="254" y2="206" stroke="#d1d5db" stroke-width="0.6" stroke-dasharray="2,2"/>

    <!-- Right-Center: Union Jack + Manufacturer Block -->
    <g transform="translate(314, 23)">
      <circle cx="0" cy="0" r="6.5" fill="#012169"/>
      <clipPath id="uk_${item.id}"><circle cx="0" cy="0" r="6.5"/></clipPath>
      <g clip-path="url(#uk_${item.id})">
        <path d="M -7 -7 L 7 7 M 7 -7 L -7 7" stroke="#ffffff" stroke-width="2.2"/>
        <path d="M -7 -7 L 7 7 M 7 -7 L -7 7" stroke="#c8102e" stroke-width="1"/>
        <path d="M 0 -7 L 0 7 M -7 0 L 7 0" stroke="#ffffff" stroke-width="3"/>
        <path d="M 0 -7 L 0 7 M -7 0 L 7 0" stroke="#c8102e" stroke-width="1.6"/>
      </g>
    </g>
    <g text-anchor="middle" font-family="'Segoe UI', Arial, Helvetica, sans-serif" fill="#111827" font-size="7.3">
      <text x="314" y="42" font-weight="600">Manufactured by</text>
      <text x="314" y="52" font-weight="700">NXT GmbH</text>
      <text x="314" y="62">UK Clinical Distribution</text>
      <text x="314" y="72" font-weight="700">NXT</text>
      <text x="314" y="82">London, United Kingdom</text>
      <text x="314" y="94" font-weight="600" font-size="7">Product Code: ${item.code}</text>
    </g>

    <!-- Right-Top: Snowflake + Storage Instructions -->
    <g transform="translate(425, 23)" stroke="#1e293b" stroke-width="1.1" stroke-linecap="round">
      <line x1="0" y1="-6" x2="0" y2="6"/>
      <line x1="-5.2" y1="-3" x2="5.2" y2="3"/>
      <line x1="-5.2" y1="3" x2="5.2" y2="-3"/>
    </g>
    <text x="425" y="42" text-anchor="middle" font-family="'Segoe UI', Arial, Helvetica, sans-serif" font-weight="700" font-size="7.6" fill="#111827">Keep Refrigerated</text>
    <g font-family="'Segoe UI', Arial, Helvetica, sans-serif" font-size="6.8" fill="#1f2937">
      <text x="378" y="59">&#8226; 2&#176;C to 8&#176;C</text>
      <text x="378" y="71">&#8226; Keep in original carton until use</text>
      <text x="378" y="83">&#8226; Keep out of reach of children</text>
    </g>

    <!-- Right-Bottom-Center: Batch & Expiry -->
    <g text-anchor="middle" font-family="'Segoe UI', Arial, Helvetica, sans-serif" fill="#111827" font-size="8.8">
      <text x="322" y="158" font-weight="600">Batch: ${BATCH}</text>
      <text x="322" y="174" font-weight="600">EXP: ${EXP}</text>
    </g>

    <!-- Right-Bottom-Right: Scannable QR Code -->
    ${qrSvg(item.url, 405, 128, 66)}
  </g>

  <!-- Outer Rounded Die-Cut Border -->
  <rect x="1" y="1" width="498" height="218" rx="12" ry="12" fill="none" stroke="#cbd5e1" stroke-width="1"/>
</svg>`;
}

for (const item of LABELS) {
  const svg = buildLabelSvg(item, false);
  fs.writeFileSync(path.join(OUT_DIR, `${item.file}.svg`), svg, "utf8");
}

// Also build a print-ready HTML sheet at exact 50mm x 22mm physical size
const sheetHtml = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>NXT Vial Labels — 50mm x 22mm Print Sheet</title>
<style>
  @page { size: letter portrait; margin: 10mm; }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    padding: 12mm;
    font-family: "Segoe UI", Arial, sans-serif;
    background: #ffffff;
    color: #111827;
  }
  .meta {
    margin-bottom: 8mm;
    font-size: 11px;
    color: #475569;
  }
  .meta h1 { margin: 0 0 2mm; font-size: 15px; color: #0f172a; }
  .grid {
    display: grid;
    grid-template-columns: repeat(3, 50mm);
    gap: 5mm;
  }
  .label-wrap {
    width: 50mm;
    height: 22mm;
  }
  @media print {
    body { padding: 0; }
    .meta { display: none; }
  }
</style>
</head>
<body>
  <div class="meta">
    <h1>NXT Peptides — 50 mm × 22 mm Vial Labels (9 Products)</h1>
    <p>Print at <strong>100% scale</strong> (Actual Size). Each label is exactly 50 mm × 22 mm. Batch: ${BATCH} · EXP: ${EXP}.</p>
  </div>
  <div class="grid">
    ${LABELS.map((item) => `<div class="label-wrap">${buildLabelSvg(item, true)}</div>`).join("\n    ")}
  </div>
</body>
</html>`;

fs.writeFileSync(path.join(OUT_DIR, "print-sheet.html"), sheetHtml, "utf8");
console.log(`Generated ${LABELS.length} SVG labels + print-sheet.html in ${OUT_DIR}`);
