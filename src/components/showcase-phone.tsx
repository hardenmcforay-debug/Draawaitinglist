import type { ReactNode } from "react";
import Image from "next/image";

type ShowcasePhoneProps = {
  children: ReactNode;
};

export function ShowcasePhone({ children }: ShowcasePhoneProps) {
  return (
    <div className="showcase-phone" aria-hidden="true">
      <div className="showcase-phone-frame">
        <div className="showcase-phone-screen">
          <div className="showcase-phone-speaker" />
          <div className="showcase-phone-ui">{children}</div>
        </div>
      </div>
    </div>
  );
}

export function WalletScreen() {
  return (
    <div className="showcase-app-shot">
      <Image
        src="/images/draa-wallet-app.jpg"
        alt=""
        fill
        unoptimized
        sizes="(min-width: 1024px) 15.6rem, (min-width: 768px) 17.2rem, 16.4rem"
        className="showcase-app-shot-image"
      />
    </div>
  );
}

export function TicketsScreen() {
  return (
    <div className="showcase-app-shot">
      <Image
        src="/images/draa-tickets-app.jpg"
        alt=""
        fill
        unoptimized
        sizes="(min-width: 1024px) 15.6rem, (min-width: 768px) 17.2rem, 16.4rem"
        className="showcase-app-shot-image"
      />
    </div>
  );
}

export function ServicesScreen() {
  return (
    <div className="showcase-app-shot">
      <Image
        src="/images/draa-services-app.jpg"
        alt=""
        fill
        unoptimized
        sizes="(min-width: 1024px) 15.6rem, (min-width: 768px) 17.2rem, 16.4rem"
        className="showcase-app-shot-image"
      />
    </div>
  );
}
