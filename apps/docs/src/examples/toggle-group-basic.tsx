import { Toggle, ToggleGroup } from "glowyx-ui";

export default function ToggleGroupBasic() {
  return (
    <ToggleGroup aria-label="Range" defaultValue={["week"]}>
      <Toggle value="day">Day</Toggle>
      <Toggle value="week">Week</Toggle>
      <Toggle value="month">Month</Toggle>
    </ToggleGroup>
  );
}
