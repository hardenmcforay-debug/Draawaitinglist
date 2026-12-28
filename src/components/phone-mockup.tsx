import Image from "next/image";

export function PhoneMockup() {
  return (
    <div
      className="hero-phone relative aspect-[9/17.4] w-[min(100%,16rem)] shrink-0 sm:w-[17.5rem] lg:w-full lg:max-w-none"
      aria-hidden="true"
    >
      {/* Device frame — slight left turn on the vertical axis */}
      <div className="hero-phone-tilt flex h-full w-full flex-col rounded-[2.75rem] p-[0.55rem] sm:rounded-[3rem] sm:p-[0.65rem]">
        <div className="hero-phone-screen relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-[2.2rem] sm:rounded-[2.4rem]">
          <div className="hero-phone-speaker" />
          <div className="hero-phone-splash flex min-h-0 flex-1 flex-col items-center justify-center px-7">
            <Image
              src="/images/draa-splash-logo.png"
              alt=""
              width={120}
              height={136}
              sizes="96px"
              preload
              className="hero-phone-splash-logo h-auto w-[31%] object-contain"
            />
            <span className="hero-phone-splash-bar" />
          </div>
        </div>
      </div>
    </div>
  );
}
