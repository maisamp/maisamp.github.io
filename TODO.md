# What I need from Maisam 🦦

Delete this file once everything here is done.

## To go live

- [ ] **Look over the preview:** https://claude.ai/artifact/CAF8jfvu6kKpboLHzJ5Rdw
- [ ] **Say "ship it":** Claude pushes to `master`, then you set **Settings → Pages → Source → "GitHub Actions"**.

## 📌 Parked: come back to these

Hidden so the site can launch now. Nothing is deleted: the pages and content are still in the repo, just not built or linked. Bringing one back is a two-line change (see the comment in `src/config.ts`).

- [ ] **Books:** one scrolling page of books you loved, with small covers, a contents list on the side, and a share link for each book. Needs: title, author, cover image and a paragraph or two per book. (`src/pages/_books.astro`, reviews in `src/content/books/`, covers in `src/content/books/covers/`)
- [ ] **Human:** photo stories from life outside work. Needs: 1–3 photos, a title, the month and a couple of sentences per moment. Also: maybe a better name than "Human". (`src/pages/_human.astro`, stories in `src/content/human/`)
- [ ] **Résumé:** page with a PDF download button. Needs: your CV. (`src/pages/_resume.astro`, `src/content/resume/resume.md`)

## Removed for good

- **Projects tab:** projects now live on the Blog (a post with a cover and links, like altium-copilot).
- **Professional / Personal bio toggle:** replaced by the single bio.

## Small decisions

- [ ] **Link-preview card tagline** still says *"Engineer in San Francisco. Hardware, with AI in the loop."*: update to match the new bio? (`public/og.jpg`)
- [ ] Custom domain (e.g. `maisam.dev`), or stay on `maisamp.github.io`?
