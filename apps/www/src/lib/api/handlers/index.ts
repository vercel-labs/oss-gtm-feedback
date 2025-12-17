import type { NextRequest } from "next/server";

export type Handler = (
  request: Request | NextRequest,
  context?: { params?: Promise<Record<string, string>> },
) => Promise<Response> | Response;

export * from "./slack";
export * from "./external";
