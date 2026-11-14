const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

const out = path.resolve(__dirname, '../apps/mobile/assets');
fs.mkdirSync(out, { recursive: true });

const svg = fs.readFileSync(path.join(__dirname, 'logo-mark.svg'));

async function main() {
  await sharp(svg).resize(1024, 1024).png().toFile(path.join(out, 'icon.png'));
  await sharp(svg).resize(512, 512).png().toFile(path.join(out, 'splash-icon.png'));
  await sharp(svg).resize(64, 64).png().toFile(path.join(out, 'favicon.png'));

  // Android adaptive foreground: mark scaled into the safe zone on transparency.
  await sharp({ create: { width: 1024, height: 1024, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite([{ input: await sharp(svg).resize(680, 680).png().toBuffer(), gravity: 'centre' }])
    .png()
    .toFile(path.join(out, 'android-icon-foreground.png'));

  await sharp({ create: { width: 1024, height: 1024, channels: 4, background: '#4B0C91' } })
    .png()
    .toFile(path.join(out, 'android-icon-background.png'));

  await sharp(svg).resize(256, 256).greyscale().png().toFile(path.join(out, 'android-icon-monochrome.png'));
  console.log('Brand assets generated in', out);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
