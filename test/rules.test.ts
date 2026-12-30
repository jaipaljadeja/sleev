import assert from "node:assert/strict";
import { test } from "node:test";
import { findProblems } from "../src/rules.ts";
import type { Data, Product } from "../src/schema.ts";

function data(products: Record<string, Partial<Product>>): Data {
  return {
    issuers: { bank: { name: "Bank" } },
    products: Object.fromEntries(
      Object.entries(products).map(([id, product]) => [
        id,
        { name: id, type: "credit-card", issuer: "bank", ...product },
      ]),
    ),
    locations: {
      "air/del": {
        code: "DEL",
        name: "Delhi",
        lounges: [{ id: "air/del/one", name: "One", area: "domestic", accepts: { networks: ["visa"] } }],
      },
    },
    loungeSets: {},
    networks: [{ id: "visa", name: "Visa" }],
    variants: [],
    categories: [{ id: "lounge", group: "Lounge", label: "Lounge" }],
    programs: [],
  };
}

const problems = (products: Record<string, Partial<Product>>) => findProblems(data(products), "2026-12-25");

test("a check date needs a source and can't be in the future", () => {
  assert.deepEqual(problems({ "bank/one": { verifiedAt: "2027-01-01" } }), [
    "products/bank/one: verifiedAt is in the future",
    "products/bank/one: verifiedAt needs a source that others can check",
  ]);
});

test("replacements must exist and can't go in a circle", () => {
  assert.deepEqual(
    problems({
      "bank/one": { status: "replaced", replacedBy: "bank/two" },
      "bank/two": { status: "replaced", replacedBy: "bank/one" },
      "bank/three": { status: "replaced", replacedBy: "bank/missing" },
    }),
    [
      "products/bank/one: replacedBy goes in a circle",
      "products/bank/two: replacedBy goes in a circle",
      "products/bank/three: replacedBy points to unknown card bank/missing",
    ],
  );
});
