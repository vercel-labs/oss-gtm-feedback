"use client";

import { useEffect, useState } from "react";
import useSWR from "swr";
import { RelatedFeedbackCard } from "./related-feedback-card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const fetcher = async (url: string) => {
  const res = await fetch(url);
  if (!res.ok) {
    const error = await res
      .json()
      .catch(() => ({ message: "Failed to fetch" }));
    throw new Error(error.message || "Failed to fetch related feedback");
  }
  const data = await res.json();
  if (!data.success) {
    throw new Error(data.message || "Failed to load related feedback");
  }
  return data;
};

export function RelatedFeedbackList() {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState<string>("confidence-desc");

  const { data, error, isLoading, mutate } = useSWR(
    "/api/related-feedback/results",
    fetcher,
    {
      refreshInterval: 5000, // Poll every 5 seconds
    },
  );

  useEffect(() => {
    // Refresh when component mounts
    void mutate();
  }, [mutate]);

  if (isLoading) {
    return (
      <div className="text-muted-foreground text-center">
        Loading related feedback matches...
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-destructive text-center space-y-2">
        <div>Error loading related feedback matches</div>
        <div className="text-muted-foreground text-sm">
          {error instanceof Error ? error.message : "Unknown error"}
        </div>
      </div>
    );
  }

  type ResultItem = {
    feedback: {
      id: string;
      title: string;
      description: string;
      slug: string | null;
      areaIds: string[];
      status: string;
    } | null;
    relatedFeedback: {
      id: string;
      title: string;
      description: string;
      slug: string | null;
      areaIds: string[];
      status: string;
    } | null;
    match: {
      relatedFeedbackId: string | null;
      confidence: number;
      reason?: string;
      candidates?: Array<{
        id: string;
        title: string;
        description: string;
        similarityScore: number;
        areaIds: string[];
      }>;
    };
  };

  const results: ResultItem[] = data?.results || [];

  // Filter results
  const filteredResults = results.filter((result) => {
    if (!result.feedback) return false;

    // Search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      const matchesTitle = result.feedback.title.toLowerCase().includes(query);
      const matchesDescription = result.feedback.description
        .toLowerCase()
        .includes(query);
      const matchesRelatedTitle = result.relatedFeedback?.title
        .toLowerCase()
        .includes(query);
      const matchesRelatedDescription = result.relatedFeedback?.description
        .toLowerCase()
        .includes(query);

      if (
        !matchesTitle &&
        !matchesDescription &&
        !matchesRelatedTitle &&
        !matchesRelatedDescription
      ) {
        return false;
      }
    }

    // Status filter
    if (statusFilter !== "all") {
      if (statusFilter === "matched" && !result.match.relatedFeedbackId) {
        return false;
      }
      if (statusFilter === "unmatched" && result.match.relatedFeedbackId) {
        return false;
      }
      // Note: "accepted" filter removed since accepted items are removed from Redis
    }

    return true;
  });

  // Sort results
  const sortedResults = [...filteredResults].sort((a, b) => {
    if (sortBy === "confidence-desc") {
      return b.match.confidence - a.match.confidence;
    }
    if (sortBy === "confidence-asc") {
      return a.match.confidence - b.match.confidence;
    }
    return 0;
  });

  if (!data || results.length === 0) {
    return (
      <div className="text-muted-foreground text-center">
        No related feedback matches found. Click &quot;Find Related
        Feedback&quot; to start the matching process.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex gap-4">
        <Input
          placeholder="Search feedback..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="max-w-sm"
        />
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Filter by status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All</SelectItem>
            <SelectItem value="matched">Matched</SelectItem>
            <SelectItem value="unmatched">Unmatched</SelectItem>
          </SelectContent>
        </Select>
        <Select value={sortBy} onValueChange={setSortBy}>
          <SelectTrigger className="w-[200px]">
            <SelectValue placeholder="Sort by" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="confidence-desc">
              Confidence: High to Low
            </SelectItem>
            <SelectItem value="confidence-asc">
              Confidence: Low to High
            </SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {sortedResults.map((result) => (
          <RelatedFeedbackCard
            key={result.feedback?.id || Math.random()}
            feedback={result.feedback}
            relatedFeedback={result.relatedFeedback}
            match={result.match}
          />
        ))}
      </div>

      {sortedResults.length === 0 && (
        <div className="text-muted-foreground text-center">
          No matches found with the current filters.
        </div>
      )}
    </div>
  );
}
