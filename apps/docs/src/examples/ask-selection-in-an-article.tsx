"use client";

import {
  AskSelection,
  AskSelectionAction,
  PromptInput,
  PromptInputHeader,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputToolbar,
  PromptQuote,
} from "glowyx-ui";
import { CheckIcon, CopyIcon, MessageCircleQuestionIcon } from "lucide-react";
import { useRef, useState } from "react";

export default function AskSelectionInAnArticle() {
  const [quote, setQuote] = useState("");
  const [isCopied, setIsCopied] = useState(false);
  const textarea = useRef<HTMLTextAreaElement>(null);

  return (
    <div className="grid w-full max-w-3xl items-start gap-6 md:grid-cols-[1fr_16rem]">
      <AskSelection
        render={<article />}
        side="bottom"
        actions={
          <>
            <AskSelectionAction value="ask" label="Ask" icon={<MessageCircleQuestionIcon />} />
            <AskSelectionAction
              value="copy"
              label={isCopied ? "Copied" : "Copy"}
              icon={isCopied ? <CheckIcon /> : <CopyIcon />}
            />
          </>
        }
        onAction={async (value, { text, keepOpen, close }) => {
          if (value === "copy") {
            keepOpen();
            await navigator.clipboard.writeText(text);
            setIsCopied(true);
            setTimeout(() => {
              setIsCopied(false);
              close();
            }, 1500);
            return;
          }
          setQuote(text);
          textarea.current?.focus();
        }}
      >
        <h3 className="mb-2 font-semibold text-lg">Returning a bike</h3>
        <p className="mb-3 leading-7">
          Leave the bike in any rack with a blue post, and push the front wheel in until the light
          turns green. Only then does the hire end. If the light stays red, the rack is full or out
          of order, and the app shows you the next one.
        </p>
        <p className="leading-7">
          Collecting a bike that was left outside a rack costs 12 euros. You have 30 minutes to
          bring it back yourself, and then nothing is charged.
        </p>
      </AskSelection>
      <PromptInput size="sm" label="Ask about this page" onSubmit={() => setQuote("")}>
        {quote && (
          <PromptInputHeader>
            <PromptQuote
              size="sm"
              from="Returning a bike"
              text={quote}
              onRemove={() => setQuote("")}
            />
          </PromptInputHeader>
        )}
        <PromptInputTextarea ref={textarea} placeholder="Ask about this page" />
        <PromptInputToolbar>
          <PromptInputSubmit />
        </PromptInputToolbar>
      </PromptInput>
    </div>
  );
}
