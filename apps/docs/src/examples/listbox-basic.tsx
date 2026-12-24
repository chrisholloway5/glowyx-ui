import { Field, FieldLabel, Listbox, ListboxItem } from "glowyx-ui";
import { ArchiveIcon, FileTextIcon, InboxIcon, SendIcon, Trash2Icon } from "lucide-react";

export default function ListboxBasic() {
  return (
    <Field name="mailbox" className="w-full max-w-64">
      <FieldLabel>Move to</FieldLabel>
      <Listbox defaultValue="inbox">
        <ListboxItem value="inbox" icon={<InboxIcon />}>
          Inbox
        </ListboxItem>
        <ListboxItem value="drafts" icon={<FileTextIcon />}>
          Drafts
        </ListboxItem>
        <ListboxItem value="sent" icon={<SendIcon />}>
          Sent
        </ListboxItem>
        <ListboxItem value="archive" icon={<ArchiveIcon />}>
          Archive
        </ListboxItem>
        <ListboxItem value="bin" icon={<Trash2Icon />} disabled>
          Bin
        </ListboxItem>
      </Listbox>
    </Field>
  );
}
