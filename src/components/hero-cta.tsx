import { DodgeWaitlistButton } from "@/components/dodge-waitlist-button";

export function HeroCta({ href }: { href: string }) {
  return (
    <div className="hero-cta mt-6 flex justify-center">
      <DodgeWaitlistButton
        href={href}
        className="btn-nav btn-nav-lg btn-hero shrink-0"
      />
    </div>
  );
}
