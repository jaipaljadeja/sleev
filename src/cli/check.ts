import * as z from "zod";
import { build, print } from "../catalogue.ts";
import { readers } from "../readers.ts";
import { findArtworkProblems, findImages } from "../artwork.ts";
import { artworkFolder, fail, loadChecked } from "./run.ts";

const data = loadChecked();
const artwork = await findArtworkProblems(data, artworkFolder);
if (artwork.length) fail(artwork);
const catalogue = build(data, findImages(data, artworkFolder), "check", new Date());

for (const reader of readers) {
  const { error } = reader.safeParse(catalogue);
  if (error) fail([`installed apps can't read the file\n${z.prettifyError(error)}`]);
}

// Every phone downloads and reads the whole file. Past this size, split it before adding more.
const megabytes = Buffer.byteLength(print(catalogue)) / 1_000_000;
if (megabytes > 2) fail([`the file is ${megabytes.toFixed(1)} MB, the limit is 2 MB`]);

const count = (record: object) => Object.keys(record).length;
console.log(
  `✓ ${count(catalogue.issuers)} banks, ${count(catalogue.products)} cards, ${count(catalogue.locations)} airports and stations, ${megabytes.toFixed(2)} MB`,
);
