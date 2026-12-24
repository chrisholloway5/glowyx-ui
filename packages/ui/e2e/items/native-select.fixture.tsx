import {
  NativeSelect,
  NativeSelectOption,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "glowyx-ui";
import { createRoot } from "react-dom/client";

const long = "The orchard behind the old mill on the far side of the river";

const root = document.getElementById("root");
if (root) {
  createRoot(root).render(
    <div style={{ width: 200 }}>
      <NativeSelect aria-label="Native" placeholder="Choose">
        <NativeSelectOption value="long">{long}</NativeSelectOption>
      </NativeSelect>
      <Select items={{ long }}>
        <SelectTrigger aria-label="Drawn">
          <SelectValue placeholder="Choose" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="long">{long}</SelectItem>
        </SelectContent>
      </Select>
    </div>,
  );
}
