export interface Author {
  slug: string;
  name: string;
  role: string;
  photo: string;
  shortBio: string;
  bio: string;
  credentials: string;
  linkedin: string;
  github: string;
  x: string;
  email: string;
}

export const defaultAuthorSlug = "founder";

export const authors: Author[] = [
  {
    slug: "founder",
    // TODO: Replace all placeholder values below with your real identity before production deploy.
    name: "TODO: Your Full Name",
    role: "TODO: Your Role (e.g. Founder & AI Systems Engineer)",
    photo: "/assets/panda-avatar.png", // TODO: Replace with your real headshot image in public/assets/
    shortBio:
      "TODO: Add a 1-2 sentence bio describing your engineering background and what you build.",
    bio: "TODO: Add your full author bio, production systems experience, and focus areas.",
    credentials:
      "TODO: Add your real credentials (e.g. years of experience, past companies/roles, degrees, or certifications).",
    linkedin: "https://linkedin.com/in/TODO-your-handle",
    github: "https://github.com/TODO-your-handle",
    x: "https://x.com/TODO-your-handle",
    email: "TODO-contact@pandascodingschool.com",
  },
];

export function getAllAuthors(): Author[] {
  return authors;
}

export function getAuthorBySlug(slug: string): Author | undefined {
  return authors.find((a) => a.slug === slug);
}

export function getPrimaryAuthor(): Author {
  return authors[0];
}

export function resolvePostAuthor(authorField?: string): Author {
  if (!authorField) return getPrimaryAuthor();
  const normalized = authorField.trim().toLowerCase();
  const match = authors.find(
    (a) =>
      a.slug.toLowerCase() === normalized ||
      a.name.toLowerCase() === normalized
  );
  return match ?? getPrimaryAuthor();
}
