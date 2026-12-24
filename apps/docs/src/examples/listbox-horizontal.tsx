import { Listbox, ListboxItem } from "glowyx-ui";

export default function ListboxHorizontal() {
  return (
    <Listbox
      aria-label="Period"
      orientation="horizontal"
      mark="fill"
      defaultValue="month"
      className="w-auto max-w-full"
    >
      <ListboxItem value="day">Day</ListboxItem>
      <ListboxItem value="week">Week</ListboxItem>
      <ListboxItem value="month">Month</ListboxItem>
      <ListboxItem value="quarter">Quarter</ListboxItem>
      <ListboxItem value="year">Year</ListboxItem>
    </Listbox>
  );
}
