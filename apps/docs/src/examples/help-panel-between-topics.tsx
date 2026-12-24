import { HelpLink, HelpPanel, HelpPanelProvider, type HelpTopic } from "glowyx-ui";

const topics: Record<string, HelpTopic> = {
  roles: {
    title: "Roles",
    content: (
      <>
        <p>A role says what somebody may do in the workspace.</p>
        <h3>Which one to choose</h3>
        <ul>
          <li>
            <HelpLink topic="editor">Editor</HelpLink> for whoever writes
          </li>
          <li>
            <HelpLink topic="viewer">Viewer</HelpLink> for whoever reads and comments
          </li>
        </ul>
      </>
    ),
  },
  editor: {
    title: "Editor",
    content: (
      <p>
        Editors create, change and delete pages. They can't invite people. To let somebody only
        read, make them a <HelpLink topic="viewer">viewer</HelpLink>.
      </p>
    ),
  },
  viewer: {
    title: "Viewer",
    content: <p>Viewers read every page and comment on it. They don't need a paid seat.</p>,
  },
};

export default function HelpPanelBetweenTopics() {
  return (
    <HelpPanelProvider topics={topics} defaultTopic="roles">
      <div className="flex flex-col min-h-72 w-full max-w-3xl self-stretch overflow-hidden sm:flex-row rounded-lg border border-border">
        <div className="min-w-0 flex-1 p-6 text-sm">
          <h3 className="font-semibold text-base">Members</h3>
          <p className="mt-1 text-muted-foreground">
            Everybody here has a role. <HelpLink topic="roles">About roles</HelpLink>
          </p>
        </div>
        <HelpPanel
          mode="beside"
          size="sm"
          className="max-sm:w-full max-sm:border-s-0 max-sm:border-t"
        />
      </div>
    </HelpPanelProvider>
  );
}
