import Link from "next/link";
import { SOCIAL_LINKS } from "@/lib/constants";

type SocialId = (typeof SOCIAL_LINKS)[number]["id"];

function SocialIcon({ id }: { id: SocialId }) {
  if (id === "tiktok") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path
          fill="currentColor"
          d="M14.6 3h2.7c.2 1.7.9 3.1 2.2 4.2 1 .8 2.2 1.3 3.5 1.5v2.9c-1.6-.1-3.1-.6-4.4-1.5v6.4c0 3.6-2.9 6.5-6.5 6.5S5.6 20.1 5.6 16.5 8.5 10 12.1 10c.3 0 .6 0 .9.1v3.1c-.3-.1-.6-.1-.9-.1-1.8 0-3.3 1.5-3.3 3.4s1.5 3.4 3.3 3.4 3.3-1.5 3.3-3.4V3Z"
        />
      </svg>
    );
  }

  if (id === "instagram") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path
          fill="currentColor"
          d="M8.2 3h7.6A5.2 5.2 0 0 1 21 8.2v7.6A5.2 5.2 0 0 1 15.8 21H8.2A5.2 5.2 0 0 1 3 15.8V8.2A5.2 5.2 0 0 1 8.2 3Zm0 1.8A3.4 3.4 0 0 0 4.8 8.2v7.6a3.4 3.4 0 0 0 3.4 3.4h7.6a3.4 3.4 0 0 0 3.4-3.4V8.2a3.4 3.4 0 0 0-3.4-3.4H8.2Zm8.15 1.35a1.15 1.15 0 1 1 0 2.3 1.15 1.15 0 0 1 0-2.3ZM12 8.1A3.9 3.9 0 1 1 8.1 12 3.9 3.9 0 0 1 12 8.1Zm0 1.8A2.1 2.1 0 1 0 14.1 12 2.1 2.1 0 0 0 12 9.9Z"
        />
      </svg>
    );
  }

  if (id === "facebook") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path
          fill="currentColor"
          d="M14.2 21v-7.2h2.4l.4-2.8h-2.8V9.2c0-.8.2-1.4 1.4-1.4H17V5.3c-.3 0-1.2-.1-2.3-.1-2.3 0-3.8 1.4-3.8 4v2.2H8.5v2.8h2.4V21h3.3Z"
        />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
        <path
          fill="currentColor"
          d="M12.04 2C6.58 2 2.15 6.4 2.15 11.83c0 1.74.46 3.44 1.34 4.94L2 22l5.4-1.41a9.96 9.96 0 0 0 4.64 1.18h.01c5.46 0 9.89-4.4 9.89-9.84C21.94 6.4 17.5 2 12.04 2Zm0 17.96h-.01a8.2 8.2 0 0 1-4.18-1.15l-.3-.18-3.2.84.86-3.12-.2-.32a8.14 8.14 0 0 1-1.26-4.37c0-4.5 3.69-8.16 8.23-8.16 2.2 0 4.26.85 5.81 2.4a8.1 8.1 0 0 1 2.4 5.77c0 4.5-3.69 8.29-8.15 8.29Zm4.51-6.12c-.25-.12-1.46-.72-1.69-.8-.23-.08-.39-.12-.56.12-.16.25-.64.8-.78.97-.14.16-.29.18-.54.06-.25-.12-1.05-.38-2-1.23-.74-.66-1.24-1.47-1.38-1.72-.15-.25-.02-.38.11-.51.11-.11.25-.29.37-.43.12-.15.16-.25.25-.41.08-.17.04-.31-.02-.43-.06-.12-.56-1.34-.76-1.84-.2-.48-.41-.42-.56-.42h-.48c-.16 0-.43.06-.66.31-.23.25-.86.84-.86 2.05s.88 2.38 1 2.54c.12.17 1.74 2.66 4.22 3.73.59.25 1.05.41 1.41.52.59.19 1.13.16 1.56.1.47-.07 1.46-.6 1.67-1.17.21-.58.21-1.07.14-1.17-.06-.11-.22-.17-.47-.29Z"
        />
    </svg>
  );
}

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="site-footer-card">
        <h2 className="sr-only">Be part of what&apos;s coming.</h2>
        <div className="site-footer-hero" aria-hidden="true">
          <p className="site-footer-line site-footer-line-top">
            <span className="site-footer-lead">
              BE PART<span className="site-footer-of-inline"> OF</span>
            </span>
            <span className="site-footer-note">
              <span className="site-footer-note-copy">
                Everyday services
                <br />
                connected on
                <br />
                one platform.
              </span>
            </span>
            <span className="site-footer-of">OF</span>
          </p>
          <p className="site-footer-line site-footer-line-wide">WHAT&apos;S COMING.</p>
        </div>

        <div className="site-footer-meta">
          <div>
            <p className="site-footer-copy">© {new Date().getFullYear()} Draa.</p>
            <nav className="site-footer-links" aria-label="Footer">
              <Link href="/privacy">Privacy policy</Link>
            </nav>
          </div>
          <nav className="site-footer-socials" aria-label="Social">
            {SOCIAL_LINKS.map((item) =>
              item.href ? (
                <a
                  key={item.id}
                  className="site-footer-social"
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={item.label}
                >
                  <SocialIcon id={item.id} />
                </a>
              ) : (
                <span
                  key={item.id}
                  className="site-footer-social"
                  role="img"
                  aria-label={item.label}
                >
                  <SocialIcon id={item.id} />
                </span>
              ),
            )}
          </nav>
        </div>
      </div>
    </footer>
  );
}
