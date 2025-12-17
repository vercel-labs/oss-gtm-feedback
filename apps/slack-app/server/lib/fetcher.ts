export async function slackAppFetch(
  url: string,
  options?: Omit<RequestInit, "headers"> & {
    headers?: HeadersInit;
  },
): Promise<Response> {
  const verificationToken = process.env.SLACK_APP_VERIFICATION;

  if (!verificationToken) {
    throw new Error("SLACK_APP_VERIFICATION environment variable is not set");
  }

  const headers = new Headers(options?.headers);
  headers.set("x-slack-app-verification", verificationToken);

  return fetch(url, {
    ...options,
    headers,
  });
}
