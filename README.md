# Secret Santa / Amigo Secreto

Free, private Secret Santa generator in **Spanish and English**. No sign-up, no server, no database:
the match of each person travels **encrypted inside their own link**, in the URL fragment (`#…`),
which browsers never send to any server.

- Organizer picks the occasion (Christmas, birthday, Valentine's, New Year, custom), pastes the names,
  optionally adds pairs that must not match, a budget, a date and a message.
- The page draws in the browser (CSPRNG), then shows **one copy/WhatsApp button per person** and never
  displays who got whom.
- Each person opens their link, presses a button and sees their match (animated, with a Santa saying "shhh").
- Plain static HTML/CSS/JS. No framework, no build step to deploy, no third-party requests, no cookies.

## How the privacy model works (and its limits)

A link is `https://your-site/s/#<base64url( 0x01 | key16 | iv12 | AES-GCM(payload) )>`.

- The AES key is **inside the link on purpose**: the link is the secret, so nothing has to be stored.
- Because it is a fragment, it is not sent in requests or `Referer`, and not visible to the host.
- AES-GCM makes links opaque and tamper-evident. It does **not** hide a match from whoever holds that
  person's link. Each person must receive only their own link.
- Nothing is stored: if the organizer closes the tab before sending the links, they cannot be recovered
  (the page warns before leaving). A lost link means drawing again.
- The reveal page is served with `noindex`, `Referrer-Policy: no-referrer` and a CSP with
  `connect-src 'none'`, so the page cannot call out to the network even if something went wrong.

## Deploy

### Vercel (recommended)

1. Go to <https://vercel.com/new> and import this repository.
2. Framework preset **Other**, leave Build Command empty, Output Directory `.` (the repo root).
3. Deploy. `vercel.json` already sets clean URLs, trailing slashes and security headers.
4. Set the real address so canonical, Open Graph and sitemap URLs are correct, then redeploy:

   ```bash
   SITE_URL=https://your-domain.com npm run build
   git commit -am "Set site URL" && git push
   ```

Netlify and Cloudflare Pages work the same way (publish directory `.`). GitHub Pages only works from a
domain root (custom domain or `username.github.io`), because the site uses absolute paths like `/assets/…`.

> Vercel's free Hobby plan is for non-commercial use. Check their terms if you add ads or sell anything.

### SEO checklist after the first deploy

- Add a custom domain (a short, descriptive one such as *amigosecreto…* helps more than a `*.vercel.app` URL).
- Run the build with `SITE_URL` set to that domain (above) and push.
- Add the site in [Google Search Console](https://search.google.com/search-console) and Bing Webmaster
  Tools, and submit `https://your-domain.com/sitemap.xml`.
- Already included: unique titles/descriptions per language, canonical + `hreflang` (es / en / x-default),
  Open Graph + Twitter cards with images, JSON-LD (`WebApplication`, `FAQPage`), semantic headings, FAQ
  content, `robots.txt`, `sitemap.xml`, self-hosted font, no render-blocking third parties.
- Content is what ranks: improve the copy in `src/content/es.json` and `en.json`, then `npm run build`.

## Develop

```bash
npm test          # unit tests for the draw and the sealed links (node:test, no dependencies)
npm run build     # regenerates index.html, en/index.html, s/index.html, 404.html, sitemap.xml, robots.txt
npm run dev       # build + local static server on http://localhost:3000
```

The generated HTML is committed so deployment needs no build step. **Edit `src/` and `scripts/`, not the
generated files.**

```
assets/js/santa.js     draw, exclusions, no-mutual rule, seal/open links (pure, tested)
assets/js/generator.js organizer UI
assets/js/reveal.js    reveal page
assets/js/i18n.js      runtime strings (es/en)
src/content/*.json     landing copy per language (SEO text, FAQ)
scripts/build.mjs      renders pages, sitemap, robots
vercel.json            headers (CSP, robots, caching), clean URLs
```

### Adding a language

Add `src/content/<lang>.json`, add its runtime strings to `assets/js/i18n.js`, add the language to
`LANGS` in `assets/js/santa.js`, and render it in `scripts/build.mjs` (plus its `hreflang`/sitemap entry).

## License

MIT. Fraunces font is licensed under the SIL Open Font License (see `assets/fonts/`).
