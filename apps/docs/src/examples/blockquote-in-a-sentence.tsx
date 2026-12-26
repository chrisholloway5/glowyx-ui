import { InlineQuote, Text } from "glowyx-ui";

export default function BlockquoteInASentence() {
  return (
    <Text className="max-w-prose">
      The sign says <InlineQuote>closed for the winter</InlineQuote>, and the postman adds:{" "}
      <InlineQuote>
        They wrote <InlineQuote>winter</InlineQuote> in June
      </InlineQuote>
      .
    </Text>
  );
}
