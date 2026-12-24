import { DirectionProvider, Field, FieldError, FieldLabel, Form, SplitInput } from "glowyx-ui";
import { createRoot } from "react-dom/client";

const items = [
  { value: "design", label: "Design" },
  { value: "build", label: "Build" },
  { value: "test", label: "Test and everything that has to be written down after it" },
];

createRoot(document.getElementById("root") as HTMLElement).render(
  <DirectionProvider direction={document.dir === "rtl" ? "rtl" : "ltr"}>
    <main style={{ padding: 20, display: "grid", gap: 40 }}>
      <SplitInput
        aria-label="Mix"
        mode="linked"
        locale="en-US"
        items={items}
        defaultValue={{ design: 20, build: 60, test: 20 }}
      />
      <Form>
        <Field name="hours">
          <FieldLabel>Hours</FieldLabel>
          <SplitInput
            name="hours"
            locale="en-US"
            control="slider"
            items={items}
            defaultValue={{ design: 20 }}
          />
          <FieldError />
        </Field>
        <button type="submit">Send</button>
      </Form>
    </main>
  </DirectionProvider>,
);
