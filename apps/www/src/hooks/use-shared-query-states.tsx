import { useSearchParams } from "next/navigation";
import { parseAsStringEnum, useQueryState } from "nuqs";
import { useMemo } from "react";

const sharedOptions = { defaultValue: "", clearOnDefault: true };

export default function useSharedQueryStates() {
  const [modalState, setModalState] = useQueryState(
    "fbm",
    parseAsStringEnum(["open", "closed"]).withDefault("closed").withOptions({
      clearOnDefault: true,
    }),
  );

  const [formState, setFormState] = useQueryState(
    "state",
    parseAsStringEnum([
      "none",
      "feedback",
      "entry",
      "edit-entry",
      "edit-feedback",
    ])
      .withDefault("none")
      .withOptions({
        clearOnDefault: true,
      }),
  );

  const [feedbackId, setFeedbackId] = useQueryState("fid", sharedOptions);
  const [entryId, setEntryId] = useQueryState("eid", sharedOptions);
  const [followEntry, setFollowEntry] = useQueryState("fe", {
    defaultValue: "false",
    clearOnDefault: true,
  });

  const [accountId, setAccountId] = useQueryState("aid", {
    defaultValue: "",
    clearOnDefault: true,
  });

  const [opportunityId, setOpportunityId] = useQueryState("oid", {
    defaultValue: "",
    clearOnDefault: true,
  });

  const searchParams = useSearchParams();

  const currentParams = useMemo(() => {
    const params = new URLSearchParams();
    searchParams.forEach((value, key) => {
      if (value) params.set(key, value);
    });
    return params.toString() ? `?${params.toString()}` : "";
  }, [searchParams]);

  return {
    currentParams,
    modalState,
    setModalState,
    formState,
    setFormState,
    accountId,
    setAccountId,
    feedbackId,
    setFeedbackId,
    entryId,
    setEntryId,
    followEntry,
    setFollowEntry,
    opportunityId,
    setOpportunityId,
  };
}
