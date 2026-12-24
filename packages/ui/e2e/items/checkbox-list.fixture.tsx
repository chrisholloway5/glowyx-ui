import { CheckboxList, CheckboxListNone, CheckboxListOther } from "glowyx-ui";
import { createRoot } from "react-dom/client";

const options = Array.from({ length: 9 }, (_, index) => ({
  value: `${index + 1}`,
  label: `Option ${index + 1}`,
}));

createRoot(document.getElementById("root") as HTMLElement).render(
  <main style={{ width: 600, maxWidth: "100%" }}>
    <CheckboxList aria-label="Columns" columns={3} all="All" options={options}>
      <CheckboxListOther />
      <CheckboxListNone />
    </CheckboxList>
    <CheckboxList aria-label="Some" limit={4} columns={2} options={options} />
    <form>
      <CheckboxList aria-label="Plain form" name="plain" min={2} search options={options} />
      <button type="submit">Send</button>
    </form>
  </main>,
);
