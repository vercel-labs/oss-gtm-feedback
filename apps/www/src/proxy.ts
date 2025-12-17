export { auth as proxy } from "@/lib/auth";

export const config = {
  matcher: [
    "/((?!og|.well-known/workflow|api/auth|api/workflow-hook/resume|api/cron|api/test|api/ext|api/slack|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
