import { PromptSuggestion, PromptSuggestions } from "glowyx-ui";
import { BikeIcon, CoffeeIcon } from "lucide-react";
import type { CombinationOf } from "../content/item.ts";
import type promptSuggestions from "../content/items/prompt-suggestions.ts";

export default function PromptSuggestionsVariant({
  state,
  ...props
}: CombinationOf<typeof promptSuggestions>) {
  return (
    <div className={props.layout === "grid" ? "w-lg max-w-full" : "w-72 max-w-full"}>
      <PromptSuggestions {...props} loading={state === "loading"} loadingCount={2}>
        <PromptSuggestion value="Rent a bike" description="For a day" icon={<BikeIcon />} />
        <PromptSuggestion value="Find a quiet café" description="Nearby" icon={<CoffeeIcon />} />
      </PromptSuggestions>
    </div>
  );
}
