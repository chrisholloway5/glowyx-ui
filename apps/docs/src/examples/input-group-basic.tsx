import { Field, FieldLabel, InputGroup, InputGroupAddon, InputGroupInput, Kbd } from "glowyx-ui";
import { Search } from "lucide-react";

export default function InputGroupBasic() {
  return (
    <Field className="w-full max-w-sm">
      <FieldLabel>Search the recipes</FieldLabel>
      <InputGroup>
        <InputGroupAddon>
          <Search aria-hidden="true" />
        </InputGroupAddon>
        <InputGroupInput type="search" placeholder="Lemon tart" />
        <InputGroupAddon align="end">
          <Kbd>/</Kbd>
        </InputGroupAddon>
      </InputGroup>
    </Field>
  );
}
