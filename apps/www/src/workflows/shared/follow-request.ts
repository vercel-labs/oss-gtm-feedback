import { followRequest } from "@/lib/followers";

export async function followRequestStep(
  requestId: string,
  userId: string,
): Promise<void> {
  "use step";

  await followRequest(requestId, userId);
}
