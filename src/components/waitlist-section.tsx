import { Reveal } from "@/components/reveal";
import { WaitlistForm } from "@/components/waitlist-form";
import { WAITLIST_ANCHOR } from "@/lib/constants";

export function WaitlistSection() {
  return (
    <section
      id={WAITLIST_ANCHOR}
      className="relative overflow-hidden bg-transparent pb-8 pt-12 text-white sm:pb-10 sm:pt-14 lg:pb-8"
    >
      <div className="relative mx-auto grid max-w-6xl items-start gap-12 px-5 sm:px-8 lg:grid-cols-[0.9fr_1.1fr]">
        <Reveal>
          <p className="section-kicker waitlist-kicker max-sm:hidden">Waiting list</p>
          <h2 className="mt-3 font-display max-sm:mt-0 text-[clamp(1.7rem,4.4vw,2.75rem)] max-sm:text-[clamp(1.9rem,9.5vw,2.6rem)] font-black leading-[1.05] tracking-[-0.045em] text-white max-lg:text-center">
            <span className="max-lg:block">EXPERIENCE</span>{" "}
            <span className="max-lg:block">DRAA FIRST.</span>
          </h2>
          <p className="mt-4 max-w-md text-[1.02rem] leading-relaxed text-white/60 max-lg:mx-auto max-lg:text-center">
            Join our waiting list and be part of what&apos;s coming.
          </p>
        </Reveal>

        <Reveal delay={80}>
          <div className="form-shell">
            <WaitlistForm />
          </div>
        </Reveal>
      </div>
    </section>
  );
}
