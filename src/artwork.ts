import { existsSync, globSync, readFileSync } from "node:fs";
import { Parser } from "htmlparser2";
import sharp from "sharp";
import type { Data } from "./schema.ts";

/** The shape of a real card, 85.6 × 53.98 mm. */
export const canvas = { width: 1586, height: 1000 };
const cardViewBox = `0 0 ${canvas.width} ${canvas.height}`;
const shapes = new Set(
  "svg defs g path rect circle ellipse line polyline polygon linearGradient radialGradient stop clipPath mask use".split(
    " ",
  ),
);

/** The pictures come from strangers' pull requests, so only plain shapes get in. */
export function checkSVG(svg: string, isCard = false): string[] {
  const problems = new Set<string>();
  if (Buffer.byteLength(svg) > 20_000) problems.add("is over 20 KB, use fewer and simpler shapes");

  const refuseExtras = () => problems.add("can't have comments, a doctype or an XML header");
  const parser = new Parser(
    {
      onopentag(tag, attributes) {
        if (!shapes.has(tag)) problems.add(`can't use <${tag}>`);
        if (tag === "svg" && !attributes["viewBox"]) problems.add("needs a viewBox");
        if (tag === "svg" && isCard && attributes["viewBox"] !== cardViewBox)
          problems.add(`needs viewBox="${cardViewBox}"`);

        for (const [name, value] of Object.entries(attributes)) {
          const isLink = /(^|:)href$/i.test(name) && !value.startsWith("#");
          if (isLink || /^(on|style$)/i.test(name) || /url\((?!#)/i.test(value))
            problems.add("can't have scripts, style attributes or links to other files");
        }
      },
      ontext(text) {
        if (text.trim()) problems.add("can't have text");
      },
      oncomment: refuseExtras,
      onprocessinginstruction: refuseExtras,
    },
    { xmlMode: true },
  );
  parser.end(svg);
  return [...problems];
}

export const render = (svg: string | Buffer, width = canvas.width) =>
  sharp(Buffer.from(svg)).resize(width, Math.round((width * canvas.height) / canvas.width), { fit: "fill" });

const logos = ["symbol.svg", "logo.svg", "logo-white.svg"];

/** Three times the size in the app, for the sharpest iPhone screens. */
const sizes = {
  cards: { width: 1200, height: 756, fit: "fill" },
  banks: { width: 270, height: 72, fit: "inside" },
} as const;

/** The published images: "cards/axis-bank/atlas/bg" becomes "axis-bank-atlas-bg.avif". */
export function findImages(data: Data, folder: string): Map<string, string> {
  const cards = Object.entries(data.products).flatMap(([id, { designs = [] }]) =>
    designs.map((design) => `cards/${id}/${design.id}`),
  );
  const logos = Object.keys(data.issuers)
    .flatMap((id) => [`banks/${id}/logo`, `banks/${id}/logo-white`])
    .filter((path) => existsSync(`${folder}/${path}.svg`));

  return new Map([...cards, ...logos].map((path) => [path, `${path.split("/").slice(1).join("-")}.avif`]));
}

export const toAVIF = (path: string, svg: Buffer) =>
  sharp(svg)
    .resize(path.startsWith("cards/") ? sizes.cards : sizes.banks)
    .avif({ quality: 80 });

async function checkFile(path: string, isCard: boolean): Promise<string[]> {
  const svg = readFileSync(path, "utf8");
  const problems = checkSVG(svg, isCard);
  if (problems.length) return problems;
  try {
    const { isOpaque } = await sharp(Buffer.from(svg)).stats();
    return isCard && !isOpaque ? ["must fill the whole canvas"] : [];
  } catch (error) {
    return [error instanceof Error ? error.message : String(error)];
  }
}

export async function findArtworkProblems(data: Data, folder: string): Promise<string[]> {
  const problems: string[] = [];
  const files = new Set(globSync("**/*.*", { cwd: folder }).filter((file) => !file.endsWith(".DS_Store")));

  const use = async (file: string, isCard: boolean) => {
    if (!files.delete(file)) return problems.push(`artwork/${file} is missing`);
    problems.push(
      ...(await checkFile(`${folder}/${file}`, isCard)).map((problem) => `artwork/${file}: ${problem}`),
    );
  };

  for (const [id, product] of Object.entries(data.products)) {
    for (const design of product.designs ?? []) await use(`cards/${id}/${design.id}.svg`, true);
  }
  for (const [id, issuer] of Object.entries(data.issuers)) {
    const own = logos.map((name) => `banks/${id}/${name}`).filter((file) => files.has(file));
    if (own.length && !issuer.logoSource) problems.push(`issuers/${id}: logoSource is missing`);
    if (issuer.logoSource && !own.length) problems.push(`issuers/${id}: has a logoSource but no logo`);
    for (const file of own) await use(file, false);
  }
  for (const file of files) problems.push(`artwork/${file}: unexpected file, see CONTRIBUTING.md`);
  return problems;
}
