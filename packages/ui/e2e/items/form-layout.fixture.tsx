// A grid in a box that form-layout.spec.ts makes wide and narrow, and a long form whose buttons stick.
import {
  Button,
  Checkbox,
  Field,
  FieldDescription,
  FieldError,
  FieldItem,
  FieldLabel,
  Fieldset,
  FieldsetLegend,
  Form,
  FormActions,
  FormGrid,
  FormGridItem,
  FormSection,
  FormSectionContent,
  FormSectionHeader,
  FormSectionTitle,
  Input,
  RadioGroup,
  RadioGroupItem,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Textarea,
} from "glowyx-ui";
import { createRoot } from "react-dom/client";

function App() {
  return (
    <main>
      <div id="box">
        <FormGrid>
          <Field>
            <FieldLabel>Town</FieldLabel>
            <Input />
          </Field>
          <Field>
            <FieldLabel>Where to leave the parcel if nobody opens the door</FieldLabel>
            <FieldDescription>With a neighbour, for example.</FieldDescription>
            <Input />
          </Field>
        </FormGrid>
        <FormGrid columns={6} minField="6rem">
          <FormGridItem span={2}>
            <Field>
              <FieldLabel>Postcode</FieldLabel>
              <Input />
            </Field>
          </FormGridItem>
          <FormGridItem span={4}>
            <Field>
              <FieldLabel>City</FieldLabel>
              <Input />
            </Field>
          </FormGridItem>
        </FormGrid>
        <FormGrid minField="6rem">
          <Field>
            <FieldLabel>Notes</FieldLabel>
            <Textarea style={{ height: 160 }} />
          </Field>
          <Field invalid>
            <FieldLabel>Phone</FieldLabel>
            <Input />
            <FieldError>Enter a phone number.</FieldError>
          </Field>
          <Field>
            <Fieldset render={<RadioGroup />}>
              <FieldsetLegend>Plan</FieldsetLegend>
              {["Starter", "Team"].map((plan) => (
                <FieldItem key={plan}>
                  <FieldLabel>
                    <RadioGroupItem value={plan} /> {plan}
                  </FieldLabel>
                </FieldItem>
              ))}
            </Fieldset>
          </Field>
          <Field>
            <FieldLabel>Seats for the people of your team who begin next month</FieldLabel>
            <Input />
          </Field>
          <FormGridItem>
            <Button>Find</Button>
          </FormGridItem>
          <Field>
            <FieldLabel>
              <Checkbox /> Remember
            </FieldLabel>
          </Field>
        </FormGrid>
      </div>
      <div style={{ display: "flex", justifyContent: "center" }}>
        <div id="shrinks">
          <FormGrid>
            <Field>
              <FieldLabel>Shrinks</FieldLabel>
              <Input />
            </Field>
          </FormGrid>
        </div>
      </div>
      <Form>
        <FormSection>
          <FormSectionHeader>
            <FormSectionTitle>A long form</FormSectionTitle>
          </FormSectionHeader>
          <FormSectionContent>
            {Array.from({ length: 24 }, (_, i) => `Question ${i + 1}`).map((label) => (
              <Field key={label}>
                <FieldLabel>{label}</FieldLabel>
                <Input />
              </Field>
            ))}
            <Field name="country">
              <FieldLabel>Country</FieldLabel>
              <Select required>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pt">Portugal</SelectItem>
                </SelectContent>
              </Select>
            </Field>
            <div style={{ height: 600 }} />
          </FormSectionContent>
        </FormSection>
        <FormActions sticky>
          <Button type="submit">Save</Button>
        </FormActions>
      </Form>
    </main>
  );
}

createRoot(document.getElementById("root") as HTMLElement).render(<App />);
