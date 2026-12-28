import Image from "next/image";
import { SITE_NAME } from "@/lib/constants";

type LogoProps = {
  className?: string;
  inverted?: boolean;
  size?: "md" | "lg";
  variant?: "default" | "navbar";
};

export function Logo({
  className = "",
  inverted = false,
  size = "md",
  variant = "default",
}: LogoProps) {
  const wordmark = inverted ? "text-white" : "text-white";
  const large = size === "lg";
  const navbar = variant === "navbar";

  return (
    <span
      className={`inline-flex items-center ${large ? "gap-2 sm:gap-3" : "gap-2.5"} ${className}`}
    >
      {navbar ? (
        <span
          className={`relative flex items-center justify-center overflow-hidden rounded-full bg-transparent ${
            large ? "h-[3.25rem] w-[3.25rem] translate-y-0.5 sm:h-[3.75rem] sm:w-[3.75rem] sm:translate-y-1" : "h-9 w-9"
          }`}
          aria-hidden="true"
        >
          <Image
            src="/images/draa-logo.png"
            alt=""
            width={72}
            height={72}
            sizes="72px"
            preload
            className="h-full w-full object-contain"
          />
        </span>
      ) : (
        <span
          className={`relative flex items-center justify-center rounded-full bg-white ${
            large ? "h-10 w-10 sm:h-11 sm:w-11" : "h-9 w-9"
          }`}
          aria-hidden="true"
        >
          <svg
            viewBox="0 0 32 32"
            className={large ? "h-[18px] w-[18px] sm:h-5 sm:w-5" : "h-[17px] w-[17px]"}
            fill="none"
          >
            <path
              d="M11 8h5.4c3.2 0 5.3 1.9 5.3 4.7 0 1.9-1 3.3-2.7 4.1 1.9.7 3.1 2.3 3.1 4.4 0 3.1-2.4 5-5.9 5H11V8Z"
              fill="#2f6bff"
              fillOpacity="0.2"
            />
            <path
              d="M13.2 10.4h3.6c1.9 0 3.1 1 3.1 2.6s-1.2 2.6-3.1 2.6h-3.6v-5.2Zm0 6.6h4c2.1 0 3.3 1.1 3.3 2.8s-1.2 2.8-3.3 2.8h-4V17Z"
              fill="#2f6bff"
            />
          </svg>
        </span>
      )}
      {navbar ? null : (
        <span
          className={`font-display font-black tracking-[-0.04em] ${
            large ? "text-[1.9rem] leading-none sm:text-[2.25rem]" : "text-[1.12rem]"
          } ${wordmark}`}
        >
          {SITE_NAME}
        </span>
      )}
    </span>
  );
}
