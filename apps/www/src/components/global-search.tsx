"use client";

import {
  Building2,
  Component,
  GalleryVerticalEnd,
  MessageSquareIcon,
  UserIcon,
} from "lucide-react";
import type { Route } from "next";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandShortcut,
} from "@/components/ui/command";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useSearch } from "@/hooks/use-search";

const SEARCH_ICONS = {
  account: Building2,
  opportunity: Building2,
  request: GalleryVerticalEnd,
  feedback: MessageSquareIcon,
  user: UserIcon,
  area: Component,
} as const;

function SearchResultSkeleton() {
  return (
    <div className="px-2 py-1.5">
      <div className="flex items-center gap-2">
        <Skeleton className="size-4 rounded-sm" />
        <div className="flex-1">
          <Skeleton className="mb-1 h-4 w-3/4" />
          <Skeleton className="h-3 w-1/2" />
        </div>
      </div>
    </div>
  );
}

function SearchResults({
  query,
  onSelect,
}: {
  query: string;
  onSelect: (url: Route) => void;
}) {
  const { data, isLoading, error } = useSearch(query, 30);

  if (isLoading) {
    return (
      <CommandList className="max-h-80">
        <div className="p-2">
          {Array.from({ length: 2 }, (_, i) => (
            <SearchResultSkeleton key={`search-skeleton-${i.toString()}`} />
          ))}
        </div>
      </CommandList>
    );
  }

  if (error) {
    return (
      <CommandList className="max-h-80">
        <CommandEmpty>
          <div className="py-4 text-center">
            <p className="text-muted-foreground text-sm">
              Error searching: {error}
            </p>
          </div>
        </CommandEmpty>
      </CommandList>
    );
  }

  const hasResults =
    (data?.accounts?.data?.length ?? 0) > 0 ||
    (data?.opportunities?.data?.length ?? 0) > 0 ||
    (data?.requests?.data?.length ?? 0) > 0 ||
    (data?.users?.data?.length ?? 0) > 0 ||
    (data?.areas?.data?.length ?? 0) > 0;

  if (data == null || !hasResults) {
    return (
      <CommandList className="max-h-80">
        <div className="p-4">
          <div className="text-center">
            <p className="text-muted-foreground text-sm">
              No results found for "{query}"
            </p>
            <p className="mt-1 text-muted-foreground text-xs">
              Try searching for accounts, feedback, entries, users, or areas
            </p>
          </div>
        </div>
      </CommandList>
    );
  }

  return (
    <CommandList className="max-h-80">
      {data?.accounts.data?.length > 0 && (
        <CommandGroup heading="Accounts">
          {data.accounts.data.map((account) => {
            return (
              <CommandItem
                key={`account-${account.id}`}
                value={`${account.name} Account • ARR: $${(account.arr ?? 0).toLocaleString()}`}
                onSelect={() => onSelect(`/accounts/${account.id}` as Route)}
                className="flex items-center gap-2"
              >
                <Avatar className="size-6">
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
                  <div className="truncate font-medium">{account.name}</div>
                  <div className="truncate text-muted-foreground text-xs">
                    Account • ARR: ${(account.arr ?? 0).toLocaleString()}
                  </div>
                </div>
              </CommandItem>
            );
          })}
        </CommandGroup>
      )}

      {data?.requests?.data?.length > 0 && (
        <CommandGroup heading="Feature Requests">
          {data?.requests?.data?.map((request) => {
            const Icon = SEARCH_ICONS.request;
            return (
              <CommandItem
                key={`request-${request.id}`}
                value={`${request.title} ${request.description || ""} request ${request.status}`}
                onSelect={() => onSelect(`/requests/${request.slug}` as Route)}
                className="flex items-center gap-2"
              >
                <Icon className="size-4 text-muted-foreground" />
                <div className="min-w-0 flex-1">
                  <div className="truncate font-medium">{request.title}</div>
                  <div className="truncate text-muted-foreground text-xs">
                    Request • {request.status}
                  </div>
                </div>
              </CommandItem>
            );
          })}
        </CommandGroup>
      )}

      {data.areas.data?.length > 0 && (
        <CommandGroup heading="Product Areas">
          {data.areas.data?.map((area) => {
            const Icon = SEARCH_ICONS.area;
            return (
              <CommandItem
                key={`area-${area.id}`}
                value={`${area.name} Product Area • ${area.description || area.slug}`}
                onSelect={() => onSelect(`/areas/${area.slug}` as Route)}
                className="flex items-center gap-2"
              >
                <Icon className="size-4 text-muted-foreground" />
                <div className="min-w-0 flex-1">
                  <div className="truncate font-medium">{area.name}</div>
                  <div className="truncate text-muted-foreground text-xs">
                    Product Area • {area.description || area.slug}
                  </div>
                </div>
              </CommandItem>
            );
          })}
        </CommandGroup>
      )}

      {data.users.data?.length > 0 && (
        <CommandGroup heading="Users">
          {data.users.data?.map((user) => {
            const Icon = SEARCH_ICONS.user;
            return (
              <CommandItem
                key={`user-${user.id}`}
                value={`${user.name} User • ${user.email}`}
                onSelect={() => onSelect(`/user/${user.id}` as Route)}
                className="flex items-center gap-2"
              >
                <Icon className="size-4 text-muted-foreground" />
                <div className="min-w-0 flex-1">
                  <div className="truncate font-medium">{user.name}</div>
                  <div className="truncate text-muted-foreground text-xs">
                    User • {user.email}
                  </div>
                </div>
              </CommandItem>
            );
          })}
        </CommandGroup>
      )}
    </CommandList>
  );
}

export function GlobalSearch() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const router = useRouter();

  const handleSelect = useCallback(
    (url: Route) => {
      setOpen(false);
      setQuery("");

      router.push(url);
    },
    [router],
  );

  // CMD/Ctrl+K shortcut
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setOpen(!open);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open]);

  return (
    <>
      <div className="relative mr-4">
        <Input
          placeholder="Search..."
          className="h-8 cursor-pointer rounded-full bg-background shadow-none"
          onClick={() => setOpen(true)}
          readOnly
        />
        <div className="-translate-y-1/2 absolute top-1/2 right-3">
          <CommandShortcut>⌘K</CommandShortcut>
        </div>
      </div>

      <CommandDialog
        open={open}
        onOpenChange={setOpen}
        title="Global Search"
        description="Search across accounts, feature requests, feedback, users, and areas"
      >
        <CommandInput
          placeholder="Search accounts, feature requests, users, areas..."
          value={query}
          onValueChange={setQuery}
        />

        {query.length === 0 ? (
          <CommandList className="max-h-80">
            <CommandEmpty>
              <div className="py-2 text-center"></div>
            </CommandEmpty>
          </CommandList>
        ) : (
          <SearchResults query={query} onSelect={handleSelect} />
        )}
      </CommandDialog>
    </>
  );
}
