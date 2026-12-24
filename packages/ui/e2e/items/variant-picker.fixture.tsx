import { Button, Field, FieldError, FieldLabel, Form, VariantPicker } from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

const options = [
  {
    name: "Glaze",
    values: [
      { value: "Sea", color: "#3d7f8c" },
      { value: "Sand", color: "#d9c3a0" },
      { value: "Night over sand", color: ["#23283a", "#d9c3a0"] },
    ],
  },
  { name: "Volume", values: [{ value: "250 ml" }, { value: "400 ml" }, { value: "600 ml" }] },
];

const variants = ["Sea", "Sand", "Night over sand"].flatMap((glaze) =>
  ["250 ml", "400 ml", "600 ml"].map((volume) => ({
    id: `${glaze} ${volume}`,
    options: { Glaze: glaze, Volume: volume },
  })),
);

const word = "Donaudampfschifffahrtsgesellschaftskapitänsmützenabzeichen";

function App() {
  const [sent, setSent] = useState("");
  return (
    <div style={{ width: 340 }}>
      <Form
        onSubmit={(event) => {
          event.preventDefault();
          setSent(String(new FormData(event.currentTarget).get("article")));
        }}
      >
        <Field name="article">
          <FieldLabel>Your mug</FieldLabel>
          <VariantPicker required options={options} variants={variants} />
          <FieldError match="valueMissing">Choose a glaze and a volume.</FieldError>
        </Field>
        <Button type="submit">Send</Button>
        <VariantPicker
          aria-label="Long words"
          options={[{ name: word, values: [{ value: `${word}-1` }, { value: `${word}-2` }] }]}
          variants={[]}
          defaultValue={{ [word]: `${word}-1` }}
        />
        <output>{sent && `Sent: ${sent}`}</output>
      </Form>
    </div>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
