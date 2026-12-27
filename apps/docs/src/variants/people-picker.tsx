import { PeoplePicker } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type entry from "../content/items/people-picker.ts";

const person = { id: "ana", name: "Ana Silva", role: "Designer" };
const load = async () => ({ items: [person] });

export default function PeoplePickerVariant({ size, choice }: CombinationOf<typeof entry>) {
  const shared = { size, load, knownPeople: [person], "aria-label": "Assignee" };
  return choice === "multiple" ? (
    <PeoplePicker<true> {...shared} multiple defaultValue={["ana"]} />
  ) : (
    <PeoplePicker {...shared} defaultValue="ana" />
  );
}
