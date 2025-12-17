import { ImageResponse } from "@vercel/og";
import { notFound } from "next/navigation";
import type { NextRequest } from "next/server";

import { IMAGE_OPTIONS, OgCard } from "@/components/og-card";
import { formatARR } from "@/lib/format";
import { getSfdcAccountById } from "@/lib/queries/sfdc";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;

  const dbAccount = await getSfdcAccountById(id);

  if (dbAccount == null) {
    notFound();
  }

  return new ImageResponse(
    <OgCard
      title={dbAccount.name}
      subtitle={`${formatARR(dbAccount?.arr ?? 0)}`}
      label="account"
      route={`/accounts/${id}`}
    />,
    IMAGE_OPTIONS,
  );
}
