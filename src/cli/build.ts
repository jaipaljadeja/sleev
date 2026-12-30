import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { findImages, toAVIF } from "../artwork.ts";
import { build, print } from "../catalogue.ts";
import { artworkFolder, loadChecked } from "./run.ts";

const { values } = parseArgs({ options: { revision: { type: "string", default: "local" } } });
const folder = "dist/v1";

const data = loadChecked();
const images = findImages(data, artworkFolder);

rmSync(folder, { recursive: true, force: true });
mkdirSync(`${folder}/artwork`, { recursive: true });
writeFileSync(`${folder}/catalogue.json`, print(build(data, images, values.revision, new Date())));

await Promise.all(
  Array.from(images, ([path, name]) =>
    toAVIF(path, readFileSync(`${artworkFolder}/${path}.svg`)).toFile(`${folder}/artwork/${name}`),
  ),
);
console.log(`✓ ${folder}: catalogue.json and ${images.size} images`);
