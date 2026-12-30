import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

// Anything with `draft: true` shows up in `npm run dev` but never on the live site.
const draft = z.boolean().default(false);

const blog = defineCollection({
	loader: glob({ base: "./src/content/blog", pattern: "**/*.md" }),
	schema: z.object({
		title: z.string(),
		description: z.string(),
		publishDate: z.coerce.date(),
		// Optional cover shown under the title and used as the link preview, e.g. /assets/post/cover.jpg (1200x630)
		cover: z.string().optional(),
		coverAlt: z.string().default(""),
		// The post has a page of its own in src/pages/blog/, so [...slug].astro skips it
		ownPage: z.boolean().default(false),
		// Optional links shown on the post's card on the Blog page, e.g. the project's GitHub
		links: z.array(z.object({ label: z.string(), href: z.string() })).default([]),
		draft,
	}),
});

// The About page bio: src/content/bio/about.md
const bio = defineCollection({
	loader: glob({ base: "./src/content/bio", pattern: "**/*.md" }),
	schema: z.object({}),
});

const books = defineCollection({
	loader: glob({ base: "./src/content/books", pattern: "*.md" }),
	// The review is the body of the file. `read` only sets the order (newest first); it isn't shown.
	// Cover: put an image in books/covers/ with the same name as the book's file (see src/covers.ts).
	schema: z.object({
		title: z.string(),
		author: z.string(),
		read: z.coerce.date(),
		draft,
	}),
});

const human = defineCollection({
	loader: glob({ base: "./src/content/human", pattern: "**/*.md" }),
	schema: ({ image }) =>
		z.object({
			title: z.string(),
			date: z.coerce.date(),
			photos: z.array(z.object({ src: image(), alt: z.string() })).min(1),
			draft,
		}),
});

const resume = defineCollection({
	loader: glob({ base: "./src/content/resume", pattern: "**/*.md" }),
	schema: z.object({ pdf: z.string().optional(), updated: z.coerce.date() }),
});

export const collections = { blog, bio, books, human, resume };
