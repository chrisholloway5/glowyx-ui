import { RequestBuilder } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type requestBuilder from "../content/items/request-builder.ts";

export default function RequestBuilderVariant({
  size,
  tabs,
  state,
}: CombinationOf<typeof requestBuilder>) {
  return (
    <RequestBuilder
      className="w-lg max-w-full"
      size={size}
      tabs={tabs === "all" ? undefined : ["query", "headers"]}
      pending={state === "pending"}
      error={state === "error" ? "The server didn't answer within ten seconds." : undefined}
      defaultValue={{
        method: "GET",
        url: "https://api.example.com/v1/orders",
        query: [
          { id: "status", key: "status", value: "open" },
          { id: "page", key: "page", value: "2", off: true },
        ],
      }}
    />
  );
}
