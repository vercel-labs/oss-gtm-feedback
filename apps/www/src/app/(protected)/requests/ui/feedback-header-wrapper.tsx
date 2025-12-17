import { Suspense } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getAllAreas } from "@/lib/queries/areas";

import FeedbackHeader from "./feedback-header";

const Skeleton = () => {
  return (
    <div className="flex items-center justify-between gap-4">
      <Button
        variant="outline"
        className="cursor-pointer rounded-xl text-muted-foreground shadow-sm"
      >
        Filters
      </Button>
      <div className="relative max-w-md">
        <Input
          id="search"
          type="text"
          placeholder="Search requests..."
          className="min-w-[150px] rounded-xl bg-card pr-10 text-card-foreground shadow-sm"
        />
      </div>
    </div>
  );
};

const FeedbackHeaderWrapperUI = async () => {
  const productAreas = await getAllAreas();
  return <FeedbackHeader productAreas={productAreas} />;
};

export default function FeedbackHeaderWrapper() {
  return (
    <Suspense fallback={<Skeleton />}>
      <FeedbackHeaderWrapperUI />
    </Suspense>
  );
}
