import { isDeepStrictEqual } from "node:util";
import * as z from "zod";
import { type Catalogue, print } from "./catalogue.ts";

const withID = z.looseObject({ id: z.string() });
const location = withID.extend({ lounges: z.array(withID).optional() });

/** Some groups are published as a list and some by ID. Both become a map. */
const mapOf = <T extends { id: string }>(item: z.ZodType<T>) =>
  z
    .union([z.array(item), z.record(z.string(), item)])
    .transform((items) => new Map(Object.values(items).map((item) => [item.id, item])));
const records = mapOf(withID);

const groups = z.object({
  issuers: records,
  products: records,
  networks: records,
  variants: records,
  categories: records,
  programs: records,
  locations: mapOf(location),
  loungeSets: records,
});

/** Loose, so it can also read releases made with an older or newer schema. */
export const published = z.looseObject({ schemaVersion: z.string(), ...groups.shape });
type Published = z.infer<typeof published>;

const major = (file: Published) => file.schemaVersion.split(".")[0];
const loungeIDs = (file: Published) =>
  new Set([...file.locations.values()].flatMap(({ lounges = [] }) => lounges.map(({ id }) => id)));

export type Changes = { breaking: string[]; added: string[]; changed: string[] };

/** Apps store these IDs next to people's own cards, so an ID that was published can never go away. */
export function compare(before: Published, catalogue: Catalogue): Changes {
  const after = published.parse(JSON.parse(print(catalogue)));
  const changes: Changes = { breaking: [], added: [], changed: [] };

  if (major(before) !== major(after))
    changes.breaking.push("The major schema version changed. Publish it as a separate v2 instead.");

  for (const kind of groups.keyof().options) {
    for (const [id, item] of before[kind]) {
      const now = after[kind].get(id);
      if (!now) changes.breaking.push(`${kind}: ${id} was published and can't be removed or renamed`);
      else if (!isDeepStrictEqual(now, item)) changes.changed.push(`${kind}: ${id}`);
    }
    for (const id of after[kind].keys()) if (!before[kind].has(id)) changes.added.push(`${kind}: ${id}`);
  }
  for (const id of loungeIDs(before).difference(loungeIDs(after)))
    changes.breaking.push(`locations: lounge ${id} can't be removed, set its status to closed`);
  return changes;
}
