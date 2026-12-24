import { Avatar, AvatarFallback, Blockquote, BlockquoteSource, BlockquoteText } from "glowyx-ui";

export default function BlockquoteLooks() {
  return (
    <div className="grid w-full max-w-xl gap-10">
      <Blockquote variant="marks" size="lg">
        <BlockquoteText>
          We stopped asking who had the key. Now the door knows, and so does everybody else.
        </BlockquoteText>
        <BlockquoteSource>Caretaker of a rowing club</BlockquoteSource>
      </Blockquote>
      <Blockquote variant="card">
        <BlockquoteText>
          I print the plan on Monday and it still holds on Friday. That had never happened before.
        </BlockquoteText>
        <BlockquoteSource
          picture={
            <Avatar>
              <AvatarFallback>IV</AvatarFallback>
            </Avatar>
          }
        >
          Ines Valk, head baker
        </BlockquoteSource>
      </Blockquote>
    </div>
  );
}
