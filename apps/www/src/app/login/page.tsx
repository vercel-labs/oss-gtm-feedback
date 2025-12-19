import { AlertCircle } from "lucide-react";
import { Suspense } from "react";

import { SERVER_ENV } from "@/lib/env.server";

import OktaSignInButton from "@/components/okta-sign-in-button";
import GoogleSignInButton from "@/components/google-sign-in-button";

interface LoginPageProps {
  searchParams: Promise<{ error?: string }>;
}

const ERROR_MESSAGES = {
  Configuration: {
    title: "Authentication Configuration Error",
    description:
      "There's an issue with our authentication setup. Please contact support.",
    userAction: "Contact support if this persists.",
  },
  AccessDenied: {
    title: "Access Denied",
    description: "You don't have permission to access this application.",
    userAction: "Please contact your administrator for access.",
  },
  Verification: {
    title: "Email Verification Required",
    description: "Please verify your email address to continue.",
    userAction: "Check your email and click the verification link.",
  },
  OAuthSignin: {
    title: "OAuth Sign-in Error",
    description:
      "There was a problem signing you in with your identity provider.",
    userAction: "Please try again or contact support.",
  },
  OAuthCallback: {
    title: "OAuth Callback Error",
    description:
      "We couldn't complete the sign-in process. This might be due to network issues or provider configuration.",
    userAction: "Please try signing in again.",
  },
  OAuthCreateAccount: {
    title: "Account Creation Error",
    description:
      "We couldn't create your account. Your email might already be associated with another account.",
    userAction: "Try signing in with a different method or contact support.",
  },
  EmailCreateAccount: {
    title: "Email Account Error",
    description: "There was a problem creating your email account.",
    userAction: "Please try again with a different email address.",
  },
  Callback: {
    title: "Callback Error",
    description: "There was an error in the authentication callback.",
    userAction: "Please try signing in again.",
  },
  OAuthAccountNotLinked: {
    title: "Account Not Linked",
    description:
      "This account is already associated with another sign-in method.",
    userAction: "Try signing in with your original method.",
  },
  SessionRequired: {
    title: "Session Required",
    description: "You need to be signed in to access this page.",
    userAction: "Please sign in to continue.",
  },
  Default: {
    title: "Authentication Error",
    description: "An unexpected error occurred during authentication.",
    userAction: "Please try again or contact support if the problem persists.",
  },
} as const;

async function LoginContent({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const error = params.error as keyof typeof ERROR_MESSAGES;
  const prettyError = ERROR_MESSAGES[error] || ERROR_MESSAGES.Default;

  return (
    <div className="flex min-h-30 w-full flex-col justify-start">
      {error && (
        <div className="w-full rounded-md border border-red-200 bg-red-50 p-4 dark:border-red-900 dark:bg-red-950">
          <div className="flex">
            <AlertCircle className="h-5 w-5 text-red-400 dark:text-red-500" />
            <div className="ml-3">
              <h3 className="font-medium text-red-800 text-sm dark:text-red-200">
                {prettyError.title}
              </h3>
              <p className="mt-1 text-red-700 text-sm dark:text-red-300">
                {prettyError.description}
              </p>
              <p className="mt-2 font-mono text-red-600 text-xs dark:text-red-400">
                Error: {error}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function LoginPage({ searchParams }: LoginPageProps) {
  return (
    <div className="flex min-h-screen flex-col bg-gray-50 dark:bg-[#0a0a0a]">
      <div className="flex flex-1 items-center justify-center">
        <div className="flex w-full max-w-lg flex-col items-center justify-center">
          <div className="mb-8 flex items-center justify-center gap-2">
            <svg
              className="mt-2 size-8"
              viewBox="0 0 76 76"
              fill="currentColor"
              xmlns="http://www.w3.org/2000/svg"
              role="graphics-symbol"
            >
              <path d="M37.5274 0L75.0548 65H0L37.5274 0Z" />
            </svg>
            <h1>gtm/feedback</h1>
          </div>

          <div className="mb-6 grid grid-cols-2 gap-4">
            {SERVER_ENV.AUTH_OKTA_ISSUER && <OktaSignInButton />}
            {SERVER_ENV.AUTH_GOOGLE_CLIENT_ID && <GoogleSignInButton />}
          </div>

          <Suspense
            fallback={
              <div className="flex min-h-30 w-full flex-col justify-start" />
            }
          >
            <LoginContent searchParams={searchParams} />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
