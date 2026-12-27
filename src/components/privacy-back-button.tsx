"use client";

import { useRouter } from "next/navigation";

type BrowserNavigation = {
  canGoBack: boolean;
  currentEntry: { index: number } | null;
  entries: () => Array<{ url?: string | null }>;
};

function previousPageIsOnThisSite() {
  const navigation = (window as Window & { navigation?: BrowserNavigation })
    .navigation;
  if (!navigation?.canGoBack || !navigation.currentEntry) return false;

  const previous = navigation.entries()[navigation.currentEntry.index - 1];
  if (!previous?.url) return false;

  try {
    return new URL(previous.url).origin === window.location.origin;
  } catch {
    return false;
  }
}

export function PrivacyBackButton() {
  const router = useRouter();

  return (
    <button
      type="button"
      className="privacy-back"
      aria-label="Back"
      onClick={() => {
        if (previousPageIsOnThisSite()) {
          router.back();
          return;
        }
        router.push("/");
      }}
    >
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path
          d="M9.8 3.2 5 8l4.8 4.8"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );
}
