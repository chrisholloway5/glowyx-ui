import { ColorSwatch } from "glowyx-ui";

const weave =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='8' height='8'%3E%3Cpath fill='%23b45309' d='M0 0h8v8H0z'/%3E%3Cpath fill='%23fcd34d' d='M0 0h4v4H0zm4 4h4v4H4z'/%3E%3C/svg%3E";

export default function ColorSwatchPickerShown() {
  return (
    <ul className="flex flex-col gap-3 text-sm">
      <li className="flex items-center gap-3">
        <ColorSwatch color="#0f766e" name="" size="sm" />
        Pine
      </li>
      <li className="flex items-center gap-3">
        <ColorSwatch split={["#111111", "#ffffff"]} name="" size="sm" />
        Black and white
      </li>
      <li className="flex items-center gap-3">
        <ColorSwatch image={weave} name="" size="sm" />
        Honey weave
      </li>
      <li className="flex items-center gap-3">
        <ColorSwatch color="rgb(14 165 233 / 40%)" name="" size="sm" />
        Tinted glass
      </li>
    </ul>
  );
}
