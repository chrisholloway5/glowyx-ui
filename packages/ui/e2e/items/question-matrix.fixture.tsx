import { Button, Fieldset, FieldsetLegend, Form, QuestionMatrix } from "glowyx-ui";
import { createRoot } from "react-dom/client";

const rows = Array.from({ length: 20 }, (_, i) => ({
  value: `row-${i + 1}`,
  label: `Statement ${i + 1}`,
}));
const columns = ["Strongly disagree", "Disagree", "Neither", "Agree", "Strongly agree"].map(
  (label, i) => ({ value: `${i + 1}`, label }),
);

function App() {
  return (
    <Form style={{ padding: 16 }} onSubmit={(event) => event.preventDefault()}>
      <Fieldset>
        <FieldsetLegend>Work</FieldsetLegend>
        <QuestionMatrix rows={rows} columns={columns} required stickyHeader />
      </Fieldset>
      <Button type="submit">Send</Button>
      <QuestionMatrix
        aria-label="Several"
        type="checkbox"
        name="several"
        rows={rows.slice(0, 3)}
        columns={columns}
        required
      />
    </Form>
  );
}

// biome-ignore lint/style/noNonNullAssertion: the test puts it in the page.
createRoot(document.getElementById("root")!).render(<App />);
