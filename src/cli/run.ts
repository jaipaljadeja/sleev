import { fileURLToPath } from "node:url";
import { load } from "../load.ts";
import { findProblems } from "../rules.ts";
import type { Data } from "../schema.ts";

export const dataFolder = fileURLToPath(new URL("../../data", import.meta.url));
export const artworkFolder = fileURLToPath(new URL("../../artwork", import.meta.url));

export function fail(problems: string[]): never {
  for (const problem of problems)
    console.error(process.env["GITHUB_ACTIONS"] ? `::error::${problem}` : `✗ ${problem}`);
  console.error(`\n${problems.length} problem${problems.length === 1 ? "" : "s"} found.`);
  process.exit(1);
}

export function loadChecked(): Data {
  const { data, problems } = load(dataFolder);
  if (problems.length) fail(problems);
  const broken = findProblems(data);
  if (broken.length) fail(broken);
  return data;
}
