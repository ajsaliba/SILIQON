/** Where the source lives, and who built it. Used by the header, footer and the home page's contributor section. */

export const REPO_URL = "https://github.com/ajsaliba/SILIQON";

export type SocialLabel = "GitHub" | "LinkedIn" | "YouTube" | "LeetCode" | "Linktree" | "Website";

export const CONTRIBUTOR = {
  name: "Antonios Saliba",
  role: "Software engineer · creator of SILIQON",
  // Served from client/public, so the site's img-src 'self' policy allows it.
  photo: "/contributors/antonios-saliba.webp",
  socials: [
    { label: "GitHub", handle: "ajsaliba", url: "https://github.com/ajsaliba" },
    { label: "LinkedIn", handle: "Antonios Saliba", url: "https://www.linkedin.com/in/antonios-saliba-070a19299/" },
    { label: "YouTube", handle: "@antoniosjsaliba", url: "https://www.youtube.com/@antoniosjsaliba" },
    { label: "LeetCode", handle: "AntoniosSaliba", url: "https://leetcode.com/u/AntoniosSaliba/" },
    { label: "Linktree", handle: "antoniossaliba", url: "https://linktr.ee/antoniossaliba" },
    { label: "Website", handle: "Portfolio", url: "https://personal-website.ajsaliba.workers.dev" },
  ] satisfies { label: SocialLabel; handle: string; url: string }[],
};
