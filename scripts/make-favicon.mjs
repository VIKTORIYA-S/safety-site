import sharp from "sharp";

await sharp("src/assets/images/logo.png")
  .resize(64, 64, {
    fit: "contain",
    background: { r: 0, g: 0, b: 0, alpha: 0 },
  })
  .png()
  .toFile("public/favicon.png");

console.log("Готово: public/favicon.png");