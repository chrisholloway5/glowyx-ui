// Input Groups in a box whose width input-group.spec.ts changes.
import {
  Input,
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  InputGroupText,
  InputGroupTextarea,
  NativeSelect,
  NativeSelectOption,
} from "glowyx-ui";
import { createRoot } from "react-dom/client";

function App() {
  return (
    <div data-testid="box" style={{ display: "grid", gap: 24, width: 400 }}>
      {(["sm", "md", "lg"] as const).map((size) => (
        <div key={size}>
          <Input size={size} aria-label={`Plain ${size}`} />
          <InputGroup size={size} data-testid={`group ${size}`}>
            <InputGroupInput aria-label={`Group ${size}`} />
            <InputGroupAddon align="end">
              <NativeSelect aria-label={`Unit ${size}`}>
                <NativeSelectOption>kg</NativeSelectOption>
              </NativeSelect>
              <InputGroupButton>Weigh</InputGroupButton>
            </InputGroupAddon>
          </InputGroup>
        </div>
      ))}
      <InputGroup data-testid="long">
        <InputGroupAddon>
          <InputGroupText>https://a-very-long-name.example/</InputGroupText>
        </InputGroupAddon>
        <InputGroupInput aria-label="Long" defaultValue="tart" />
      </InputGroup>
      <InputGroup data-testid="message">
        <InputGroupAddon align="bottom">
          <InputGroupText>Markdown</InputGroupText>
          <InputGroupButton style={{ marginInlineStart: "auto" }}>Send</InputGroupButton>
        </InputGroupAddon>
        <InputGroupTextarea aria-label="Message" />
      </InputGroup>
    </div>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
