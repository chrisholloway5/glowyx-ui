"use client";

import {
  CharacterCount,
  countText,
  Field,
  FieldLabel,
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupTextarea,
} from "glowyx-ui";
import { useState } from "react";

const max = 80;

export default function CharacterCountRing() {
  const [post, setPost] = useState("The first plums are ripe. Come by the stall before noon!");
  const length = countText(post.trim());
  return (
    <Field name="post" className="w-full max-w-md">
      <FieldLabel>Today at the market</FieldLabel>
      <InputGroup>
        <InputGroupTextarea autoGrow value={post} onValueChange={setPost} />
        <InputGroupAddon align="bottom">
          <CharacterCount max={max} variant="ring" />
          <InputGroupButton
            variant="default"
            disabled={length === 0 || length > max}
            onClick={() => setPost("")}
          >
            Post
          </InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
    </Field>
  );
}
