import { Badge, CodeBlock, CodeBlockContent, CodeBlockCopy, CodeBlockHeader } from "glowyx-ui";
import { SquareTerminalIcon } from "lucide-react";

export default function CodeBlockOwnHeader() {
  return (
    <CodeBlock label="Start a new project" surface="muted" className="w-full max-w-xl">
      <CodeBlockHeader>
        <SquareTerminalIcon aria-hidden="true" />
        Start a new project
        <Badge variant="outline">Node 22+</Badge>
        {/* Without the sign of the prompt. */}
        <CodeBlockCopy
          code="npm create vite@latest garden"
          label="Copy the command"
          className="ms-auto"
        />
      </CodeBlockHeader>
      <CodeBlockContent code="$ npm create vite@latest garden" language="bash" />
    </CodeBlock>
  );
}
