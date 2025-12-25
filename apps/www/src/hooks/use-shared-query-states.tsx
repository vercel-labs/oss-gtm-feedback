import { useSearchParams } from "next/navigation";
import {
  parseAsString,
  parseAsStringEnum,
  parseAsStringLiteral,
  useQueryStates,
} from "nuqs";
import { useMemo } from "react";

const formStates = [
  "request",
  "feedback",
  "edit-feedback",
  "edit-request",
] as const;
export type FormState = (typeof formStates)[number];

const modalQueryParams = {
  modalState: parseAsStringEnum(["open", "closed"])
    .withDefault("closed")
    .withOptions({ clearOnDefault: true }),
  formState: parseAsStringLiteral(formStates)
    .withDefault(formStates[0])
    .withOptions({ clearOnDefault: true }),
  requestId: parseAsString
    .withDefault("")
    .withOptions({ clearOnDefault: true }),
  feedbackId: parseAsString
    .withDefault("")
    .withOptions({ clearOnDefault: true }),
  followRequest: parseAsString
    .withDefault("false")
    .withOptions({ clearOnDefault: true }),
  accountId: parseAsString
    .withDefault("")
    .withOptions({ clearOnDefault: true }),
  opportunityId: parseAsString
    .withDefault("")
    .withOptions({ clearOnDefault: true }),
};

const urlKeys = {
  modalState: "fbm",
  formState: "state",
  requestId: "rid",
  feedbackId: "fid",
  followRequest: "fr",
  accountId: "aid",
  opportunityId: "oid",
} as const;

export default function useSharedQueryStates() {
  const [states, setStates] = useQueryStates(modalQueryParams, { urlKeys });

  const searchParams = useSearchParams();

  const currentParams = useMemo(() => {
    const params = new URLSearchParams();
    searchParams.forEach((value, key) => {
      if (value) params.set(key, value);
    });
    return params.toString() ? `?${params.toString()}` : "";
  }, [searchParams]);

  const clearAllStates = () => setStates(null);

  return {
    ...states,
    currentParams,
    setStates,
    clearAllStates,
    // Individual setters for components that need them
    setModalState: (value: "open" | "closed" | null) =>
      setStates({ modalState: value }),
    setFormState: (value: FormState | null) => setStates({ formState: value }),
    setAccountId: (value: string | null) => setStates({ accountId: value }),
    setRequestId: (value: string | null) => setStates({ requestId: value }),
    setFeedbackId: (value: string | null) => setStates({ feedbackId: value }),
    setFollowRequest: (value: string | null) =>
      setStates({ followRequest: value }),
    setOpportunityId: (value: string | null) =>
      setStates({ opportunityId: value }),
  };
}
