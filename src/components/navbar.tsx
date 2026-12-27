"use client";

import { useEffect, useState } from "react";
import { DodgeWaitlistButton } from "@/components/dodge-waitlist-button";
import { Logo } from "@/components/logo";
import { WAITLIST_ANCHOR } from "@/lib/constants";

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [pastHero, setPastHero] = useState(false);

  useEffect(() => {
    const update = () => {
      setScrolled(window.scrollY > 16);
      const hero = document.getElementById("hero");
      const header = document.querySelector("header");
      if (!hero) {
        setPastHero(true);
        return;
      }
      const navBottom = header ? header.getBoundingClientRect().bottom : 0;
      const heroBottom = hero.getBoundingClientRect().bottom;
      // The hero stays tall because of the phone mockup, so the next section
      // is already on screen before the hero fully clears the navbar.
      const revealLine = Math.max(navBottom + 24, window.innerHeight * 0.62);
      setPastHero(heroBottom <= revealLine);
    };

    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    document.addEventListener("scroll", update, { passive: true });

    const hero = document.getElementById("hero");
    const observer = hero
      ? new IntersectionObserver(update, { threshold: [0, 0.01, 0.1, 0.25, 0.5, 1] })
      : null;
    if (hero && observer) observer.observe(hero);

    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      document.removeEventListener("scroll", update);
      observer?.disconnect();
    };
  }, []);

  return (
    <header className="pointer-events-none fixed inset-x-[0.65rem] top-[0.85rem] z-50 px-5 pt-3 sm:inset-x-[2.4rem] sm:top-[1.15rem] sm:px-8 sm:pt-4 lg:inset-x-12 lg:px-12">
      <div
        className={`pointer-events-auto flex h-[4.05rem] w-full items-center justify-between gap-2 rounded-full border py-0 pl-4 pr-4 sm:h-[4.5rem] sm:gap-4 sm:pl-5 sm:pr-5 ${
          scrolled
            ? "border-white/10 bg-black/90 shadow-[0_18px_50px_-28px_rgba(0,0,0,0.95)] backdrop-blur-xl"
            : "border-white/8 bg-black shadow-[0_14px_40px_-24px_rgba(0,0,0,0.85)]"
        } transition-[background,border,box-shadow] duration-300`}
      >
        <a href="/" className="ml-3 rounded-full focus-visible:outline-none" aria-label="Draa">
          <Logo inverted size="lg" variant="navbar" />
        </a>

        {pastHero ? (
          <DodgeWaitlistButton
            href={`/#${WAITLIST_ANCHOR}`}
            className="btn-nav btn-nav-lg shrink-0"
            maxX={40}
            maxY={8}
          />
        ) : null}
      </div>
    </header>
  );
}
