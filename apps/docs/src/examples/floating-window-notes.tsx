import {
  Button,
  Field,
  FieldLabel,
  FloatingWindow,
  FloatingWindowBody,
  FloatingWindowContent,
  FloatingWindowControls,
  FloatingWindowHeader,
  FloatingWindowTitle,
  FloatingWindowTrigger,
  Input,
  Textarea,
} from "glowyx-ui";

export default function FloatingWindowNotes() {
  return (
    <div className="grid w-full max-w-sm gap-4">
      <Field>
        <FieldLabel>Supplier</FieldLabel>
        <Input defaultValue="Harbour Timber" />
      </Field>
      <Field>
        <FieldLabel>Amount</FieldLabel>
        <Input defaultValue="1,240.00" />
      </Field>
      <FloatingWindow initialPlacement="bottom-right" defaultSize={{ width: 320, height: 260 }}>
        <FloatingWindowTrigger render={<Button variant="outline" />}>
          Open notes
        </FloatingWindowTrigger>
        <FloatingWindowContent>
          <FloatingWindowHeader>
            <FloatingWindowTitle>Notes</FloatingWindowTitle>
            <FloatingWindowControls />
          </FloatingWindowHeader>
          <FloatingWindowBody>
            <Textarea
              aria-label="Notes"
              defaultValue="Ask about the second delivery before paying."
              className="h-full resize-none"
            />
          </FloatingWindowBody>
        </FloatingWindowContent>
      </FloatingWindow>
    </div>
  );
}
