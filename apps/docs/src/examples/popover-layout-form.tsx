"use client";

import {
  Button,
  Field,
  FieldError,
  FieldLabel,
  Form,
  Input,
  Popover,
  PopoverArrow,
  PopoverBody,
  PopoverContent,
  PopoverFooter,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "glowyx-ui";
import { useState } from "react";

export default function PopoverLayoutForm() {
  const [open, setOpen] = useState(false);
  const [size, setSize] = useState({ width: "1200", height: "630" });

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger render={<Button variant="outline" />}>
        {size.width} × {size.height} px
      </PopoverTrigger>
      <PopoverContent>
        <PopoverArrow />
        <PopoverHeader showCloseButton>
          <PopoverTitle>Size of the picture</PopoverTitle>
        </PopoverHeader>
        {/* `contents`, so that the body and the footer still are parts of the popover's column. */}
        <Form<typeof size>
          className="contents"
          onFormSubmit={(values) => {
            setSize(values);
            setOpen(false);
          }}
        >
          <PopoverBody className="flex flex-col gap-4">
            <Field name="width">
              <FieldLabel>Width in pixels</FieldLabel>
              <Input required inputMode="numeric" defaultValue={size.width} />
              <FieldError />
            </Field>
            <Field name="height">
              <FieldLabel>Height in pixels</FieldLabel>
              <Input required inputMode="numeric" defaultValue={size.height} />
              <FieldError />
            </Field>
          </PopoverBody>
          <PopoverFooter>
            <Button type="submit" size="sm">
              Resize
            </Button>
          </PopoverFooter>
        </Form>
      </PopoverContent>
    </Popover>
  );
}
