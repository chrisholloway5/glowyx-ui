// The parts that show content: display.spec.ts measures them. The page has no classes but ours.
import { Avatar, AvatarFallback, AvatarGroup, Tooltip, TooltipTrigger } from "glowyx-ui";
import { createRoot } from "react-dom/client";

function Avatars() {
  return (
    <AvatarGroup data-testid="avatars">
      <Avatar>
        <AvatarFallback>AL</AvatarFallback>
      </Avatar>
      <Avatar>
        <AvatarFallback>MK</AvatarFallback>
      </Avatar>
      <Tooltip>
        <TooltipTrigger render={<Avatar />}>
          <AvatarFallback>JD</AvatarFallback>
        </TooltipTrigger>
      </Tooltip>
      <a href="#ana">
        <Avatar>
          <AvatarFallback>AS</AvatarFallback>
        </Avatar>
      </a>
      <Avatar className="rounded-md">
        <AvatarFallback>GX</AvatarFallback>
      </Avatar>
    </AvatarGroup>
  );
}

function App() {
  return (
    <main style={{ display: "grid", gap: 16, width: 288 }}>
      <Avatars />
    </main>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
