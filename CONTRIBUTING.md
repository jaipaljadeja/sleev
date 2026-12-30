# Contributing

Each card is one small YAML file. You can edit it on GitHub, and checks run on your pull request.

**Never post card numbers, statements or screenshots of your account.** Everything here is public.

## Where things are

| Path                                  | Holds                                          |
| ------------------------------------- | ---------------------------------------------- |
| `data/issuers/<bank>.yaml`            | A bank                                         |
| `data/products/<bank>/<card>.yaml`    | A card                                         |
| `data/locations/air/<code>.yaml`      | An airport and its lounges                     |
| `data/lounge-sets/<bank>/<name>.yaml` | Lounges a bank lists for several cards         |
| `data/registries/*.yaml`              | Networks, card levels, lounge programs, topics |
| `artwork/cards/<bank>/<card>/*.svg`   | Card backgrounds                               |
| `artwork/banks/<bank>/*.svg`          | Bank logos                                     |

The path is the ID, so `data/products/axis-bank/atlas.yaml` is `axis-bank/atlas`. Apps save these IDs. Once released, they can't change.

## A card

```yaml
name: FIRST Wealth # without the bank's name, "Card" or "Edition"
type: credit-card
issuer: idfc-first-bank
aliases: [Wealth Select] # other names people search for
networks:
  - network: visa
    variant: visa/infinite
fees:
  annual: { amount: "0", currency: INR }
benefits:
  - type: lounge
    title: Domestic Lounges
    loungeAccess:
      state: known
      where: domestic
      allowance: { visits: 1, period: quarter } # or: allowance: unlimited
      conditions:
        spend: { amount: "20000", currency: INR, window: previous-month }
    sources:
      - label: IDFC FIRST Bank lounge access
        url: https://www.idfcfirst.bank.in/credit-card/benefits/lounge-access
    verifiedAt: 2026-12-25
```

[src/schema.ts](src/schema.ts) has every field. VS Code suggests them as you type.

Other benefits, like `fuel` or `forex`, only need text. The types are in `data/registries/categories.yaml`.

```yaml
- type: fuel
  title: Fuel
  summary: No surcharge on ₹400 to ₹5,000
  details: | # optional: bold, links and simple lists
    - Up to ₹250 back each month
```

## Facts

- **Use the bank's own page or PDF.** For lounge lists, the bank's lounge partner is fine too. Blogs and forums aren't enough.
- **Leave out what you don't know.** Don't guess.
- **`verifiedAt` is the day you compared it with the source yourself.**
- Use your own words. Don't copy text.
- Fees go in before tax. Put tax and waivers in `note`.
- If the bank's own pages disagree, say so in `note`.
- AI makes up fees and lounge rules. If you use it, open every source yourself.

## Lounges

Use the titles Domestic Lounges, International Lounges and Railway Lounges.

- `where` on a card means the country. `domestic` is any airport in the bank's own country.
- `area` on a lounge means the terminal. `international` is past immigration.

If the bank publishes a list, add it under `coverage`:

- One list for several cards: `set: axis-bank/set-a`, a file in `lounge-sets`.
- A list for this card only: `lounges: [air/del/…]`.
- A shared list with small differences: `set`, with `lounges` to add and `except` to drop.

If the rule differs by network, add the benefit once for each, with `networks: [visa]`.

## When something changes

| What happened                 | What to do                                                         |
| ----------------------------- | ------------------------------------------------------------------ |
| A card or bank got a new name | Change `name` and put the old one in `aliases`. Keep the file name |
| A card is no longer offered   | Set `status: discontinued`. People still own it                    |
| A card became another card    | Set `status: replaced` and `replacedBy`                            |
| A bank took over another's    | Change `issuer` on each card. Don't move the files                 |
| A rule changes later          | Set `effectiveTo` on the old one, `effectiveFrom` on the new one   |
| The bank ended lounge access  | Use `state: none`                                                  |
| A lounge closed               | Set `status: closed`. Don't remove it                              |
| A lounge moved or was renamed | Change `name` or `terminal`. Keep its `id`                         |
| Versions have different rules | One file each, like `coral-rupay`                                  |

## Card artwork

A drawing of the card's background. The app adds the names, last four digits and network.

- **Background only.** No words, numbers, chip or small logos. Keep a logo only if it's the main artwork, like the big swoosh on Axis Airtel.
- **Redraw it.** Don't paste or auto-trace the bank's picture, and don't add that picture here.
- Fill the whole canvas, `viewBox="0 0 1586 1000"`. The app rounds the corners.
- Turn an upright card on its side, with its top on the left.
- Plain shapes and gradients, under 20 KB.
- Never work from a picture that shows a real card number.

Then list it in the card's file, current design first:

```yaml
designs:
  - id: bg # the file name, then bg-v2, bg-v3
    text: light # or dark, whichever reads well on it
    networks: [visa] # only if the design differs by network
```

To fix a drawing, change its file. For a new look, add the next number and keep the old one, because people still carry that card.

`pnpm run preview <svg> <picture>` shows both side by side.

## Bank logos

`logo.svg` is the full logo and `symbol.svg` the icon. Add `logo-white.svg` only if the logo is hard to read on dark cards.

- Get it from the bank's site, or from Wikimedia Commons with a free licence. Put that page in `logoSource`.
- Don't change its shapes. In the white one, only the dark letters turn white.
- Crop it with no space around it.

## Pull requests

Run `pnpm run format` and `pnpm test`. Keep to one bank or one topic.

Your change goes out under the same [licence](README.md#licence) as the rest. If you send artwork, you let Sleev use, change and publish it, in this repository and in the app.
