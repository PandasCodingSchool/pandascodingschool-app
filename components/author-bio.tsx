import Image from "next/image";
import Link from "next/link";
import { getPrimaryAuthor, type Author } from "@/data/authors";

interface AuthorBioProps {
  author?: Author;
}

export function AuthorBio({ author }: AuthorBioProps) {
  const person = author ?? getPrimaryAuthor();

  return (
    <div className="flex flex-col items-start gap-4 rounded-xl border border-border/60 bg-card p-6 sm:flex-row sm:items-center">
      <Link href={`/authors/${person.slug}`} className="shrink-0">
        <Image
          src={person.photo}
          alt={person.name}
          width={64}
          height={64}
          className="h-16 w-16 rounded-full object-cover ring-2 ring-primary/20"
        />
      </Link>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-medium uppercase tracking-wide text-primary">
          Written by
        </p>
        <h3 className="mt-0.5 text-base font-semibold text-foreground">
          <Link
            href={`/authors/${person.slug}`}
            className="hover:text-primary transition-colors"
          >
            {person.name}
          </Link>
        </h3>
        <p className="text-sm text-muted-foreground">{person.role}</p>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          {person.shortBio}
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-4 text-xs font-medium">
          <Link
            href={`/authors/${person.slug}`}
            className="text-primary hover:underline"
          >
            View author profile
          </Link>
          <a
            href={person.linkedin}
            target="_blank"
            rel="noopener noreferrer"
            className="text-muted-foreground hover:text-foreground"
          >
            LinkedIn
          </a>
          <a
            href={person.github}
            target="_blank"
            rel="noopener noreferrer"
            className="text-muted-foreground hover:text-foreground"
          >
            GitHub
          </a>
          <a
            href={person.x}
            target="_blank"
            rel="noopener noreferrer"
            className="text-muted-foreground hover:text-foreground"
          >
            X
          </a>
        </div>
      </div>
    </div>
  );
}
