"use client";

import {
  Field,
  FieldLabel,
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  SearchCloseIcon,
} from "glowyx-ui";
import { useRef, useState } from "react";

export default function SearchCloseIconField() {
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const filled = query !== "";
  return (
    <Field className="w-full max-w-sm">
      <FieldLabel>Search the plants</FieldLabel>
      <InputGroup>
        <InputGroupInput
          ref={input}
          placeholder="Fern, moss, ivy"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <InputGroupAddon align="end">
          <InputGroupButton
            iconOnly
            aria-label={filled ? "Clear the search" : "Search"}
            onClick={() => {
              setQuery("");
              input.current?.focus();
            }}
          >
            <SearchCloseIcon on={filled} size="md" />
          </InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
    </Field>
  );
}
