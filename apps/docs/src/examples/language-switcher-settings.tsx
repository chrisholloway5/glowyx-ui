import { Button, Field, FieldDescription, FieldLabel, LanguageSwitcher } from "glowyx-ui";

export default function LanguageSwitcherSettings() {
  return (
    <form className="grid w-full max-w-sm gap-4">
      <Field>
        <FieldLabel>Language of your letters</FieldLabel>
        <LanguageSwitcher
          variant="select"
          name="language"
          languages={["en", "es-419", "fr", "pl", "uk", "vi"]}
          defaultValue="en"
        />
        <FieldDescription>Bills and reminders come in this language.</FieldDescription>
      </Field>
      <Button type="reset" variant="outline" className="justify-self-start">
        Undo
      </Button>
    </form>
  );
}
