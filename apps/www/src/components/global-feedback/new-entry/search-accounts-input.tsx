"use client";

import { CheckIcon, ChevronDownIcon, Snowflake } from "lucide-react";
import { useEffect, useId, useMemo, useState } from "react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import TextShimmer from "@/components/ui/text-shimmer";
import { useAccount } from "@/hooks/use-account";
import { useAccountSearch } from "@/hooks/use-account-search";
import useSharedQueryStates from "@/hooks/use-shared-query-states";
import { cn } from "@/lib/utils";

interface AccountValue {
  id: string;
  name: string;
  logo?: string | null;
}

interface SearchAccountsInputProps {
  disabled?: boolean;
  error?: string;
  defaultValue?: AccountValue;
  onChange?: (accountId: string) => void;
}

export default function SearchAccountsInput({
  error,
  disabled = false,
  defaultValue,
  onChange,
}: SearchAccountsInputProps = {}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const { accountId, setAccountId } = useSharedQueryStates();
  const [value, setValue] = useState(defaultValue?.id || accountId);

  const {
    accounts,
    loading,
    error: loadingError,
  } = useAccountSearch(searchTerm);

  // fetch the specific account data when accountId is present (but prefer defaultValue)
  const { account: selectedAccount } = useAccount(
    defaultValue?.id || accountId,
  );

  useEffect(() => {
    if (!open) {
      setSearchTerm("");
    }
  }, [open]);

  useEffect(() => {
    if (!accountId) {
      setValue("");
      return;
    }

    const match = accounts.find((account) => account.id === accountId);

    if (!match) {
      return;
    }

    setValue(accountId);
  }, [accountId, accounts]);

  const selectedLabel = useMemo(() => {
    // first try to get the name from the selected account (for prefilling)
    if (selectedAccount && value === accountId) {
      return selectedAccount.name;
    }

    // then try to find it in the search results
    const selected = accounts.find((account) => account.id === value);
    return selected?.name ?? "";
  }, [accounts, value, selectedAccount, accountId]);

  return (
    <>
      <input type="hidden" name="accountId" value={value} />
      <Popover modal={true} open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          {/** biome-ignore lint/a11y/useSemanticElements: shadcn/ui recommended */}
          <Button
            id={id}
            disabled={disabled}
            variant="outline"
            role="combobox"
            aria-expanded={open}
            className={cn(
              "w-full justify-between border-input bg-background px-3 font-normal outline-none outline-offset-0 hover:bg-background focus-visible:outline-[3px]",
              error && !value && "border-destructive",
            )}
          >
            <div className="flex min-w-0 items-center gap-2">
              {value != null && selectedAccount && (
                <Avatar className="size-4 shrink-0">
                  {selectedAccount?.logo && (
                    <AvatarImage
                      src={selectedAccount?.logo}
                      alt={`${selectedLabel} logo`}
                      className="object-contain"
                    />
                  )}
                  <AvatarFallback className="font-medium text-xs">
                    {selectedLabel?.charAt(0).toUpperCase() ?? "?"}
                  </AvatarFallback>
                </Avatar>
              )}
              <span
                className={cn(
                  "truncate text-left",
                  !value && "text-muted-foreground",
                )}
              >
                {selectedLabel || "Search accounts"}
              </span>
            </div>
            <ChevronDownIcon
              size={16}
              className="ml-2 shrink-0 text-muted-foreground/80"
              aria-hidden="true"
            />
          </Button>
        </PopoverTrigger>
        <PopoverContent
          className="w-full min-w-[var(--radix-popper-anchor-width)] max-w-sm border-input p-0"
          align="start"
        >
          <Command>
            <CommandInput
              autoFocus
              value={searchTerm}
              onValueChange={setSearchTerm}
              placeholder="Search for an account"
            />

            <CommandList>
              {loading && (
                <CommandEmpty>
                  <div className="flex items-center justify-start gap-2 text-muted-foreground text-sm md:justify-center">
                    <Snowflake className="size-4 text-[#00A1D9]" />
                    <TextShimmer
                      className="text-sm"
                      duration={1.5}
                      repeatDelay={0.5}
                    >
                      Querying Snowflake...
                    </TextShimmer>
                  </div>
                </CommandEmpty>
              )}

              {!loading && !accounts.length && (
                <CommandEmpty>
                  {loadingError
                    ? "Failed to load accounts."
                    : "No accounts found."}
                </CommandEmpty>
              )}

              <CommandGroup>
                {accounts.map((account) => (
                  <CommandItem
                    key={account.id}
                    value={account.id}
                    keywords={account.name.split(/\s+/).filter(Boolean)}
                    onSelect={() => {
                      const newValue = value === account.id ? "" : account.id;
                      setValue(newValue);
                      void setAccountId((prevAccountId) =>
                        prevAccountId === account.id ? null : account.id,
                      );
                      onChange?.(newValue);
                      setOpen(false);
                    }}
                    className="relative flex items-center gap-2 pr-2"
                  >
                    <Avatar className="size-5 shrink-0">
                      {account.logo && (
                        <AvatarImage
                          src={account.logo}
                          alt={`${account.name} logo`}
                          className="object-contain"
                        />
                      )}
                      <AvatarFallback className="font-medium text-xs">
                        {account.name?.charAt(0).toUpperCase() ?? "?"}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm">{account.name}</div>
                    </div>
                    {value === account.id && (
                      <CheckIcon size={16} className="ml-2 shrink-0" />
                    )}
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    </>
  );
}
