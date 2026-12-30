# Wortwirbel

**[Play now](https://iw-tv.github.io/wortwirbel/)**

[![Test and deploy](https://github.com/iw-TV/wortwirbel/actions/workflows/deploy.yml/badge.svg)](https://github.com/iw-TV/wortwirbel/actions/workflows/deploy.yml)

A fast word game for the whole table: read the card, scribble in the wheel, shout a word that starts with the letter. The first matching word wins the card. Free, no account, no ads, no tracking.

![Wortwirbel on three phones: start page, a card with the letter wheel, the result](preview.jpg)

## How to play

1. Put the phone in the middle and read the card aloud, for example "Something made of wood".
2. Scribble with your finger in the middle of the wheel and let go. The wheel spins and stops at a letter.
3. Whoever calls a matching word first gets the card: tap the name. Five cards win, or as many as you choose.

Playing alone? Then the clock runs only while you think.

## Good to know

- 117 cards in five topics: general, travel, culture, sports and funny. You can add your own cards.
- German, French and English. The language you choose is large on the card, the other two are below, with pronunciation (IPA).
- **Fair, and simple enough to count along.** Your scribble gives a number (the longer, the higher), the device adds a surprise number, and the wheel moves on by the sum: "Your scribble 23 + surprise 41 = 64 fields". The surprise comes from the browser's secure random generator, so every letter is equally likely and nobody can learn how to draw a certain one.
- For phone and desktop, light and dark, with mouse, finger or keyboard (hold the space bar, then let go).

## Play it like an app, also offline

- **iPhone:** open the page in Safari, tap Share, then "Add to Home Screen". It opens without the browser bar.
- **Android:** open the page in Chrome, then "Add to Home screen" in the menu.
- **Computer:** download [index.html](index.html) and open it. The whole game is in this one file.

After the first visit the page also works without a connection.

## Privacy

Names, settings, your own cards, scores and records stay in the browser. Nothing is sent to me. The page runs on GitHub Pages, which processes technical access data such as the IP address, see the [GitHub privacy statement](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement).

## Work on it

No build step: change `index.html`, open it in a browser, done. The tests need Node.js 22 or newer.

```sh
npm ci
npx playwright install chromium   # once
npm test
```

| File | What it does |
| --- | --- |
| `index.html` | The whole game. The cards are in `PACKS`, one line per card: German, French, English, IPA French, IPA English |
| `sw.js` | Keeps a copy so the page works offline |
| `manifest.webmanifest`, `icon*` | Name and icon for the home screen |
| `tests/smoke.mjs` | Plays a round in a real browser and checks that nothing is cut off |

Every change on `main` that passes the test goes live on GitHub Pages. What changed in each version: [CHANGELOG.md](CHANGELOG.md).

## Contact

Tobias Vatheuer, Munich: [LinkedIn](https://de.linkedin.com/in/tobias-vatheuer-aa22851a0). A private project, not connected to my employer or to any game publisher.

## License

Code and cards: MIT, see [LICENSE](LICENSE). Font Familjen Grotesk: [SIL Open Font License 1.1](licenses/familjen-grotesk-OFL.txt). Icons by Lucide: [ISC and MIT](licenses/lucide-ISC-MIT.txt).

Vibe coded with Claude Opus 5.6.
