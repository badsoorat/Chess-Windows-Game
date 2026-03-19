'use strict';

/**
 * Generates build/icon.png (512×512, Linux) and build/icon.ico (Windows)
 * from build/icon.svg using sharp.
 *
 * Usage: node scripts/generate-icons.js
 */

const sharp  = require('sharp');
const fs     = require('fs');
const path   = require('path');

const ROOT    = path.join(__dirname, '..');
const SVG_SRC = path.join(ROOT, 'build', 'icon.svg');
const PNG_OUT = path.join(ROOT, 'build', 'icon.png');
const ICO_OUT = path.join(ROOT, 'build', 'icon.ico');

// Sizes embedded in the ICO (Windows uses 16, 32, 48, 256)
const ICO_SIZES = [16, 32, 48, 256];

async function main() {
  const svgBuf = fs.readFileSync(SVG_SRC);

  // ── 1. Linux PNG (512×512) ─────────────────────────────────
  await sharp(svgBuf)
    .resize(512, 512)
    .png({ compressionLevel: 9 })
    .toFile(PNG_OUT);
  console.log('✓  build/icon.png  (512×512)');

  // ── 2. Windows ICO (16, 32, 48, 256) ──────────────────────
  const pngBuffers = await Promise.all(
    ICO_SIZES.map(size =>
      sharp(svgBuf).resize(size, size).png().toBuffer()
    )
  );
  fs.writeFileSync(ICO_OUT, packIco(pngBuffers, ICO_SIZES));
  console.log(`✓  build/icon.ico  (${ICO_SIZES.join(', ')}px)`);
}

/**
 * Pack PNG buffers into an ICO file.
 * Modern ICO supports PNG-compressed entries (Vista+), so we embed
 * raw PNG data directly — no BMP conversion needed.
 */
function packIco(pngBuffers, sizes) {
  const HEADER    = 6;
  const DIR_ENTRY = 16;
  const dirSize   = sizes.length * DIR_ENTRY;
  const dataStart = HEADER + dirSize;

  const totalSize = dataStart + pngBuffers.reduce((s, b) => s + b.length, 0);
  const out = Buffer.alloc(totalSize);

  // Header
  out.writeUInt16LE(0, 0);            // Reserved
  out.writeUInt16LE(1, 2);            // Type: 1 = ICO
  out.writeUInt16LE(sizes.length, 4); // Image count

  let dataOffset = dataStart;
  sizes.forEach((size, i) => {
    const entry = HEADER + i * DIR_ENTRY;
    out.writeUInt8(size === 256 ? 0 : size, entry);     // Width  (0 = 256)
    out.writeUInt8(size === 256 ? 0 : size, entry + 1); // Height (0 = 256)
    out.writeUInt8(0, entry + 2);                        // Colour count (0 = >256)
    out.writeUInt8(0, entry + 3);                        // Reserved
    out.writeUInt16LE(1,  entry + 4);                   // Colour planes
    out.writeUInt16LE(32, entry + 6);                   // Bits per pixel
    out.writeUInt32LE(pngBuffers[i].length, entry + 8); // Data size
    out.writeUInt32LE(dataOffset, entry + 12);          // Data offset

    pngBuffers[i].copy(out, dataOffset);
    dataOffset += pngBuffers[i].length;
  });

  return out;
}

main().catch(err => { console.error(err); process.exit(1); });
