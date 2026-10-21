import sharp from "sharp";
import fs from "node:fs";
import path from "node:path";

const dir = "src/assets/images";

// Сжимаем карточки разделов (...-teachers, ...-parents, ...-kids) и логотип
const files = fs.readdirSync(dir).filter((name) => {
  return (
    name.endsWith(".png") &&
    (/-(teachers|parents|kids)\.png$/.test(name) || name === "logo.png")
  );
});

for (const name of files) {
  const input = path.join(dir, name);
  const output = path.join(dir, name.replace(".png", ".webp"));
  const width = name === "logo.png" ? 200 : 800;

  await sharp(input)
    .resize({ width, withoutEnlargement: true })
    .webp({ quality: 78 })
    .toFile(output);

  const before = Math.round(fs.statSync(input).size / 1024);
  const after = Math.round(fs.statSync(output).size / 1024);
  console.log(`${name}: ${before} KB -> ${after} KB`);
}