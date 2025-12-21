import { Suspense } from "react";

import { getTopSubmitters } from "@/lib/queries/requests";

import { TopSubmittersAvatars } from "./top-submitters-avatars";
import { Skeleton as SkeletonUI } from "./ui/skeleton";

interface Props {
  requestId?: string;
  prefixDivider?: boolean;
}

const Skeleton = () => {
  return (
    <div className="-space-x-1.5 flex items-center">
      {new Array(3).fill(0).map((_, index) => (
        <SkeletonUI
          key={index.toString()}
          className="size-6 rounded-full bg-neutral-300"
        />
      ))}
    </div>
  );
};

const TopSubmittersUI = async ({ requestId, prefixDivider }: Props) => {
  const topSubmitters = await getTopSubmitters({ requestId });

  return (
    <TopSubmittersAvatars
      topSubmitters={topSubmitters}
      prefixDivider={prefixDivider}
    />
  );
};

export default function TopSubmitters(props: Props) {
  return (
    <Suspense fallback={<Skeleton />}>
      <TopSubmittersUI {...props} />
    </Suspense>
  );
}
