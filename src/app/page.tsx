import { About } from "@/components/about";
import { Everybody } from "@/components/everybody";
import { Faq } from "@/components/faq";
import { Footer } from "@/components/footer";
import { Hero } from "@/components/hero";
import { Navbar } from "@/components/navbar";
import { Services } from "@/components/services";
import { WaitlistSection } from "@/components/waitlist-section";

export default function Home() {
  return (
    <div id="top">
      <Navbar />
      <main>
        <Hero />
        <WaitlistSection />
        <Services />
        <Everybody />
        <About />
        <Faq />
      </main>
      <Footer />
    </div>
  );
}
