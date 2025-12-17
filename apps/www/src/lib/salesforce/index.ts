"use server";

import { SignJWT, importPKCS8 } from "jose";

/**
 * Builds a short-lived JWT assertion and exchanges it for an access token
 */
export async function getSalesforceAccessToken(): Promise<{
  accessToken: string;
  instanceUrl: string;
}> {
  const clientId = process.env.SF_CLIENT_ID!;
  const username = process.env.SF_USERNAME!;
  const loginUrl = process.env.SF_LOGIN_URL!;
  const pkcs8 = process.env.SF_PRIVATE_KEY_PEM!;

  if (!clientId || !username || !loginUrl || !pkcs8) {
    throw new Error("Missing Salesforce env vars");
  }

  const privateKey = await importPKCS8(pkcs8, "RS256");

  const assertion = await new SignJWT({})
    .setProtectedHeader({ alg: "RS256" })
    .setIssuer(clientId)
    .setSubject(username)
    .setAudience(loginUrl)
    .setExpirationTime("3m")
    .sign(privateKey);

  const tokenRes = await fetch(`${loginUrl}/services/oauth2/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }),
    cache: "no-store",
  });

  if (!tokenRes.ok) {
    const errText = await tokenRes.text();
    throw new Error(`Token error: ${tokenRes.status} ${errText}`);
  }

  const { access_token, instance_url } = await tokenRes.json();
  return {
    accessToken: access_token as string,
    instanceUrl: instance_url as string,
  };
}

export const fetchSalesforceObject = async ({
  objectType,
  objectId,
  instanceUrl,
  accessToken,
}: {
  objectType: string;
  objectId: string;
  instanceUrl: string;
  accessToken: string;
}) => {
  const response = await fetch(
    `${instanceUrl}/services/data/v61.0/sobjects/${objectType}/${objectId}`,
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      cache: "no-store",
    },
  );

  if (!response.ok) {
    throw new Error(
      `Failed to fetch Salesforce object: ${response.status} ${response.statusText}`,
    );
  }

  return response.json();
};

export const querySalesforce = async ({
  query,
  instanceUrl,
  accessToken,
}: {
  query: string;
  instanceUrl: string;
  accessToken: string;
}) => {
  const response = await fetch(
    `${instanceUrl}/services/data/v61.0/query?q=${encodeURIComponent(query)}`,
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      cache: "no-store",
    },
  );

  if (!response.ok) {
    throw new Error(
      `Failed to query Salesforce: ${response.status} ${response.statusText}`,
    );
  }

  return response.json();
};
