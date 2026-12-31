import type { Metadata } from "next";
import { Footer } from "@/components/footer";
import { Navbar } from "@/components/navbar";
import { PrivacyBackButton } from "@/components/privacy-back-button";

export const metadata: Metadata = {
  title: "Privacy policy",
  description:
    "How Draa collects, uses, and protects information shared through the waiting list.",
  alternates: {
    canonical: "/privacy",
  },
};

export default function PrivacyPage() {
  return (
    <div id="top">
      <Navbar />
      <main className="privacy-page">
        <PrivacyBackButton />
        <h1 className="section-title">PRIVACY POLICY</h1>
        <p className="privacy-updated">Last updated 31 December 2026</p>

        <section>
          <h2>Who this covers</h2>
          <p>
            This policy explains how Draa handles information you share when you
            join the waiting list on this site. Draa is an upcoming digital
            platform in Sierra Leone.
          </p>
        </section>

        <section>
          <h2>What we collect</h2>
          <p>When you join the waiting list, we collect:</p>
          <ul>
            <li>Full name</li>
            <li>Phone or WhatsApp number</li>
            <li>Email address, if you choose to share one</li>
            <li>City or district</li>
            <li>Occupation</li>
            <li>How you heard about Draa</li>
            <li>The services you are interested in</li>
          </ul>
          <p>
            The site may also use your IP address and phone number for a short
            time to limit repeated sign-up attempts. Those checks stay on the
            server, use hashed identifiers, and are not saved with your waiting
            list entry.
          </p>
        </section>

        <section>
          <h2>How we use it</h2>
          <p>We use waiting list information to:</p>
          <ul>
            <li>Keep your place on the Draa waiting list</li>
            <li>Contact you about Draa, early access, and important updates</li>
            <li>Understand which services people want</li>
          </ul>
        </section>

        <section>
          <h2>Cookies</h2>
          <p>
            This site does not use cookies. Draa does not set cookies for
            sign-in, tracking, or advertising, and waiting list details are not
            stored in cookies.
          </p>
        </section>

        <section>
          <h2>Where it is stored</h2>
          <p>
            Waiting list details are stored with our database provider, Supabase.
            We do not sell your personal information.
          </p>
        </section>

        <section>
          <h2>Your choices</h2>
          <p>
            You can ask us to update or remove your waiting list details. Use
            the same phone number or email you joined with so we can find your
            entry.
          </p>
        </section>
      </main>
      <Footer />
    </div>
  );
}
