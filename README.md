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
| Book | `src/content/books/title.md` | `title`, `author`, `read` (a date, only used for ordering). The review is the body: a paragraph or two. For a cover, drop an image into `src/content/books/covers/` with the same name, e.g. `title.jpg` |
| Human | `src/content/human/some-moment/index.md` | One folder per moment, with its photos alongside; list them under `photos` |
| Bio | `src/content/bio/about.md` | The text on the About page |
| Résumé (hidden for now) | `src/content/resume/resume.md` | To show it: rename `src/pages/_resume.astro` to `resume.astro` and add it to the nav in `src/config.ts` |
| Name, nav, social links | `src/config.ts` | |
| Portrait | `src/assets/portrait.webp`, `portrait-round.webp` | Tall arch artwork for desktop, square crop for phones |

Copy one of the `example-*` files to get started, then delete the examples.
