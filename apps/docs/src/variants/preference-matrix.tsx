import { PreferenceMatrix } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type preferenceMatrix from "../content/items/preference-matrix.ts";

export default function PreferenceMatrixVariant({
  control,
  size,
  layout,
  state,
}: CombinationOf<typeof preferenceMatrix>) {
  return (
    <PreferenceMatrix
      label="Notifications"
      className="w-72 max-w-full"
      control={control}
      size={size}
      layout={layout}
      columns={[
        { id: "email", label: "Email" },
        { id: "push", label: "Push" },
      ]}
      rows={[
        { id: "comments", label: "Comments" },
        { id: "due", label: "Due dates" },
      ]}
      defaultValue={{ comments: { email: true }, due: { push: true } }}
      locks={state === "locked" ? { "comments:email": "Always on.", "due:email": "Not yet." } : {}}
      pending={state === "saving" ? ["comments:email"] : []}
      disabled={state === "disabled"}
      readOnly={state === "read-only"}
    />
  );
}
