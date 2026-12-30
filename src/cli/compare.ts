import { readFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { findImages } from "../artwork.ts";
import { build } from "../catalogue.ts";
import { compare, published } from "../changes.ts";
import { artworkFolder, fail, loadChecked } from "./run.ts";

/** A Markdown list that starts closed, for GitHub. */
const section = (title: string, items: string[]) =>
  [
    `<details><summary>${title} (${items.length})</summary>`,
    "",
    ...items.slice(0, 300).map((item) => `- ${item}`),
    "",
    "</details>",
  ].join("\n");

const [file] = parseArgs({ allowPositionals: true }).positionals;
if (!file) fail(["give the older catalogue.json to compare with"]);

const before = published.parse(JSON.parse(readFileSync(file, "utf8")));
const data = loadChecked();
const after = build(data, findImages(data, artworkFolder), "next", new Date());
const { breaking, added, changed } = compare(before, after);

if (added.length) console.log(section("Added", added));
if (changed.length) console.log(section("Changed", changed));
if (breaking.length) fail(breaking);
if (!added.length && !changed.length) console.log("No changes to the data.");
