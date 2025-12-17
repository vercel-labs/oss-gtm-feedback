import { getAllAreas } from "@/lib/queries/areas";

import { AreasForm } from "./ui/areas-form";
import { AreasTable } from "./ui/areas-table";

export default async function ManageAreasPage() {
  const areas = await getAllAreas();

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      <div className="flex flex-col gap-6 p-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-semibold text-2xl tracking-tight dark:text-neutral-50">
              Areas Management
            </h1>
            <p className="text-muted-foreground dark:text-neutral-400 text-sm">
              Create and manage product areas for feedback categorization
            </p>
          </div>
        </div>
        <AreasForm />
        <AreasTable areas={areas} />
      </div>
    </div>
  );
}
