import * as z from "zod";

/** Minor: a new optional field. Major: anything an installed app can't read, published as v2 next to v1. */
export const schemaVersion = "1.0.0";

const slug = "[a-z0-9]+(?:-[a-z0-9]+)*";
const id = z.string().regex(new RegExp(`^${slug}$`), "use lowercase letters, numbers and hyphens");
const scopedID = z.string().regex(new RegExp(`^${slug}/${slug}$`), "use the form bank/card-name");
const loungeID = z
  .string()
  .regex(new RegExp(`^(air|rail)/${slug}/${slug}$`), "use the form air/del/lounge-name");

const text = z.string().trim().min(1);
const url = z.url({ protocol: /^https$/ });
const day = z.iso.date();
const country = z.string().regex(/^[A-Z]{2}$/, "use a two-letter country code");
const currency = z.string().regex(/^[A-Z]{3}$/, "use a three-letter currency code");
const amount = z.string().regex(/^(0|[1-9][0-9]*)(\.[0-9]+)?$/, 'use a number in quotes, like "499"');

const source = z.strictObject({
  label: text,
  url,
  type: z.enum(["official", "community", "news", "other"]).optional(),
});

const evidence = {
  sources: z.array(source).min(1).optional(),
  verifiedAt: day.optional().describe("The day someone last compared this with its sources."),
  effectiveFrom: day.optional(),
  effectiveTo: day.optional(),
};

const money = z.strictObject({ amount, currency });

export const issuer = z.strictObject({
  name: text,
  country: country.optional(),
  website: url.optional(),
  aliases: z.array(text).min(1).optional(),
  logoSource: url.optional().describe("The page its files in artwork/banks came from."),
  ...evidence,
});

const visits = z.strictObject({
  visits: z.int().positive(),
  period: z.enum(["month", "quarter", "year"]).optional().describe("Leave out if the bank doesn't say."),
});
const allowance = z.union([z.literal("unlimited"), visits]);
const spend = money.extend({
  window: z
    .enum(["month", "previous-month", "previous-quarter", "previous-3-months", "previous-year"])
    .optional(),
});

const loungeAccess = z.strictObject({
  state: z.enum(["known", "none", "unknown"]),
  where: z
    .enum(["domestic", "international", "railway"])
    .optional()
    .describe("domestic: airports in the bank's own country, any terminal."),
  allowance: allowance.optional(),
  guests: visits.optional().describe("Free visits for guests."),
  conditions: z
    .strictObject({
      spend: spend.optional(),
      holder: z.enum(["primary", "primary-and-addon"]).optional(),
      enrollment: z.literal("required").optional(),
    })
    .optional(),
  program: id.optional(),
  methods: z
    .array(z.enum(["card", "membership", "voucher", "qr", "other"]))
    .min(1)
    .optional(),
  coverage: z
    .strictObject({
      set: scopedID
        .optional()
        .describe("A file in data/lounge-sets. Only a list from the bank or its lounge partner."),
      lounges: z.array(loungeID).min(1).optional().describe("For this card only, or on top of the set."),
      except: z.array(loungeID).min(1).optional().describe("Lounges in the set that this card can't use."),
    })
    .optional(),
  note: text.optional(),
});

const benefit = z.strictObject({
  type: id.describe("An ID from data/registries/categories.yaml."),
  title: text,
  summary: text.optional(),
  details: text.optional().describe("Bold, links and simple lists in Markdown."),
  note: text.optional(),
  networks: z.array(id).min(1).optional().describe("Only if the rule differs between networks of this card."),
  loungeAccess: loungeAccess.optional(),
  ...evidence,
});

export const product = z.strictObject({
  name: text.describe("Without the bank's name."),
  type: z.enum(["credit-card", "debit-card"]),
  issuer: id,
  status: z
    .enum(["active", "discontinued", "replaced"])
    .optional()
    .describe("Leave out if nobody has checked."),
  discontinuedOn: day.optional(),
  replacedBy: scopedID.optional(),
  markets: z.array(country).min(1).optional().describe("Only if it differs from the bank's country."),
  networks: z
    .array(z.strictObject({ network: id, variant: scopedID.optional() }))
    .min(1)
    .optional(),
  aliases: z.array(text).min(1).optional().describe("Older or common names, so search finds them."),
  designs: z
    .array(
      z.strictObject({
        id: z
          .string()
          .regex(/^bg(-v([2-9]|[1-9][0-9]+))?$/, "use bg for the first design, then bg-v2, bg-v3")
          .describe("The file name in artwork/cards/<bank>/<card>/, without .svg."),
        text: z.enum(["light", "dark"]).describe("The text color that reads well on it."),
        networks: z.array(id).min(1).optional().describe("Only if the design differs between networks."),
      }),
    )
    .min(1)
    .optional()
    .describe("What the card looks like, the current design first."),
  fees: z
    .strictObject({
      joining: money.optional(),
      annual: money.optional(),
      note: text.optional(),
      ...evidence,
    })
    .optional(),
  benefits: z.array(benefit).min(1).optional(),
  notes: text.optional(),
  ...evidence,
});

const terminal = z.strictObject({
  code: text,
  name: text.optional(),
  kind: z.enum(["domestic", "international", "both"]).optional(),
});

const lounge = z.strictObject({
  id: loungeID,
  name: text,
  terminal: text.optional(),
  area: z.enum(["domestic", "international", "arrivals"]).optional(),
  status: z.enum(["open", "temporarily-closed", "closed"]).optional(),
  operator: text.optional(),
  hours: text.optional(),
  direction: text.optional(),
  locationHint: text.optional(),
  accepts: z
    .strictObject({ networks: z.array(id).min(1).optional(), programs: z.array(id).min(1).optional() })
    .optional(),
  amenities: z.array(id).min(1).optional(),
  note: text.optional(),
  ...evidence,
});

/** An airport or a railway station. */
export const location = z.strictObject({
  code: z.string().regex(/^[A-Z]{2,5}$/),
  name: text,
  city: text.optional(),
  country: country.optional(),
  terminals: z.array(terminal).min(1).optional(),
  lounges: z.array(lounge).min(1).optional(),
  ...evidence,
});

export const loungeSet = z.strictObject({ name: text, lounges: z.array(loungeID).min(1), ...evidence });

export const networks = z.array(z.strictObject({ id, name: text }));
export const variants = z.array(z.strictObject({ id: scopedID, network: id, name: text }));
export const categories = z.array(z.strictObject({ id, group: text, label: text }));
export const programs = z.array(
  z.strictObject({ id, name: text, kind: text.optional(), website: url.optional() }),
);

export type Evidence = z.infer<z.ZodObject<typeof evidence>>;
export type Issuer = z.infer<typeof issuer>;
export type Product = z.infer<typeof product>;
export type Design = NonNullable<Product["designs"]>[number];
export type Benefit = z.infer<typeof benefit>;
export type Location = z.infer<typeof location>;
export type LoungeSet = z.infer<typeof loungeSet>;

/** Everything under data/. Record keys are IDs, taken from the file paths. */
export type Data = {
  issuers: Record<string, Issuer>;
  products: Record<string, Product>;
  locations: Record<string, Location>;
  loungeSets: Record<string, LoungeSet>;
  networks: z.infer<typeof networks>;
  variants: z.infer<typeof variants>;
  categories: z.infer<typeof categories>;
  programs: z.infer<typeof programs>;
};
