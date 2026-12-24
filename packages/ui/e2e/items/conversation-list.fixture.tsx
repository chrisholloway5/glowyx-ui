import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogTitle,
  ConversationList,
  ConversationListActions,
  ConversationListGroup,
  ConversationListItem,
  ConversationListRename,
  Dialog,
  DialogContent,
  DialogTitle,
  MenuItem,
} from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

const chats = [
  { id: "a", title: "Bread" },
  { id: "b", title: "Questions about the lease that we should ask before we sign it" },
  { id: "c", title: "Garden" },
  { id: "d", title: "Roof" },
];

function Chats() {
  const [all, setAll] = useState(chats);
  const [asked, setAsked] = useState<string | null>(null);
  const remove = (id: string | null) => setAll((last) => last.filter((chat) => chat.id !== id));
  return (
    <>
      <ConversationList defaultValue="a" style={{ width: 240 }}>
        <ConversationListGroup label="Today">
          {all.map(({ id, title }) => (
            <ConversationListItem
              key={id}
              value={id}
              title={title}
              href={`#${id}`}
              onRename={(next) =>
                setAll((last) =>
                  last.map((chat) => (chat.id === id ? { ...chat, title: next } : chat)),
                )
              }
            >
              <ConversationListActions>
                <ConversationListRename />
                <MenuItem onClick={() => remove(id)}>Delete</MenuItem>
                <MenuItem onClick={() => setAsked(id)}>Ask first</MenuItem>
              </ConversationListActions>
            </ConversationListItem>
          ))}
        </ConversationListGroup>
      </ConversationList>
      <AlertDialog open={asked !== null} onOpenChange={(open) => !open && setAsked(null)}>
        <AlertDialogContent>
          <AlertDialogTitle>Delete this chat?</AlertDialogTitle>
          <AlertDialogFooter>
            <AlertDialogClose>Keep</AlertDialogClose>
            <AlertDialogClose
              onClick={() => {
                remove(asked);
                setAsked(null);
              }}
            >
              Yes
            </AlertDialogClose>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

function Older() {
  const [count, setCount] = useState(20);
  return (
    <section aria-label="Older" style={{ height: 200, overflow: "auto" }}>
      <ConversationList
        label="Older chats"
        hasMore={count < 60}
        onLoadMore={async () => setCount((last) => last + 20)}
      >
        <ConversationListGroup label="Before">
          {Array.from({ length: count }, (_, i) => (
            <ConversationListItem
              // biome-ignore lint/suspicious/noArrayIndexKey: they only come at the end
              key={i}
              value={`${i}`}
              title={`Chat ${i}`}
              href={`#${i}`}
            />
          ))}
        </ConversationListGroup>
      </ConversationList>
    </section>
  );
}

function Page() {
  const [inDialog, setInDialog] = useState(false);
  return (
    <main>
      {inDialog ? (
        <Dialog open onOpenChange={setInDialog}>
          <DialogContent>
            <DialogTitle>History</DialogTitle>
            <Chats />
          </DialogContent>
        </Dialog>
      ) : (
        <Chats />
      )}
      <button type="button" onClick={() => setInDialog(true)}>
        In a dialog
      </button>
      <Older />
    </main>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Page />);
