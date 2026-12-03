# Amoures Fleur Atelier flower catalogue

A small static catalogue for [Amoures Fleur Atelier](https://jaschafate-glitch.github.io/amoures-fleur-catalogue/), an online flower shop in Valencia City, Bukidnon. Customers open it from the shop’s Facebook Page or Instagram. There is no cart, checkout, or login.

Prices, sizes, descriptions, and photos come from the shop’s flower catalogue. Nothing here is a guessed product or price.

## Edit a price

Open [`catalogue.json`](catalogue.json). Each bouquet has a `price_php` number. Change that number and leave the rest of the entry as it is.

```json
{
  "id": "mini-flower-basket-with-1-daisy-6-mini-roses",
  "name": "Mini Flower Basket",
  "description": "with 1 Daisy +. 6 mini Roses",
  "size": "Mini",
  "price_php": 320
}
```

The price slider uses the prices in this file, so a new amount shows up on its own. Keep `description` text as it is written in the catalogue (the mini basket line includes “+. ” on purpose).

Photos live in `images/products/`. The page takes the file name from `image` and always loads the `.jpg`, even if the JSON still says `.png`.

## Shop notes

These lines are fixed in [`index.html`](index.html). They are shop notes, not bouquet prices:

- Prices may vary based on available flowers.
- Add ₱20 for a card message.
- Message us on our Facebook Page or Instagram @amouresfleur.ph to order.

The size guide lists Mini (S), Medium (M), Large (L), and Extra Large (XL). It does not include centimetre measurements, and the site does not add any. Semi-Large is a catalogue size without a letter code.

## Preview

From this folder:

```bash
python3 -m http.server 8000
```

Open `http://localhost:8000/`. Opening `index.html` as a file will not load `catalogue.json`.

There is no build step. GitHub Pages serves these files as they are. `.nojekyll` is here so Jekyll does not rewrite the site.

## GitHub Pages

The site is meant to be published at:

https://jaschafate-glitch.github.io/amoures-fleur-catalogue/

In the repository on GitHub:

1. Open **Settings**.
2. Open **Pages**.
3. Under **Build and deployment**, set **Source** to **Deploy from a branch**.
4. Set the branch to **main** and the folder to **/ (root)**.
5. Save.

The first publish can take a minute. After that, edits on `main` update the same address.
