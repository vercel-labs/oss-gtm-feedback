import { ImageResponse } from "@vercel/og";

import { IMAGE_OPTIONS, OgCard } from "@/components/og-card";
import { db } from "@feedback/db";

export async function GET() {
  const accounts = await db.query.accounts.findMany();
  const accountCount = accounts.length;

  return new ImageResponse(
    <OgCard
      title="accounts"
      subtitle={`${accountCount} total accounts`}
      route="/accounts"
    />,
    IMAGE_OPTIONS,
  );
}
