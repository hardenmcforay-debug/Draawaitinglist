import Image from "next/image";
import { Reveal } from "@/components/reveal";

export function About() {
  return (
    <section id="about" className="relative overflow-hidden bg-transparent pt-12 pb-20 sm:pt-16 sm:pb-24">
      <div className="relative mx-auto grid max-w-6xl gap-12 px-5 sm:px-8 lg:grid-cols-[0.95fr_1.05fr] lg:items-center lg:gap-16">
        <Reveal>
          <h2 className="font-display mx-auto max-w-md text-center text-[clamp(1.15rem,5.6vw,2.05rem)] max-sm:text-[clamp(1.6rem,7.8vw,2.2rem)] font-black leading-[1.05] tracking-[-0.045em] text-white sm:text-[2.5rem] lg:mx-0 lg:text-left lg:text-[2.75rem]">
            WE BELIEVE EVERYDAY SERVICES SHOULD BE EFFORTLESS.
          </h2>

          <p className="section-copy mx-auto mt-6 max-w-md text-center lg:mx-0 lg:text-left">
            Bringing inter-city travel, city rides, bill payments, and financial
            services together in one convenient platform across Sierra Leone.
          </p>
        </Reveal>

        <Reveal delay={60}>
          <div className="overflow-hidden rounded-[1.35rem] border border-white/10">
            <Image
              src="/images/about-card-logo-print.jpg"
              alt="Person holding a Draa payment card"
              width={720}
              height={540}
              sizes="(min-width: 1024px) 50vw, 100vw"
              className="h-full min-h-[280px] w-full object-cover sm:min-h-[360px]"
            />
          </div>
        </Reveal>
      </div>
    </section>
  );
}
