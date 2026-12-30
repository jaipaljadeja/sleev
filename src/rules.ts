import type { Benefit, Data, Evidence, Location, LoungeSet, Product } from "./schema.ts";

const repeated = (items: string[]) => new Set(items.filter((item, index) => items.indexOf(item) !== index));
const idsOf = (list: { id: string }[]) => new Set(list.map(({ id }) => id));

/** Checks the schema can't express: references between files, dates and sources. */
export function findProblems(data: Data, today = new Date().toISOString().slice(0, 10)): string[] {
  const problems: string[] = [];

  const networks = idsOf(data.networks);
  const programs = idsOf(data.programs);
  const categories = idsOf(data.categories);
  const variants = new Map(data.variants.map(({ id, network }) => [id, network]));
  const allLounges = Object.values(data.locations).flatMap(({ lounges }) => lounges ?? []);
  const lounges = idsOf(allLounges);

  function check(ok: boolean, place: string, message: string) {
    if (!ok) problems.push(`${place}: ${message}`);
  }

  function checkKnown(place: string, kind: string, known: Set<string>, ids: string[] = []) {
    for (const id of new Set(ids).difference(known)) problems.push(`${place}: unknown ${kind} ${id}`);
  }

  function checkEvidence(place: string, facts: Evidence, inherited?: Evidence["sources"]) {
    const { sources = inherited, verifiedAt, effectiveFrom, effectiveTo } = facts;
    if (verifiedAt) {
      check(verifiedAt <= today, place, "verifiedAt is in the future");
      check(!!sources, place, "verifiedAt needs a source that others can check");
    }
    if (effectiveFrom && effectiveTo)
      check(effectiveFrom <= effectiveTo, place, "effectiveTo is before effectiveFrom");
  }

  function checkRegistries() {
    for (const kind of ["networks", "variants", "categories", "programs"] as const)
      for (const id of repeated(data[kind].map(({ id }) => id)))
        problems.push(`registries/${kind}.yaml: ${id} is listed twice`);

    for (const { id, network } of data.variants) {
      const matches = networks.has(network) && id.startsWith(`${network}/`);
      check(matches, "registries/variants.yaml", `${id} doesn't match its network`);
    }
  }

  function checkLocation(id: string, location: Location) {
    const place = `locations/${id}`;
    const terminals = new Set(location.terminals?.map(({ code }) => code));
    check(id.split("/")[1] === location.code.toLowerCase(), place, "the file name must be the code");
    checkEvidence(place, location);

    for (const lounge of location.lounges ?? []) {
      check(lounge.id.startsWith(`${id}/`), place, `${lounge.id} belongs to another location`);
      if (lounge.terminal) checkKnown(`${place} ${lounge.id}`, "terminal", terminals, [lounge.terminal]);
      checkKnown(place, "network", networks, lounge.accepts?.networks);
      checkKnown(place, "program", programs, lounge.accepts?.programs);
      checkEvidence(`${place} ${lounge.id}`, lounge, location.sources);
    }
  }

  function checkLoungeSet(id: string, set: LoungeSet) {
    const place = `lounge-sets/${id}`;
    checkKnown(place, "lounge", lounges, set.lounges);
    check(!repeated(set.lounges).size, place, "a lounge is listed twice");
    checkEvidence(place, set);
  }

  function checkProduct(id: string, product: Product) {
    const place = `products/${id}`;
    // A card that moves to another bank keeps its ID, so the folder only has to be a bank.
    check(id.split("/")[0]! in data.issuers, place, "the folder must be a bank from data/issuers");
    check(product.issuer in data.issuers, place, `unknown bank ${product.issuer}`);
    checkEvidence(place, product);
    if (product.fees) checkEvidence(`${place} fees`, product.fees, product.sources);

    for (const { network, variant } of product.networks ?? []) {
      checkKnown(place, "network", networks, [network]);
      if (variant) check(variants.get(variant) === network, place, `${variant} is not a ${network} variant`);
    }

    const designs = product.designs ?? [];
    check(!repeated(designs.map(({ id }) => id)).size, place, "a design is listed twice");
    for (const design of designs) checkOwnNetworks(place, product, design.networks);

    const titles = (product.benefits ?? []).map(({ title, networks }) => [title, ...(networks ?? [])].join());
    check(!repeated(titles).size, place, "two benefits have the same title and networks");
    for (const benefit of product.benefits ?? [])
      checkBenefit(`${place} "${benefit.title}"`, product, benefit);

    checkStatus(id, product);
  }

  function checkOwnNetworks(place: string, product: Product, ids: string[] = []) {
    const own = new Set(product.networks?.map(({ network }) => network));
    for (const id of new Set(ids).difference(own)) problems.push(`${place}: the card has no ${id}`);
  }

  function checkStatus(id: string, { status, replacedBy, discontinuedOn }: Product) {
    const place = `products/${id}`;
    check((status === "replaced") === !!replacedBy, place, "status replaced and replacedBy go together");
    if (discontinuedOn) check(!!status && status !== "active", place, "discontinuedOn needs a status");

    const seen = new Set([id]);
    for (let next = replacedBy; next; next = data.products[next]?.replacedBy) {
      check(next in data.products, place, `replacedBy points to unknown card ${next}`);
      if (seen.has(next)) {
        problems.push(`${place}: replacedBy goes in a circle`);
        break;
      }
      seen.add(next);
    }
  }

  function checkBenefit(place: string, product: Product, benefit: Benefit) {
    checkEvidence(place, benefit, product.sources);
    checkKnown(place, "category", categories, [benefit.type]);
    checkOwnNetworks(place, product, benefit.networks);

    const access = benefit.loungeAccess;
    if (!access) return;
    check(benefit.type === "lounge", place, "only a lounge benefit can have loungeAccess");
    if (access.state !== "known") {
      const promises = access.allowance || access.program || access.coverage;
      check(!promises, place, `state ${access.state} can't promise any access`);
    }
    if (access.program) checkKnown(place, "program", programs, [access.program]);

    const { set, lounges: own, except = [] } = access.coverage ?? {};
    const shared = set ? data.loungeSets[set] : undefined;
    if (set) check(!!shared, place, `unknown lounge set ${set}`);
    checkKnown(place, "lounge", lounges, own);
    for (const id of except) check(!!shared?.lounges.includes(id), place, `${id} isn't in the set`);
  }

  function checkNames() {
    const names = new Map<string, string>();
    for (const [id, { issuer, type, name, status }] of Object.entries(data.products)) {
      if (status === "replaced") continue;
      const key = `${issuer}/${type}/${name.toLowerCase()}`;
      check(!names.has(key), `products/${id}`, `has the same name as ${names.get(key)}`);
      names.set(key, id);
    }
  }

  checkRegistries();
  for (const id of repeated(allLounges.map(({ id }) => id)))
    problems.push(`locations: ${id} is listed twice`);
  for (const [id, issuer] of Object.entries(data.issuers)) checkEvidence(`issuers/${id}`, issuer);
  for (const [id, location] of Object.entries(data.locations)) checkLocation(id, location);
  for (const [id, set] of Object.entries(data.loungeSets)) checkLoungeSet(id, set);
  for (const [id, product] of Object.entries(data.products)) checkProduct(id, product);
  checkNames();
  return problems;
}
