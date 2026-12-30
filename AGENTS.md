# Sleev Catalogue

Card data in YAML, built into one JSON file. Read [CONTRIBUTING.md](CONTRIBUTING.md) before you touch `data/`.

Run `pnpm run format` and `pnpm test` before you finish. After changing `src/schema.ts`, run `pnpm run schema`, which updates the hints editors show.

## Data

- Never write a fact from memory. Open the bank's page, or leave it out.
- Set `verifiedAt` only for a page you opened today.
- Never rename or delete a file in `data/`. Its path is a permanent ID that apps save.

## Artwork

- Follow "Card artwork" in [CONTRIBUTING.md](CONTRIBUTING.md). Never add the original picture.

## Releases

- Run the Release workflow by hand. It stops if a released ID is missing.
- To take back a wrong ID, mark it `replaced` and add the right one.
- If a bank wants artwork gone, delete the SVG and its entry in `designs`, or the logo and its `logoSource`.

## Code

- Keep it small. No options nobody uses. The fields in `src/schema.ts` are the exception: some are there for later, so don't remove them.
- `src/schema.ts` checks one file. `src/rules.ts` checks files against each other.
- Never edit a reader in `src/readers.ts`. Installed apps depend on it.
- Add a test only if a bug there would break installed apps or let bad files in.
- Ask before adding a package.
