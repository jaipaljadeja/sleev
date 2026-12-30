import type { Data, Design, Issuer, Location, LoungeSet, Product } from "./schema.ts";
import { schemaVersion } from "./schema.ts";

type WithID<T> = Record<string, { id: string } & T>;

/** File names in the published artwork folder. */
type PublishedIssuer = Issuer & { logo: string | undefined; logoWhite: string | undefined };
type PublishedProduct = Omit<Product, "designs"> & {
  designs: (Design & { image: string | undefined })[] | undefined;
};

/** The published file. */
export type Catalogue = {
  schemaVersion: string;
  revision: string;
  generatedAt: string;
  issuers: WithID<PublishedIssuer>;
  products: WithID<PublishedProduct>;
  networks: Data["networks"];
  variants: Data["variants"];
  categories: Data["categories"];
  programs: Data["programs"];
  locations: WithID<Location>;
  loungeSets: WithID<LoungeSet>;
};

function byKey<T, U>(record: Record<string, T>, publish: (value: T, id: string) => U): WithID<U> {
  const entries = Object.entries(record).sort(([a], [b]) => (a < b ? -1 : 1));
  return Object.fromEntries(entries.map(([id, value]) => [id, { id, ...publish(value, id) }]));
}

const byID = <T extends { id: string }>(list: T[]) => list.toSorted((a, b) => (a.id < b.id ? -1 : 1));

export function build(data: Data, images: Map<string, string>, revision: string, at: Date): Catalogue {
  return {
    schemaVersion,
    revision,
    generatedAt: `${at.toISOString().slice(0, 19)}Z`, // The app can't read fractions of a second.
    issuers: byKey(data.issuers, (issuer, id) => ({
      ...issuer,
      logo: images.get(`banks/${id}/logo`),
      logoWhite: images.get(`banks/${id}/logo-white`),
    })),
    products: byKey(data.products, (product, id) => ({
      ...product,
      designs: product.designs?.map((design) => ({
        ...design,
        image: images.get(`cards/${id}/${design.id}`),
      })),
    })),
    networks: byID(data.networks),
    variants: byID(data.variants),
    categories: byID(data.categories),
    programs: byID(data.programs),
    locations: byKey(data.locations, (location) => location),
    loungeSets: byKey(data.loungeSets, (set) => set),
  };
}

/** One record per line, so two releases can be compared by eye. */
export function print(catalogue: Catalogue): string {
  const sections = Object.entries(catalogue).map(([name, value]) => {
    if (typeof value === "string") return `${JSON.stringify(name)}: ${JSON.stringify(value)}`;
    const isList = Array.isArray(value);
    const lines = Object.entries(value).map(
      ([key, item]) => (isList ? "" : `${JSON.stringify(key)}: `) + JSON.stringify(item),
    );
    return `${JSON.stringify(name)}: ${isList ? "[" : "{"}\n${lines.join(",\n")}\n${isList ? "]" : "}"}`;
  });
  return `{\n${sections.join(",\n")}\n}\n`;
}
