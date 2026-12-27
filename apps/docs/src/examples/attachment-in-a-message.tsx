import { Attachment, AttachmentList, Message, MessageContent } from "glowyx-ui";

// Stands in for a small picture from your server.
const picture =
  'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 120"%3E%3Cpath fill="%23c9d4f5" d="M0 0h160v120H0z"/%3E%3Ccircle cx="118" cy="34" r="14" fill="%23fbe3a4"/%3E%3Cpath fill="%238ea3e0" d="m0 92 44-42 34 30 26-20 56 44v16H0z"/%3E%3Cpath fill="%235a6fbd" d="m0 108 40-18 48 14 72-20v36H0z"/%3E%3C/svg%3E';

export default function AttachmentInAMessage() {
  return (
    <div className="w-full max-w-xl">
      <Message from="user">
        <AttachmentList>
          <Attachment name="Terrace.jpg" bytes={2_400_000} src={picture} href="#terrace" />
          <Attachment name="Floor plan of Hill Street 4.pdf" bytes={840_000} href="#floor-plan" />
        </AttachmentList>
        <MessageContent>Would a table for six fit on the terrace?</MessageContent>
      </Message>
      <Message from="assistant">
        <MessageContent>
          Yes, with a metre to spare on each side. I have drawn it in for you.
        </MessageContent>
        <AttachmentList label="Files for you">
          <Attachment
            variant="chip"
            name="Terrace with a table.pdf"
            bytes={912_000}
            href="#with-a-table"
          />
          <Attachment variant="chip" name="Measures.xlsx" bytes={18_400} href="#measures" />
        </AttachmentList>
      </Message>
    </div>
  );
}
