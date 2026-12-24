import { MultiSelect, MultiSelectContent, MultiSelectField } from "glowyx-ui";

const statuses = ["Draft", "In review", "Approved", "Published", "Archived"];
const teams = ["Design", "Editorial", "Finance", "Legal", "Marketing", "Sales", "Support"];

export default function MultiSelectOneRow() {
  return (
    <div className="flex w-full flex-wrap gap-2">
      <div className="min-w-0 flex-[1_1_16rem]">
        <MultiSelect items={teams} defaultValue={["Design", "Editorial", "Marketing", "Support"]}>
          <MultiSelectField size="sm" maxChips="auto" placeholder="All teams" aria-label="Teams" />
          <MultiSelectContent />
        </MultiSelect>
      </div>
      <div className="min-w-0 flex-[1_1_10rem]">
        <MultiSelect items={statuses} defaultValue={["Draft", "In review"]}>
          <MultiSelectField
            size="sm"
            display="count"
            placeholder="Any status"
            aria-label="Status"
          />
          <MultiSelectContent />
        </MultiSelect>
      </div>
    </div>
  );
}
