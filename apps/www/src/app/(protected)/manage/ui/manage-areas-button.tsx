import { Button } from "@/components/ui/button";

export function ManageAreasButton() {
  return (
    <Button variant="outline" size="sm" asChild>
      <a href="/manage/areas">Manage Areas</a>
    </Button>
  );
}
