import {
  DirectionProvider,
  Menu,
  MenuContent,
  MenuItem,
  MenuTrigger,
  Message,
  MessageAction,
  MessageActionCopy,
  MessageActionRating,
  MessageActionRetry,
  MessageActions,
  type MessageActionsProps,
  MessageContent,
  MessageFooter,
} from "glowyx-ui";
import { EllipsisIcon, ShareIcon } from "lucide-react";
import { useState } from "react";
import { createRoot } from "react-dom/client";

const later = () => new Promise<string>((resolve) => setTimeout(() => resolve("fetched"), 300));

function Row({ name, ...props }: MessageActionsProps & { name: string }) {
  return (
    <MessageActions label={name} {...props}>
      <MessageActionCopy text={`text of ${name}`} />
      <MessageActionRetry onRetry={() => {}}>
        <MenuItem>With the large model</MenuItem>
      </MessageActionRetry>
      <MessageActionRating />
      <MessageAction label="Share" icon={<ShareIcon aria-hidden="true" />} />
    </MessageActions>
  );
}

function Answer({ text }: { text: string }) {
  return (
    <Message from="assistant">
      <MessageContent>{text}</MessageContent>
      <MessageFooter data-testid={text}>
        <Row name={text} />
      </MessageFooter>
    </Message>
  );
}

function App() {
  const [times, setTimes] = useState(0);
  return (
    <div style={{ padding: 60 }}>
      <input aria-label="Paste here" />
      <Answer text="First" />
      <Answer text="Second" />
      <MessageActions label="Fetching">
        <MessageActionCopy text={later} label="Copy what is fetched" />
        <Menu>
          <MessageAction
            label="More"
            icon={<EllipsisIcon aria-hidden="true" />}
            render={<MenuTrigger />}
          />
          <MenuContent>
            <MenuItem onClick={() => setTimes(times + 1)}>Report</MenuItem>
          </MenuContent>
        </Menu>
      </MessageActions>
      <output data-testid="times">{times}</output>
      <div dir="rtl">
        <DirectionProvider direction="rtl">
          <Row name="Mirrored" size="sm" variant="outline" />
        </DirectionProvider>
      </div>
      <div style={{ width: 110 }}>
        <Row name="Narrow" overflow="menu" />
      </div>
    </div>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
