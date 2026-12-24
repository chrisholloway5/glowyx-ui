import { Input, useTextFormat } from "glowyx-ui";
import { createRoot } from "react-dom/client";

function Card() {
  const input = useTextFormat({
    defaultValue: "12345678",
    format: (digits) => digits.replace(/(.{4})(?=.)/g, "$1 "),
    parse: (text) => text.replace(/\D/g, "").slice(0, 16),
  });
  return <Input {...input} aria-label="Card" />;
}

createRoot(document.getElementById("root") as HTMLElement).render(<Card />);
