import { DirectionProvider, Field, FieldError, FieldLabel, Form, SplitInput } from "glowyx-ui";

const items = [
  { value: "design", label: "Design" },
  { value: "build", label: "Build" },
  { value: "test", label: "Test and everything that has to be written down after it" },
];

function App({ direction }: { direction: "ltr" | "rtl" }) {
  return (
    <DirectionProvider direction={direction}>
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
    </DirectionProvider>
  );
}

export const Shares = () => <App direction="ltr" />;
export const SharesRtl = () => <App direction="rtl" />;
