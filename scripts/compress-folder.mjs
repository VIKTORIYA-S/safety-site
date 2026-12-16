import sharp from "sharp";
import fs from "node:fs";

const dir = "src/assets/images";

// Какие картинки сжимаем и до какой ширины (в пикселях)
const jobs = [
  { name: "folder", width: 840 },
];

for (const { name, width } of jobs) {
  const input = `${dir}/${name}.png`;
  const output = `${dir}/${name}.webp`;

  await sharp(input)
    .resize({ width, withoutEnlargement: true })
    .webp({ quality: 80 })
    .toFile(output);

  const before = Math.round(fs.statSync(input).size / 1024);
  const after = Math.round(fs.statSync(output).size / 1024);
  console.log(`${name}.png: ${before} KB -> ${after} KB`);
}