import {
  ColorField,
  ColorPicker,
  ColorPickerContent,
  ColorPickerTrigger,
  Field,
  FieldLabel,
} from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type colorPicker from "../content/items/color-picker.ts";

const written = {
  hex: ["#0d9488", "#0d948899"],
  rgb: ["rgb(13 148 136)", "rgb(13 148 136 / 0.6)"],
  hsl: ["hsl(175 84% 32%)", "hsl(175 84% 32% / 0.6)"],
  oklch: ["oklch(0.6 0.104 185)", "oklch(0.6 0.104 185 / 0.6)"],
};

export default function ColorPickerVariant({
  trigger,
  size,
  variant,
  format,
  alpha,
  state,
}: CombinationOf<typeof colorPicker>) {
  const picker = {
    format,
    alpha: alpha === "yes",
    defaultValue: written[format][alpha === "yes" ? 1 : 0],
    disabled: state === "disabled",
    readOnly: state === "read-only",
  };
  return (
    <Field invalid={state === "invalid"} className="w-72 max-w-full">
      <FieldLabel>Accent colour</FieldLabel>
      {trigger === "field" ? (
        <ColorField size={size} variant={variant} {...picker} />
      ) : trigger === "inline" ? (
        <ColorPicker {...picker} />
      ) : (
        <ColorPicker {...picker}>
          <ColorPickerTrigger size={size} variant={variant} swatchOnly={trigger === "swatch"} />
          <ColorPickerContent />
        </ColorPicker>
      )}
    </Field>
  );
}
