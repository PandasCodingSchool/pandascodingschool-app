"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

export function ReelonAnimations() {
  const pathname = usePathname();

  useEffect(() => {
    const cleanup = (function initReelonMotion() {
      const reduced = () =>
        window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
        document.body.classList.contains("reduced-motion");

      const progressEl = document.getElementById("reelon-progress");
      const kineticEls = Array.from(
        document.querySelectorAll<HTMLElement>("[data-kinetic-band]")
      );

      let rafScroll = 0;
      const onScroll = () => {
        if (rafScroll) return;
        rafScroll = requestAnimationFrame(() => {
          rafScroll = 0;
          const doc = document.documentElement;
          const max = Math.max(1, doc.scrollHeight - window.innerHeight);
          const ratio = Math.min(1, Math.max(0, window.scrollY / max));
          if (progressEl) {
            progressEl.style.transform = `scaleX(${ratio})`;
          }
          if (!reduced()) {
            revealVisible();
            const shift = -(window.scrollY * 0.12) % 320;
            for (const el of kineticEls) {
              el.style.transform = `translate3d(${shift}px, 0, 0)`;
            }
          }
        });
      };

      // IntersectionObserver Scroll-Reveal
      const revealEls = Array.from(
        document.querySelectorAll<HTMLElement>("[data-reveal]")
      );
      if (!reduced()) {
        document.documentElement.classList.add("reelon-anim-ready");
      }
      function revealVisible() {
        const vh = window.innerHeight || 900;
        for (const el of revealEls) {
          const rect = el.getBoundingClientRect();
          if (rect.top < vh + 60) {
            el.setAttribute("data-reveal", "in");
          }
        }
      }

      onScroll();
      window.addEventListener("scroll", onScroll, { passive: true });
      window.addEventListener("resize", onScroll, { passive: true });

      let io: IntersectionObserver | null = null;
      if (reduced()) {
        revealEls.forEach((el) => el.setAttribute("data-reveal", "in"));
      } else if ("IntersectionObserver" in window && revealEls.length > 0) {
        revealVisible();
        io = new IntersectionObserver(
          (entries) => {
            for (const entry of entries) {
              if (entry.isIntersecting) {
                entry.target.setAttribute("data-reveal", "in");
                io?.unobserve(entry.target);
              }
            }
          },
          { threshold: 0.04, rootMargin: "0px 0px 80px 0px" }
        );
        revealEls.forEach((el) => {
          if (el.getAttribute("data-reveal") !== "in") {
            io?.observe(el);
          }
        });
      } else {
        revealEls.forEach((el) => el.setAttribute("data-reveal", "in"));
      }

      // Fine Pointer Custom Cursor + Magnetic Buttons + 3D Tilt Cards
      const finePointer = window.matchMedia("(pointer: fine)").matches;
      const dot = document.getElementById("reelon-cursor-dot");
      const ring = document.getElementById("reelon-cursor-ring");
      const labelEl = document.getElementById("reelon-cursor-label");

      let rafCursor = 0;
      let tx = window.innerWidth / 2;
      let ty = window.innerHeight / 2;
      let rx = tx;
      let ry = ty;
      let cursorActive = false;

      const tickCursor = () => {
        if (!cursorActive || reduced()) {
          rafCursor = 0;
          return;
        }
        rx += (tx - rx) * 0.14;
        ry += (ty - ry) * 0.14;
        if (dot) dot.style.transform = `translate3d(${tx}px, ${ty}px, 0)`;
        if (ring) ring.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;
        rafCursor = requestAnimationFrame(tickCursor);
      };

      const onPointerMove = (e: PointerEvent) => {
        if (!finePointer || reduced()) return;
        tx = e.clientX;
        ty = e.clientY;
        if (!cursorActive) {
          cursorActive = true;
          document.documentElement.classList.add("has-custom-cursor");
          rx = tx;
          ry = ty;
          if (!rafCursor) rafCursor = requestAnimationFrame(tickCursor);
        }

        const target = e.target as HTMLElement | null;
        const cursorNode = target?.closest<HTMLElement>("[data-cursor]");
        if (ring && labelEl) {
          const val = cursorNode?.getAttribute("data-cursor");
          if (val === "button") {
            ring.classList.add("is-button");
            ring.classList.remove("has-label");
            labelEl.textContent = "";
          } else if (val) {
            ring.classList.add("has-label");
            ring.classList.remove("is-button");
            labelEl.textContent = val;
          } else {
            ring.classList.remove("is-button", "has-label");
            labelEl.textContent = "";
          }
        }
      };

      const onPointerLeaveWindow = () => {
        cursorActive = false;
        document.documentElement.classList.remove("has-custom-cursor", "reelon-anim-ready");
      };

      if (finePointer && !reduced()) {
        window.addEventListener("pointermove", onPointerMove, { passive: true });
        document.addEventListener("mouseleave", onPointerLeaveWindow);
      }

      // Magnetic CTAs (~24% damped offset)
      const magneticCleanups: Array<() => void> = [];
      if (finePointer && !reduced()) {
        document
          .querySelectorAll<HTMLElement>("[data-magnetic]")
          .forEach((btn) => {
            const onMove = (e: PointerEvent) => {
              const r = btn.getBoundingClientRect();
              const dx = (e.clientX - (r.left + r.width / 2)) * 0.24;
              const dy = (e.clientY - (r.top + r.height / 2)) * 0.24;
              btn.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
            };
            const onLeave = () => {
              btn.style.transform = "translate3d(0, 0, 0)";
            };
            btn.addEventListener("pointermove", onMove);
            btn.addEventListener("pointerleave", onLeave);
            magneticCleanups.push(() => {
              btn.removeEventListener("pointermove", onMove);
              btn.removeEventListener("pointerleave", onLeave);
            });
          });
      }

      // 3D Tilt & Specular Sheen Cards
      const tiltCleanups: Array<() => void> = [];
      if (finePointer && !reduced()) {
        document.querySelectorAll<HTMLElement>("[data-tilt]").forEach((card) => {
          const maxTilt = Number(card.getAttribute("data-tilt-max") || "6");
          const onMove = (e: PointerEvent) => {
            const r = card.getBoundingClientRect();
            const px = (e.clientX - r.left) / r.width;
            const py = (e.clientY - r.top) / r.height;
            const rxVal = (0.5 - py) * (maxTilt * 2);
            const ryVal = (px - 0.5) * (maxTilt * 2);
            card.style.setProperty("--gx", `${(px * 100).toFixed(1)}%`);
            card.style.setProperty("--gy", `${(py * 100).toFixed(1)}%`);
            card.style.transform = `perspective(1400px) rotateX(${rxVal.toFixed(2)}deg) rotateY(${ryVal.toFixed(2)}deg) translateY(-4px)`;
          };
          const onLeave = () => {
            card.style.transform =
              "perspective(1400px) rotateX(0deg) rotateY(0deg) translateY(0px)";
          };
          card.addEventListener("pointermove", onMove);
          card.addEventListener("pointerleave", onLeave);
          tiltCleanups.push(() => {
            card.removeEventListener("pointermove", onMove);
            card.removeEventListener("pointerleave", onLeave);
          });
        });
      }

      return () => {
        window.removeEventListener("scroll", onScroll);
        window.removeEventListener("resize", onScroll);
        window.removeEventListener("pointermove", onPointerMove);
        document.removeEventListener("mouseleave", onPointerLeaveWindow);
        document.documentElement.classList.remove("has-custom-cursor", "reelon-anim-ready");
        if (rafScroll) cancelAnimationFrame(rafScroll);
        if (rafCursor) cancelAnimationFrame(rafCursor);
        io?.disconnect();
        magneticCleanups.forEach((fn) => fn());
        tiltCleanups.forEach((fn) => fn());
      };
    })();

    return cleanup;
  }, [pathname]);

  return (
    <>
      {/* Top Scroll Progress Bar */}
      <div id="reelon-progress" className="reelon-progress" aria-hidden="true" />

      {/* Ambient Glow Orbs */}
      <div className="reelon-orb-wrap" aria-hidden="true">
        <div className="reelon-orb reelon-orb-1" />
        <div className="reelon-orb reelon-orb-2" />
      </div>

      {/* Smooth-Lagging Custom Cursor */}
      <div id="reelon-cursor-dot" className="reelon-cursor-dot" aria-hidden="true" />
      <div id="reelon-cursor-ring" className="reelon-cursor-ring" aria-hidden="true">
        <span id="reelon-cursor-label" className="reelon-cursor-label" />
      </div>
    </>
  );
}
