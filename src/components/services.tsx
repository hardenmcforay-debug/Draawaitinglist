import { Reveal } from "@/components/reveal";
import { ShowcaseStandout } from "@/components/showcase-standout";
import {
  ServicesScreen,
  ShowcasePhone,
  TicketsScreen,
  WalletScreen,
} from "@/components/showcase-phone";

const experiences = [
  {
    number: "01",
    title: "Wallet",
    description:
      "Manage money and make transactions easily.",
    screen: <WalletScreen />,
  },
  {
    number: "02",
    title: "Tickets",
    description:
      "Book buses, city rides, flights and ferry journeys easily.",
    screen: <TicketsScreen />,
  },
  {
    number: "03",
    title: "Services",
    description:
      "Access everyday services, pay bills, and more.",
    screen: <ServicesScreen />,
  },
];

export function Services() {
  return (
    <section className="bg-transparent pb-14 pt-12 sm:pb-16 sm:pt-14" id="vision">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <Reveal className="text-center">
          <p className="section-kicker waitlist-kicker">Planned services</p>
        </Reveal>

        <div className="showcase-section mt-20">
          <div className="showcase-inner">
            <Reveal className="text-center">
              <div className="services-quote">
                <span className="services-quote-mark services-quote-open" aria-hidden="true">
                  “
                </span>
                <h2 className="services-heading">
                  <span className="block whitespace-nowrap">MORE OF WHAT YOU NEED.</span>
                  <span className="block whitespace-nowrap">ALL IN ONE PLACE.</span>
                </h2>
                <span className="services-quote-mark services-quote-close" aria-hidden="true">
                  ”
                </span>
              </div>
            </Reveal>

            <ShowcaseStandout>
              {experiences.map((experience, index) => (
                <Reveal key={experience.number} className="showcase-column" delay={index * 90}>
                  <div className="showcase-head">
                    <div className="showcase-index-row">
                      <p className="showcase-index">{experience.number}</p>
                      <span className="showcase-rule" aria-hidden="true" />
                      <span className="showcase-arrow" aria-hidden="true" />
                    </div>
                    <h3 className="showcase-title">{experience.title}</h3>
                  </div>
                  <p className="showcase-copy">
                    <span className="showcase-copy-text">{experience.description}</span>
                  </p>
                  <div className="showcase-phone-slot">
                    <ShowcasePhone>{experience.screen}</ShowcasePhone>
                  </div>
                </Reveal>
              ))}
            </ShowcaseStandout>
          </div>
        </div>
      </div>
    </section>
  );
}
