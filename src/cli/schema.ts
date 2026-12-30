import { mkdirSync, writeFileSync } from "node:fs";
import * as z from "zod";
import * as schema from "../schema.ts";

const files = {
  issuer: schema.issuer,
  product: schema.product,
  location: schema.location,
  "lounge-set": schema.loungeSet,
  networks: schema.networks,
  variants: schema.variants,
  categories: schema.categories,
  programs: schema.programs,
};

mkdirSync("schema", { recursive: true });
for (const [name, type] of Object.entries(files)) {
  writeFileSync(`schema/${name}.json`, JSON.stringify(z.toJSONSchema(type), null, 2));
}
