import { ParameterGroup, ParameterList } from "glowyx-ui";

export default function ParameterListGroups() {
  return (
    <div className="flex w-full max-w-4xl flex-col gap-10">
      <ParameterGroup title="In the path">
        <ParameterList
          idPrefix="path"
          items={[
            { name: "workspace", type: "string", required: true, example: "harbour" },
            { name: "invoice", type: "string", required: true, example: "inv_2093" },
          ]}
        />
      </ParameterGroup>
      <ParameterGroup title="Behind the question mark" description="All of them can be left out.">
        <ParameterList
          idPrefix="query"
          sort="by-name"
          items={[
            {
              name: "limit",
              type: "integer",
              default: 25,
              description: "How many come at once, 100 at the most.",
            },
            {
              name: "after",
              type: "string",
              description: "The id of the last one you have. The answer begins behind it.",
            },
            {
              name: "expand",
              type: '"customer" | "lines"',
              description: "Puts the whole thing in place of its id.",
            },
          ]}
        />
      </ParameterGroup>
    </div>
  );
}
