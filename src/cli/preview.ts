import { mkdirSync, readFileSync } from "node:fs";
import { dirname } from "node:path";
import { parseArgs } from "node:util";
import sharp from "sharp";
import { canvas, checkSVG, render } from "../artwork.ts";
import { fail } from "./run.ts";

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { card: { type: "string" }, out: { type: "string", default: "dist/preview.png" } },
});
const [file, picture] = positionals;
if (!file) fail(["give an SVG, and the picture to compare it with"]);

const svg = readFileSync(file, "utf8");
const problems = checkSVG(svg);
if (problems.length) fail(problems);

const drawn = await render(svg).png().toBuffer();
const sides = [drawn];

if (picture) {
  const [left = 0, top = 0, width, height] = values.card?.split(",").map(Number) ?? [];
  let original = sharp(picture).flatten().toColourspace("srgb");
  if (width && height) original = original.extract({ left, top, width, height });
  const cropped = await original.resize(canvas.width, canvas.height, { fit: "fill" }).png().toBuffer();
  // Brightened, because most card backgrounds differ by only a few shades.
  const difference = await sharp(cropped)
    .composite([{ input: drawn, blend: "difference" }])
    .removeAlpha()
    .png()
    .toBuffer();
  sides.unshift(cropped);
  sides.push(await sharp(difference).linear(6, 0).png().toBuffer());
}

mkdirSync(dirname(values.out), { recursive: true });
const gap = 40;
await sharp({
  create: {
    width: canvas.width,
    height: sides.length * (canvas.height + gap) - gap,
    channels: 3,
    background: "white",
  },
})
  .composite(sides.map((input, index) => ({ input, left: 0, top: index * (canvas.height + gap) })))
  .png()
  .toFile(values.out);
console.log(`✓ ${values.out}${picture ? ": picture, drawing, difference" : ""}`);
