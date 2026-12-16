import sharp from "sharp";
import fs from "node:fs";

const file = "src/assets/images/logo.webp";

// Сначала читаем файл целиком в память, чтобы Windows не держал его открытым
const input = fs.readFileSync(file);
const before = Math.round(input.length / 1024);

// Уменьшаем логотип до ширины 200 пикселей (в шапке он показывается шириной 70)
const buffer = await sharp(input)
  .resize({ width: 200, withoutEnlargement: true })
  .webp({ quality: 80 })
  .toBuffer();

fs.writeFileSync(file, buffer);
console.log(`logo.webp: ${before} KB -> ${Math.round(buffer.length / 1024)} KB`);