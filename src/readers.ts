import * as z from "zod";

const sources = z.array(z.object({ label: z.string(), url: z.url() })).optional();
const evidence = { sources, verifiedAt: z.iso.date().optional() };
const visits = z.object({ visits: z.int(), period: z.string().optional() });
const money = z.object({ amount: z.string(), currency: z.string() });

/**
 * What the first released app needs to open the file. Never edit it: a failure here means installed apps
 * would refuse the update. When an app starts needing more, add another reader below.
 */
export const firstReader = z.object({
  schemaVersion: z.string().startsWith("1."),
  generatedAt: z.iso.datetime({ precision: 0 }),
  issuers: z.record(
    z.string(),
    z.object({
      id: z.string(),
      name: z.string(),
      logo: z.string().optional(),
      logoWhite: z.string().optional(),
    }),
  ),
  products: z.record(
    z.string(),
    z.object({
      id: z.string(),
      name: z.string(),
      issuer: z.string(),
      aliases: z.array(z.string()).optional(),
      status: z.string().optional(),
      replacedBy: z.string().optional(),
      designs: z
        .array(
          z.object({
            id: z.string(),
            text: z.string(),
            image: z.string().optional(),
            networks: z.array(z.string()).optional(),
          }),
        )
        .optional(),
      fees: z
        .object({
          joining: money.optional(),
          annual: money.optional(),
          note: z.string().optional(),
          ...evidence,
        })
        .optional(),
      benefits: z
        .array(
          z.object({
            type: z.string(),
            title: z.string(),
            summary: z.string().optional(),
            note: z.string().optional(),
            networks: z.array(z.string()).optional(),
            effectiveFrom: z.iso.date().optional(),
            effectiveTo: z.iso.date().optional(),
            loungeAccess: z
              .object({
                state: z.string(),
                where: z.string().optional(),
                allowance: z.union([z.literal("unlimited"), visits]).optional(),
                guests: visits.optional(),
                conditions: z
                  .object({
                    spend: money.extend({ window: z.string().optional() }).optional(),
                    holder: z.string().optional(),
                    enrollment: z.string().optional(),
                  })
                  .optional(),
                program: z.string().optional(),
                coverage: z
                  .object({
                    set: z.string().optional(),
                    lounges: z.array(z.string()).optional(),
                    except: z.array(z.string()).optional(),
                  })
                  .optional(),
                note: z.string().optional(),
              })
              .optional(),
            ...evidence,
          }),
        )
        .optional(),
    }),
  ),
  programs: z.array(z.object({ id: z.string(), name: z.string() })).optional(),
  locations: z
    .record(
      z.string(),
      z.object({
        id: z.string(),
        code: z.string(),
        name: z.string(),
        city: z.string().optional(),
        lounges: z
          .array(
            z.object({
              id: z.string(),
              name: z.string(),
              terminal: z.string().optional(),
              area: z.string().optional(),
              hours: z.string().optional(),
              status: z.string().optional(),
              accepts: z.object({ networks: z.array(z.string()).optional() }).optional(),
              note: z.string().optional(),
              verifiedAt: z.string().optional(),
            }),
          )
          .optional(),
      }),
    )
    .optional(),
  loungeSets: z
    .record(z.string(), z.object({ name: z.string(), lounges: z.array(z.string()), ...evidence }))
    .optional(),
});

export const readers = [firstReader];
