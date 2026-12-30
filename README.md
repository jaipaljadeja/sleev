# Sleev

Sleev is a personal credit card manager for iPhone. It keeps track of your due dates, fees and benefits. Coming soon.

This repo is the open data behind it. We try to keep banks, cards, fees, benefits and airport lounges in India correct and up to date, and anyone can use it or help.

It only has the data and artwork, not the app's source code.

Sleev isn't connected to any bank. Fees and benefits change, so check with your bank before you rely on them.

## Use the data

Download it from [Releases](../../releases):

- `catalogue.json` is the data.
- `catalogue-v1.aar` is an Apple Archive with the data and images, for the Sleev iPhone app.

If something is missing, we don't know it yet. `verifiedAt` is the day someone last checked a fact.

## Help out

Is something wrong or missing? [Open an issue](../../issues/new/choose), or fix it yourself with a link to the bank's page. [CONTRIBUTING.md](CONTRIBUTING.md) shows how.

You need Node 24 and pnpm:

```sh
pnpm install
pnpm test
```

## Licence

- **Code:** [MIT](LICENSE)
- **Data:** [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Use it for anything, and credit "Sleev" with a link here.
- **Not included:** card designs, bank names and logos, and the Sleev name, logo and app.

Is a logo or design yours and you want it removed? [Open an issue](../../issues/new/choose).
