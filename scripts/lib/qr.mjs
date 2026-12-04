/*
 * Minimal pure-JS QR Code generator (Byte mode, ECC Level M, Versions 1-4).
 * Returns a 2D boolean matrix (true = dark module) including quiet zone = 0.
 */

const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
{
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];
}
const gfMul = (a, b) => (a === 0 || b === 0 ? 0 : GF_EXP[GF_LOG[a] + GF_LOG[b]]);

function rsGenerator(degree) {
  let poly = [1];
  for (let i = 0; i < degree; i++) {
    const next = new Array(poly.length + 1).fill(0);
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], GF_EXP[i]);
    }
    poly = next;
  }
  return poly;
}

function rsRemainder(data, ecLen) {
  const gen = rsGenerator(ecLen);
  const res = new Uint8Array(data.length + ecLen);
  res.set(data);
  for (let i = 0; i < data.length; i++) {
    const coef = res[i];
    if (coef !== 0) {
      for (let j = 0; j < gen.length; j++) res[i + j] ^= gfMul(gen[j], coef);
    }
  }
  return res.slice(data.length);
}

// Version specs for ECC Level M: [size, dataCodewords, ecCodewordsPerBlock, numBlocks, alignPositions]
const SPECS = {
  1: [21, 16, 10, 1, []],
  2: [25, 28, 16, 1, [6, 18]],
  3: [29, 44, 26, 1, [6, 22]],
  4: [33, 64, 18, 2, [6, 26]],
};

export function generateQR(text) {
  const bytes = Buffer.from(text, "utf8");
  let ver = 1;
  while (ver <= 4) {
    const maxBytes = SPECS[ver][1] - 2; // 4-bit mode + 8-bit len + 4-bit term = 2 bytes overhead
    if (bytes.length <= maxBytes) break;
    ver++;
  }
  if (ver > 4) throw new Error(`QR text too long (${bytes.length} bytes)`);

  const [size, dataCap, ecPerBlock, blocks, align] = SPECS[ver];
  const bits = [];
  const pushBits = (val, len) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
  };

  pushBits(0b0100, 4); // Byte mode
  pushBits(bytes.length, 8);
  for (const b of bytes) pushBits(b, 8);
  const maxBits = dataCap * 8;
  pushBits(0, Math.min(4, maxBits - bits.length));
  while (bits.length % 8 !== 0) bits.push(0);
  const pads = [0xec, 0x11];
  for (let i = 0; bits.length < maxBits; i++) pushBits(pads[i % 2], 8);

  const codewords = new Uint8Array(dataCap);
  for (let i = 0; i < dataCap; i++) {
    let v = 0;
    for (let b = 0; b < 8; b++) v = (v << 1) | bits[i * 8 + b];
    codewords[i] = v;
  }

  // Split into blocks and compute ECC
  const blockSize = Math.floor(dataCap / blocks);
  const dataBlocks = [];
  const ecBlocks = [];
  for (let b = 0; b < blocks; b++) {
    const slice = codewords.slice(b * blockSize, (b + 1) * blockSize);
    dataBlocks.push(slice);
    ecBlocks.push(rsRemainder(slice, ecPerBlock));
  }

  const finalBytes = [];
  for (let i = 0; i < blockSize; i++) for (let b = 0; b < blocks; b++) finalBytes.push(dataBlocks[b][i]);
  for (let i = 0; i < ecPerBlock; i++) for (let b = 0; b < blocks; b++) finalBytes.push(ecBlocks[b][i]);

  // Matrix setup
  const mat = Array.from({ length: size }, () => new Int8Array(size).fill(-1)); // -1 = empty
  const isFunc = Array.from({ length: size }, () => new Uint8Array(size));

  const setMod = (r, c, val, func = true) => {
    if (r < 0 || r >= size || c < 0 || c >= size) return;
    mat[r][c] = val ? 1 : 0;
    if (func) isFunc[r][c] = 1;
  };

  const drawFinder = (r0, c0) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const r = r0 + dr, c = c0 + dc;
        if (r < 0 || r >= size || c < 0 || c >= size) continue;
        const in7 = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
        const onOuter = dr === 0 || dr === 6 || dc === 0 || dc === 6;
        const onInner = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
        setMod(r, c, in7 && (onOuter || onInner));
      }
    }
  };
  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  for (let i = 8; i < size - 8; i++) {
    setMod(6, i, i % 2 === 0);
    setMod(i, 6, i % 2 === 0);
  }

  if (align.length) {
    for (const r of align) {
      for (const c of align) {
        if ((r === 6 && c === 6) || (r === 6 && c === size - 7) || (r === size - 7 && c === 6)) continue;
        for (let dr = -2; dr <= 2; dr++) {
          for (let dc = -2; dc <= 2; dc++) {
            setMod(r + dr, c + dc, Math.abs(dr) === 2 || Math.abs(dc) === 2 || (dr === 0 && dc === 0));
          }
        }
      }
    }
  }

  // Reserve format info + dark module
  for (let i = 0; i < 9; i++) {
    if (i !== 6) { isFunc[8][i] = 1; isFunc[i][8] = 1; }
  }
  for (let i = 0; i < 8; i++) {
    isFunc[8][size - 1 - i] = 1;
    isFunc[size - 1 - i][8] = 1;
  }
  setMod(size - 8, 8, 1);

  // Place data bits
  const allBits = [];
  for (const byte of finalBytes) for (let b = 7; b >= 0; b--) allBits.push((byte >> b) & 1);
  let bitIdx = 0;
  let up = true;
  for (let col = size - 1; col >= 1; col -= 2) {
    if (col === 6) col--;
    for (let i = 0; i < size; i++) {
      const r = up ? size - 1 - i : i;
      for (const dc of [0, -1]) {
        const c = col + dc;
        if (!isFunc[r][c]) {
          mat[r][c] = bitIdx < allBits.length ? allBits[bitIdx++] : 0;
        }
      }
    }
    up = !up;
  }

  // Apply mask 0: (r + c) % 2 === 0
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (!isFunc[r][c] && (r + c) % 2 === 0) mat[r][c] ^= 1;
    }
  }

  // Format info for ECC M (00) + Mask 0 (000) -> 00000 -> BCH = 101010000010010
  const fmt = 0b101010000010010;
  const fmtBits = Array.from({ length: 15 }, (_, i) => (fmt >> (14 - i)) & 1);
  const coords1 = [[8,0],[8,1],[8,2],[8,3],[8,4],[8,5],[8,7],[8,8],[7,8],[5,8],[4,8],[3,8],[2,8],[1,8],[0,8]];
  const coords2 = [[size-1,8],[size-2,8],[size-3,8],[size-4,8],[size-5,8],[size-6,8],[size-7,8],[8,size-8],[8,size-7],[8,size-6],[8,size-5],[8,size-4],[8,size-3],[8,size-2],[8,size-1]];
  for (let i = 0; i < 15; i++) {
    mat[coords1[i][0]][coords1[i][1]] = fmtBits[i];
    mat[coords2[i][0]][coords2[i][1]] = fmtBits[i];
  }

  return mat.map((row) => Array.from(row, (v) => v === 1));
}
