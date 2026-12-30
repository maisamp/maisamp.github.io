# 🦦 maisamp.github.io

My personal site. Built with [Astro](https://astro.build), deployed to GitHub Pages on every push to `master`.

```sh
npm install
npm run dev      # http://localhost:4321, shows drafts too
npm run build    # what CI runs
```

## Adding things

Everything you'd normally edit lives in `src/content/`. Add `draft: true` to anything to keep it off the live site while you work on it.

| What | Where | Notes |
|---|---|---|
| Blog post | `src/content/blog/my-post.md` | `title`, `description`, `publishDate`, optional `cover` and `links` (e.g. GitHub, shown on the Blog card). Images/GIFs go in `public/assets/…` |
| Book (parked) | `src/content/books/title.md` | `title`, `author`, `read` (only used for ordering). Review is the body; cover goes in `covers/` with the same name |
| Human (parked) | `src/content/human/some-moment/index.md` | One folder per moment, photos alongside, listed under `photos` |
| Bio | `src/content/bio/1-intro.md`, `2-more.md` | The two About paragraphs; the flight map sits between them |
| Résumé (parked) | `src/content/resume/resume.md` | |
| Name, nav, social links | `src/config.ts` | |
| Portrait | `src/assets/portrait.webp`, `portrait-round.webp` | Tall arch artwork for desktop, square crop for phones |

**Parked pages** (Books, Human, Résumé) are kept but not built: their page files start with `_`. See `src/config.ts` to bring one back.

Copy one of the `example-*` files to get started, then delete the examples.
