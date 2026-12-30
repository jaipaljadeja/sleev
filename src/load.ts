import { globSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";
import * as z from "zod";
import * as schema from "./schema.ts";
import type { Data } from "./schema.ts";

const validID = /^[a-z0-9]+(-[a-z0-9]+)*(\/[a-z0-9]+(-[a-z0-9]+)*)*$/;

/** Reads every file and reports all problems at once, so one run is enough to fix a pull request. */
export function load(folder: string): { data: Data; problems: string[] } {
  const problems: string[] = [];
  const unread = new Set(globSync("**/*.*", { cwd: folder }).filter((file) => !file.endsWith(".DS_Store")));

  function read<T>(file: string, type: z.ZodType<T>): T | undefined {
    unread.delete(file);
    try {
      const result = type.safeParse(parse(readFileSync(join(folder, file), "utf8")));
      if (result.success) return result.data;
      for (const { path, message } of result.error.issues)
        problems.push([file, path.join("."), message].filter(Boolean).join(": "));
    } catch (error) {
      problems.push(`${file}: ${error instanceof Error ? error.message : String(error)}`);
    }
    return undefined;
  }

  /** The ID is the path without its first folder: products/axis-bank/atlas.yaml is axis-bank/atlas. */
  function readAll<T>(pattern: string, type: z.ZodType<T>): Record<string, T> {
    const records: Record<string, T> = {};
    for (const file of globSync(pattern, { cwd: folder }).sort()) {
      const id = file.slice(file.indexOf("/") + 1, -".yaml".length);
      if (!validID.test(id))
        problems.push(`${file}: use lowercase letters, numbers and hyphens in the file name`);
      const record = read(file, type);
      if (record) records[id] = record;
    }
    return records;
  }

  const data: Data = {
    issuers: readAll("issuers/*.yaml", schema.issuer),
    products: readAll("products/*/*.yaml", schema.product),
    locations: readAll("locations/{air,rail}/*.yaml", schema.location),
    loungeSets: readAll("lounge-sets/*/*.yaml", schema.loungeSet),
    networks: read("registries/networks.yaml", schema.networks) ?? [],
    variants: read("registries/variants.yaml", schema.variants) ?? [],
    categories: read("registries/categories.yaml", schema.categories) ?? [],
    programs: read("registries/programs.yaml", schema.programs) ?? [],
  };
  for (const file of unread)
    problems.push(`${file}: unexpected file, see the folder list in CONTRIBUTING.md`);
  return { data, problems };
}
