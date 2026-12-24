import {
  Field,
  FieldLabel,
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupTextarea,
} from "glowyx-ui";
import { ImagePlus, Paperclip } from "lucide-react";

export default function InputGroupWithTextarea() {
  return (
    <Field name="message" className="w-full max-w-md">
      <FieldLabel>Message to the kitchen</FieldLabel>
      <InputGroup>
        <InputGroupTextarea autoGrow placeholder="No nuts for table four, please." />
        <InputGroupAddon align="bottom">
          <InputGroupButton iconOnly aria-label="Attach a file">
            <Paperclip aria-hidden="true" />
          </InputGroupButton>
          <InputGroupButton iconOnly aria-label="Add a picture">
            <ImagePlus aria-hidden="true" />
          </InputGroupButton>
          <InputGroupButton variant="default" className="ms-auto">
            Send
          </InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
    </Field>
  );
}
