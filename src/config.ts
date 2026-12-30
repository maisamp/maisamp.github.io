// Site-wide settings. Edit freely.

export const site = {
	name: "Maisam Pyarali",
	description: "I grew up in Arusha, Tanzania, live in San Francisco and work at Antioch. Notes on the things I build.",
};

export const nav = [
	{ href: "/", label: "About" },
	{ href: "/blog/", label: "Blog" },
	// Parked for now (pages and content are kept, just not built or linked). To bring one back,
	// drop the leading underscore from its page and add it here:
	//   Books:  src/pages/_books.astro + src/pages/_books/   →  { href: "/books/", label: "Books" }
	//   Human:  src/pages/_human.astro                       →  { href: "/human/", label: "Human" }
	//   Résumé: src/pages/_resume.astro                      →  { href: "/resume/", label: "Résumé" }
];

// `icon` must be one of the names in src/components/Icon.astro
export const socials = [
	{ label: "GitHub", href: "https://github.com/maisamp", icon: "github" },
	{ label: "LinkedIn", href: "https://www.linkedin.com/in/maisam-pyarali/", icon: "linkedin" },
	// { label: "X", href: "https://x.com/…", icon: "x" },
	// { label: "Email", href: "mailto:…", icon: "mail" },
] as const;
