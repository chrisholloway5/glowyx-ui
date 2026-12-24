import {
  ConversationList,
  ConversationListActions,
  ConversationListGroup,
  ConversationListItem,
  ConversationListRename,
} from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type conversationList from "../content/items/conversation-list.ts";

export default function ConversationListVariant({
  density,
  status,
  state,
}: CombinationOf<typeof conversationList>) {
  return (
    <ConversationList
      label="Chats"
      density={density}
      value={state === "current" ? "a" : null}
      loading={state === "loading"}
      className="w-60 max-w-full"
    >
      <ConversationListGroup label="Today">
        {state === "loading" ? null : (
          <ConversationListItem
            value="a"
            href="#a"
            title="Three days in Porto"
            preview="Start at the river"
            status={status}
            unread={state === "unread"}
            renaming={state === "renaming" || undefined}
          >
            <ConversationListActions>
              <ConversationListRename />
            </ConversationListActions>
          </ConversationListItem>
        )}
      </ConversationListGroup>
    </ConversationList>
  );
}
