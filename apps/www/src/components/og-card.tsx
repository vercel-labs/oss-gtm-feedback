import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { ImageResponseOptions } from "@vercel/og";
import { appUrl } from "@feedback/config/url";

const fontsDir = join(process.cwd(), "fonts");

export const IMAGE_OPTIONS: ImageResponseOptions = {
  width: 1200,
  height: 630,
  fonts: [
    {
      name: "Geist Black",
      data: readFileSync(join(fontsDir, "Geist-Black.ttf")),
      weight: 900,
    },
    {
      name: "Geist Bold",
      data: readFileSync(join(fontsDir, "Geist-Bold.ttf")),
      weight: 700,
    },
    {
      name: "Geist Medium",
      data: readFileSync(join(fontsDir, "Geist-Medium.ttf")),
      weight: 500,
    },
    {
      name: "Geist",
      data: readFileSync(join(fontsDir, "Geist-Regular.ttf")),
      weight: 400,
    },
    {
      name: "Geist Mono",
      data: readFileSync(join(fontsDir, "Geist-Mono-Regular.ttf")),
      weight: 400,
    },
  ],
};

export function font(fontFamily: string) {
  return { fontFamily };
}

type OgCardProps = {
  title: string;
  subtitle?: string | undefined;
  label?: string | undefined;
  route?: string | undefined;
};

export function OgCard({ title, subtitle, label, route }: OgCardProps) {
  return (
    <div tw="flex flex-col w-full h-full bg-black text-white relative px-16 py-12">
      {/* triangle and title at top left */}
      <div tw="flex items-center justify-between mb-8">
        <div tw="flex items-center">
          <svg
            width="45"
            height="45"
            viewBox="0 0 76 65"
            fill="none"
            role="graphics-symbol"
          >
            <path d="m37.5274 0 36.1561 61.5H1.3713z" fill="#fff" />
          </svg>
          <div tw="text-4xl font-bold ml-4" style={font("Geist Black")}>
            gtm feedback
          </div>
        </div>
        <div tw="flex text-xl text-gray-600" style={font("Geist Mono")}>
          {appUrl}
        </div>
      </div>

      {/* main content - vertically centered */}
      <div tw="flex flex-col flex-1 justify-center">
        {/* label above title */}
        {label && (
          <div
            tw="flex text-2xl text-gray-600 uppercase tracking-wider mb-6"
            style={font("Geist Mono")}
          >
            {label}
          </div>
        )}

        {/* main content title */}
        <div tw="text-7xl font-bold leading-tight" style={font("Geist Black")}>
          {title}
        </div>

        {/* subtitle */}
        {subtitle && (
          <div tw="flex text-2xl text-gray-600 mt-6" style={font("Geist Mono")}>
            {subtitle}
          </div>
        )}
      </div>

      {/* route watermark bottom left */}
      <div
        tw="flex absolute bottom-12 left-16 text-xl text-gray-600"
        style={font("Geist Mono")}
      >
        {route ?? "/"}
      </div>
    </div>
  );
}
