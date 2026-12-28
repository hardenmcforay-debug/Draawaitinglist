import { HeroCta } from "@/components/hero-cta";
import { PhoneMockup } from "@/components/phone-mockup";
import { WAITLIST_ANCHOR } from "@/lib/constants";

export function Hero() {
  return (
    <section id="hero" className="relative overflow-hidden bg-transparent pt-20 text-white sm:pt-40">
      <div className="relative mx-auto grid max-w-6xl grid-cols-1 items-start gap-10 px-5 pb-8 max-sm:flex max-sm:flex-col max-sm:items-stretch max-sm:gap-0 sm:px-8 sm:pb-10 lg:grid-cols-[minmax(0,1fr)_17.5rem] lg:gap-8 lg:pb-8 xl:grid-cols-[minmax(0,1fr)_18.5rem]">
        <div className="max-w-2xl pt-3 max-sm:contents lg:pt-8">
          <div className="max-sm:-order-2 max-sm:pt-3">
            <p className="hero-tag hero-tag-top mt-7 mb-4 sm:mt-9 sm:mb-5">
              <span className="hero-tag-dot" aria-hidden="true" />
              Join 100+ people waiting for Draa.
            </p>
            <h1 className="font-display text-[clamp(1.5rem,7.6vw,2.05rem)] font-black leading-[1.05] tracking-[-0.045em] sm:text-[2.5rem] lg:mt-1 lg:text-[2.75rem] xl:text-[3.1rem]">
              <span className="block whitespace-nowrap">EVERYDAY SERVICES</span>
              <span className="block whitespace-nowrap">CONNECTED ON</span>
              <span className="block whitespace-nowrap">ONE PLATFORM.</span>
            </h1>
          </div>
          <p className="hero-subcopy mt-6 leading-relaxed text-white/80 sm:mt-8">
            Join the waiting list and be first to experience Draa.
          </p>
          <HeroCta href={`#${WAITLIST_ANCHOR}`} />
          <p className="hero-tag hero-tag-bottom mt-6 self-center">
            <span className="hero-tag-dot" aria-hidden="true" />
            Join 100+ people waiting for Draa.
          </p>
        </div>

        <div className="hero-phone-slot flex justify-center max-sm:-order-1 max-sm:mt-2 lg:justify-end">
          <PhoneMockup />
        </div>
      </div>
    </section>
  );
}
