import { ImageResponse } from "@vercel/og";
import type { NextRequest } from "next/server";

import { font, IMAGE_OPTIONS } from "@/components/og-card";
import { appUrl } from "@feedback/config/url";

export function generateStaticParams() {
  return [
    { slug: [] },
    { slug: ["login"] },
    { slug: ["manage"] },
    { slug: ["manage", "areas"] },
  ];
}

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ slug?: string[] }> },
) {
  const { slug } = await params;
  const path = slug ? `/${slug.join("/")}` : "/";

  return new ImageResponse(
    <div tw="flex flex-col justify-center items-start w-full h-full bg-black text-white relative px-16">
      {/* vercel logo */}
      <div tw="flex items-center mb-6">
        <svg
          width="40"
          height="40"
          viewBox="0 0 76 65"
          fill="none"
          role="graphics-symbol"
        >
          <path d="m37.5274 0 36.1561 61.5H1.3713z" fill="#fff" />
        </svg>
      </div>

      {/* main title */}
      <div tw="text-6xl font-bold leading-tight" style={font("Geist Black")}>
        gtm feedback
      </div>

      {/* url watermark at bottom */}
      <div tw="flex text-2xl text-gray-600 mt-6" style={font("Geist Mono")}>
        {appUrl}
      </div>

      {/* route watermark */}
      <div
        tw="flex absolute bottom-12 left-16 text-xl text-gray-600"
        style={font("Geist Mono")}
      >
        {path}
      </div>
    </div>,
    IMAGE_OPTIONS,
  );
}
