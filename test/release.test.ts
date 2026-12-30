import assert from "node:assert/strict";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { findImages } from "../src/artwork.ts";
import { build, print } from "../src/catalogue.ts";
import { compare, published } from "../src/changes.ts";
import { load } from "../src/load.ts";
import { readers } from "../src/readers.ts";

const root = fileURLToPath(new URL("..", import.meta.url));
const { data } = load(`${root}data`);
const images = findImages(data, `${root}artwork`);
const at = new Date("2026-12-25T10:20:30.456Z");
const catalogue = build(data, images, "2026-12-25.1", at);
const lastRelease = () => published.parse(JSON.parse(print(catalogue)));
const [firstCard = ""] = Object.keys(data.products);

test("installed apps can read the printed file", () => {
  assert.deepEqual(JSON.parse(print(catalogue)), JSON.parse(JSON.stringify(catalogue)));
  for (const reader of readers) reader.parse(JSON.parse(print(catalogue)));
});

test("removing a published card is refused", () => {
  const { [firstCard]: _, ...products } = data.products;
  const changes = compare(lastRelease(), build({ ...data, products }, images, "next", at));
  assert.deepEqual(changes.breaking, [
    `products: ${firstCard} was published and can't be removed or renamed`,
  ]);
});

test("removing a published lounge is refused", () => {
  const airport = data.locations["air/del"]!;
  const locations = { ...data.locations, "air/del": { ...airport, lounges: airport.lounges!.slice(1) } };
  const changes = compare(lastRelease(), build({ ...data, locations }, images, "next", at));
  assert.deepEqual(changes.breaking, [
    `locations: lounge ${airport.lounges![0]!.id} can't be removed, set its status to closed`,
  ]);
});

test("a new major schema version is refused in the v1 file", () => {
  const changes = compare(lastRelease(), { ...catalogue, schemaVersion: "2.0.0" });
  assert.equal(changes.breaking.length, 1);
});
