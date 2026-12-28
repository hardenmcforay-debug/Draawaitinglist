import Image from "next/image";
import { Reveal } from "@/components/reveal";

const people = [
  {
    src: "/images/everybody/nurse-woman.jpg",
    alt: "Healthcare worker in a white coat with a stethoscope",
    position: "center 18%",
  },
  {
    src: "/images/everybody/engineer-man.jpg",
    alt: "Male engineer wearing a hard hat and safety vest on a construction site",
    position: "center 16%",
  },
  {
    src: "/images/everybody/trader-woman.jpg",
    alt: "Market trader standing at her stall",
    position: "78% 28%",
  },
  {
    src: "/images/everybody/teacher-man.jpg",
    alt: "Teacher smiling while working at a desk",
    position: "center 32%",
  },
  {
    src: "/images/everybody/farmer-man.jpg",
    alt: "Farmer smiling in a green field",
    position: "center 20%",
  },
  {
    src: "/images/everybody/office-woman.jpg",
    alt: "Office professional seated at a desk",
    position: "center 42%",
  },
  {
    src: "/images/everybody/driver-man.jpg",
    alt: "Driver smiling from a vehicle window",
    position: "center 42%",
  },
  {
    src: "/images/everybody/student-woman.jpg",
    alt: "University student smiling in professional attire",
    position: "center 22%",
  },
];

const collages = [people.slice(0, 4), people.slice(4, 8)];

export function Everybody() {
  return (
    <section className="everybody-section bg-transparent pt-14 pb-14 sm:pt-16 sm:pb-16" id="everybody">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <Reveal className="text-center">
          <h2 className="font-display text-[clamp(1.7rem,5.6vw,2.5rem)] max-sm:text-[clamp(1.9rem,9.5vw,2.5rem)] font-black leading-[1.05] tracking-[-0.045em] text-white sm:text-[2.5rem] lg:text-[2.75rem] xl:text-[3.1rem]">
            <span className="block whitespace-nowrap">DRAA IS FOR</span>
            <span className="block whitespace-nowrap">EVERYBODY</span>
          </h2>
          <p className="section-copy mx-auto mt-4 max-w-2xl">
            Designed for individuals, professionals, and businesses to access
            everyday services in one place.
          </p>
        </Reveal>

        <div className="everybody-collages mt-10">
          {collages.map((group, groupIndex) => (
            <div className="everybody-collage" key={group[0].src}>
              {group.map((person, index) => (
                <Reveal
                  key={person.src}
                  className={`everybody-slot ${index < 2 ? "everybody-slot-tall" : "everybody-slot-wide"}`}
                  delay={(groupIndex * 4 + index) * 50}
                >
                  <div className="everybody-card">
                    <Image
                      src={person.src}
                      alt={person.alt}
                      fill
                      sizes="(max-width: 767px) 62vw, (max-width: 1023px) 46vw, 28vw"
                      className="everybody-photo"
                      style={{ objectPosition: person.position }}
                    />
                  </div>
                </Reveal>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
