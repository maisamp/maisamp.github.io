# maisamp.github.io

The source for my personal site, **[maisamp.github.io](https://maisamp.github.io)**.

Built with [Astro](https://astro.build) and deployed to GitHub Pages whenever `master` changes.

## Running it locally

```sh
npm install
npm run dev     # http://localhost:4321
npm run build   # the same build the deploy runs
```

## Writing a post

Add a Markdown file to `src/content/blog/`:

```md
---
title: My post
description: One line that shows on the Blog page and in link previews.
publishDate: 2027-01-15
cover: /assets/post/my-cover.jpg   # optional
---

The post itself.
```

Images go in `public/assets/`. To call out a figure as a big number, put this on its own line:

```html
<p class="stat"><strong>3 h → 4 min</strong> crossing the gulf, before and after the bridge</p>
```
 Add `draft: true` to keep a post off the live site while you work on it.

## Visits

Visits are counted with [GoatCounter](https://www.goatcounter.com) (no cookies, no personal data); the dashboard is at https://maisam.goatcounter.com. Every page that uses the site layout is counted automatically. A post with a page of its own (like A Decade Away) needs `<Analytics />` in its `<head>`. Only visits on maisamp.github.io count, so previews and local copies don't.
