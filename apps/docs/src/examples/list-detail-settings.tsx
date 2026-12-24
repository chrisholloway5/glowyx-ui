"use client";

import {
  Button,
  Field,
  FieldDescription,
  FieldLabel,
  Input,
  ListDetail,
  ListDetailBack,
  ListDetailContent,
  ListDetailList,
} from "glowyx-ui";
import { ChevronRight } from "lucide-react";
import { useState } from "react";

const sections = [
  { id: "profile", title: "Profile", field: "Name", hint: "People you work with see it." },
  { id: "mail", title: "Mail", field: "Address for letters", hint: "Bills go there too." },
  { id: "language", title: "Language", field: "Language", hint: "For pages and letters." },
] as const;

export default function ListDetailSettings() {
  // Beside the list there is always one section to see. In a narrow box people open it first.
  const [section, setSection] = useState<(typeof sections)[number]>(sections[0]);
  const [open, setOpen] = useState(false);
  return (
    <ListDetail
      open={open}
      onOpenChange={setOpen}
      variant="cards"
      listWidth="13rem"
      narrowBelow="sm"
      className="h-80 max-w-3xl"
    >
      <ListDetailList label="Settings">
        <ul className="p-1.5 text-sm">
          {sections.map((each) => (
            <li key={each.id}>
              <button
                type="button"
                aria-current={each === section}
                onClick={() => {
                  setSection(each);
                  setOpen(true);
                }}
                className="flex min-h-10 w-full items-center justify-between rounded-lg px-3 text-start font-medium hover:bg-muted focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-inset aria-current:bg-muted forced-colors:aria-current:underline"
              >
                {each.title}
                <ChevronRight
                  aria-hidden="true"
                  className="size-4 text-muted-foreground rtl:rotate-180"
                />
              </button>
            </li>
          ))}
        </ul>
      </ListDetailList>
      <ListDetailContent label="Section" restoreKey={section.id}>
        <form className="p-5" onSubmit={(event) => event.preventDefault()}>
          <ListDetailBack label="Settings" className="-ms-2 mb-3" />
          <h3 className="mb-4 font-semibold text-lg">{section.title}</h3>
          <Field key={section.id} className="max-w-sm">
            <FieldLabel>{section.field}</FieldLabel>
            <Input name={section.id} />
            <FieldDescription>{section.hint}</FieldDescription>
          </Field>
          <Button type="submit" size="sm" className="mt-5">
            Save
          </Button>
        </form>
      </ListDetailContent>
    </ListDetail>
  );
}
