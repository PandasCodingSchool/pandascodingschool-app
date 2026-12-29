"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Menu, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetTrigger,
  SheetTitle,
} from "@/components/ui/sheet";
import { ThemeToggle } from "@/components/theme-toggle";
import { PandaNavTile } from "@/components/panda-mascot";
import { mainNav, siteConfig } from "@/lib/config";
import { cn } from "@/lib/utils";
import { useCallback, useEffect, useRef, useState } from "react";

export function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const navRef = useRef<HTMLElement>(null);
  const [pill, setPill] = useState<{ left: number; width: number; visible: boolean }>({
    left: 0,
    width: 0,
    visible: false,
  });

  const movePillTo = useCallback((el: HTMLElement | null) => {
    const nav = navRef.current;
    if (!nav || !el) {
      setPill((p) => (p.visible ? { ...p, visible: false } : p));
      return;
    }
    const navRect = nav.getBoundingClientRect();
    const elRect = el.getBoundingClientRect();
    setPill({
      left: elRect.left - navRect.left,
      width: elRect.width,
      visible: true,
    });
  }, []);

  const syncActivePill = useCallback(() => {
    const nav = navRef.current;
    if (!nav) return;
    const active = nav.querySelector<HTMLElement>("[data-active='true']");
    movePillTo(active);
  }, [movePillTo]);

  useEffect(() => {
    syncActivePill();
    window.addEventListener("resize", syncActivePill);
    return () => window.removeEventListener("resize", syncActivePill);
  }, [pathname, syncActivePill]);

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = search.trim();
    router.push(trimmed ? `/blog?q=${encodeURIComponent(trimmed)}` : "/blog");
    setOpen(false);
  }

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border bg-[#F5F4EF]/85 backdrop-blur-md transition-colors dark:bg-[#141311]/88">
      <div className="mx-auto flex h-[68px] max-w-[1240px] items-center justify-between gap-4 px-5 sm:px-8">
        <Link href="/" className="group flex shrink-0 items-center gap-2.5">
          <PandaNavTile />
          <span className="hidden whitespace-nowrap text-[16px] font-bold tracking-[-0.02em] text-foreground sm:inline md:hidden lg:inline">
            {siteConfig.name}
          </span>
        </Link>

        <nav
          ref={navRef}
          onMouseLeave={syncActivePill}
          className="relative hidden items-center gap-1 rounded-full border border-border bg-card p-1 shadow-[0_1px_3px_var(--shadow-soft)] lg:flex"
        >
          <span
            aria-hidden="true"
            style={{
              width: pill.width,
              transform: `translate3d(${pill.left}px, 0, 0)`,
              opacity: pill.visible ? 1 : 0,
              transition:
                "transform 0.36s cubic-bezier(0.2, 0.9, 0.25, 1.15), width 0.36s cubic-bezier(0.2, 0.9, 0.25, 1.15), opacity 0.2s ease",
            }}
            className="pointer-events-none absolute bottom-1 left-0 top-1 rounded-full bg-[#FFC94F]"
          />
          {mainNav.map((item) => {
            const isActive =
              pathname === item.href ||
              (item.href !== "/" && pathname.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                data-active={isActive ? "true" : "false"}
                onMouseEnter={(e) => movePillTo(e.currentTarget)}
                className={cn(
                  "relative z-10 whitespace-nowrap rounded-full px-2.5 py-1 text-[12.5px] font-medium transition-colors xl:px-3 xl:text-[13.5px]",
                  isActive
                    ? "font-semibold text-[#17150E]"
                    : "text-muted-foreground hover:text-[#17150E]",
                )}
              >
                {item.title}
              </Link>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          <form onSubmit={handleSearch} className="hidden 2xl:block">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
              <Input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search..."
                aria-label="Search blog"
                className="h-9 w-36 rounded-full border-border bg-card pl-8 text-sm text-foreground placeholder:text-[var(--text-muted)] 2xl:w-44"
              />
            </div>
          </form>
          <Link
            href="/newsletter"
            className="btn-panda-yellow hidden rounded-[10px] px-4 py-2 text-[13.5px] font-semibold sm:inline-flex"
          >
            Newsletter
          </Link>
          <ThemeToggle />

          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger
              className="lg:hidden"
              render={
                <Button variant="ghost" size="icon" className="h-9 w-9 border border-border bg-card" />
              }
            >
              <Menu className="h-5 w-5" />
              <span className="sr-only">Menu</span>
            </SheetTrigger>
            <SheetContent side="right" className="w-72">
              <SheetTitle className="flex items-center gap-2.5 text-base font-bold">
                <PandaNavTile />
                <span>{siteConfig.name}</span>
              </SheetTitle>
              <form onSubmit={handleSearch} className="mt-6">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search blog..."
                    aria-label="Search blog"
                    className="h-9 w-full pl-8"
                  />
                </div>
              </form>
              <nav className="mt-4 flex flex-col gap-1">
                {mainNav.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setOpen(false)}
                    className={cn(
                      "rounded-lg px-3 py-2 text-sm font-medium transition-colors hover:bg-secondary",
                      pathname === item.href
                        ? "bg-[#FFC94F] font-semibold text-[#17150E]"
                        : "text-muted-foreground",
                    )}
                  >
                    {item.title}
                  </Link>
                ))}
                <Link
                  href="/newsletter"
                  onClick={() => setOpen(false)}
                  className="btn-panda-yellow mt-4 inline-flex justify-center rounded-lg px-4 py-2 text-sm font-semibold"
                >
                  Newsletter
                </Link>
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
