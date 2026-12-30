import assert from "node:assert/strict";
import { test } from "node:test";
import { checkSVG } from "../src/artwork.ts";

const drawing = (inside: string) => `<svg viewBox="0 0 1586 1000">${inside}</svg>`;

test("artwork can't have scripts, words or other files", () => {
  assert.deepEqual(checkSVG(drawing('<path fill="url(#top)" d="M0 0h9v9z" />')), []);
  for (const inside of [
    "<script>alert(1)</script>",
    "<text>BANK</text>",
    '<image href="data:image/png;base64,AAAA" />',
    '<use href="https://example.com/a.svg#a" />',
    '<path onload="alert(1)" />',
    '<path fill="url(https://example.com/a)" />',
    '<path fill="&#117;rl(https://example.com/a)" />',
    '<path style="fill: red" />',
  ])
    assert.equal(checkSVG(drawing(inside)).length > 0, true, inside);
});
