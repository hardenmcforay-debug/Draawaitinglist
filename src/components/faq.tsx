"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { Reveal } from "@/components/reveal";

const faqs = [
  {
    question: "What is Draa?",
    answer:
      "Draa is an upcoming digital platform in Sierra Leone that brings everyday services together in one convenient place.",
  },
  {
    question: "What services will Draa offer?",
    answer:
      "Draa is being built for inter-city travel, city rides, bill payments, and financial services, including bus, flight, and ferry bookings and a Draa Card.",
  },
  {
    question: "Where will Draa be available?",
    answer: "Draa is being built for people across Sierra Leone.",
  },
  {
    question: "Who is Draa for?",
    answer:
      "Draa is designed for individuals, professionals, and businesses who want everyday services in one place.",
  },
  {
    question: "How do I join the waiting list?",
    answer:
      "Use the waiting list form to share your name, phone or WhatsApp number, city or district, and the services you are interested in.",
  },
  {
    question: "What happens after I join the waiting list?",
    answer:
      "You can hear about Draa’s progress, get notified when early access becomes available, and receive important announcements about upcoming services.",
  },
  {
    question: "Is Draa available to use now?",
    answer:
      "Draa is not live yet. Join the waiting list to be first to experience Draa.",
  },
];

export function Faq() {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  return (
    <section id="faq" className="bg-transparent pb-20 pt-4 sm:pb-24 sm:pt-6">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 sm:px-8 lg:grid-cols-[0.85fr_1.15fr] lg:items-start lg:gap-16">
        <Reveal>
          <h2 className="font-display mx-auto max-w-md text-center text-[clamp(1.15rem,5.6vw,2.05rem)] max-sm:text-[clamp(1.9rem,9.5vw,2.5rem)] font-black leading-[1.05] tracking-[-0.045em] text-white sm:text-[2.5rem] lg:mx-0 lg:text-left lg:text-[2.75rem]">
            GOOD QUESTIONS.
          </h2>
          <p className="section-copy mx-auto mt-6 max-w-md text-center lg:mx-0 lg:text-left">
            A few things you might be wondering.
          </p>
        </Reveal>

        <Reveal delay={60}>
          <div className="faq-list">
            {faqs.map((faq, index) => {
              const open = openIndex === index;
              const panelId = `faq-panel-${index}`;
              const buttonId = `faq-button-${index}`;

              return (
                <div key={faq.question} className={`faq-item ${open ? "is-open" : ""}`}>
                  <h3>
                    <button
                      id={buttonId}
                      type="button"
                      className="faq-trigger"
                      aria-expanded={open}
                      aria-controls={panelId}
                      onClick={() => setOpenIndex(open ? null : index)}
                    >
                      <span>{faq.question}</span>
                      <ChevronDown className="faq-icon" strokeWidth={1.8} aria-hidden="true" />
                    </button>
                  </h3>
                  <div
                    id={panelId}
                    role="region"
                    aria-labelledby={buttonId}
                    className="faq-panel"
                  >
                    <div className="faq-panel-inner">
                      <p>{faq.answer}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
