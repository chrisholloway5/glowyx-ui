import { useDashboardState } from "glowyx-ui";

const fields = [
  {
    id: "country",
    label: "Country",
    kind: "choice",
    options: [
      { value: "de", label: "Germany" },
      { value: "it", label: "Italy" },
    ],
  },
  { id: "name", label: "Name", kind: "text" },
] as const;

/** Two filters in the address, one pressed and one typed, and the sentence for them. */
export function Dashboard() {
  const state = useDashboardState({ fields });
  const name = state.filters.find((each) => each.field === "name")?.value;
  return (
    <>
      <p role="status">{state.describe()}</p>
      <button type="button" onClick={() => state.toggleFilter("country", "de")}>
        Germany
      </button>
      <input
        aria-label="Name"
        value={String(name ?? "")}
        onChange={(event) =>
          state.setFilter(
            "name",
            event.target.value ? { operator: "contains", value: event.target.value } : null,
          )
        }
      />
    </>
  );
}
