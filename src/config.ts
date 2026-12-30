// Site-wide settings. Edit freely.

export const site = {
	name: "Maisam Pyarali",
	description: "I grew up in Arusha, Tanzania, live in San Francisco and work at Antioch. Notes on the things I build.",
};

export const nav = [
	{ href: "/", label: "About" },
	{ href: "/blog/", label: "Blog" },
	{ href: "/books/", label: "Books" },
	{ href: "/human/", label: "Human" },
	// Résumé is hidden for now: rename src/pages/_resume.astro to resume.astro and add
	// { href: "/resume/", label: "Résumé" } here to bring it back.
];

// `icon` must be one of the names in src/components/Icon.astro
export const socials = [
	{ label: "GitHub", href: "https://github.com/maisamp", icon: "github" },
	{ label: "LinkedIn", href: "https://www.linkedin.com/in/maisam-pyarali/", icon: "linkedin" },
	// { label: "X", href: "https://x.com/…", icon: "x" },
	// { label: "Email", href: "mailto:…", icon: "mail" },
] as const;
