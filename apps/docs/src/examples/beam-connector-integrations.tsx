import { BeamConnector, BeamConnectorLine, BeamConnectorNode } from "glowyx-ui";
import {
  BoxesIcon,
  CalendarIcon,
  FileTextIcon,
  HardDriveIcon,
  type LucideIcon,
  MailIcon,
  MessageCircleIcon,
  PhoneIcon,
} from "lucide-react";

const left = [
  { id: "mail", name: "Mail", icon: MailIcon },
  { id: "calendar", name: "Calendar", icon: CalendarIcon },
  { id: "files", name: "Files", icon: HardDriveIcon },
];
const right = [
  { id: "chat", name: "Chat", icon: MessageCircleIcon },
  { id: "calls", name: "Calls", icon: PhoneIcon },
  { id: "notes", name: "Notes", icon: FileTextIcon },
];

function Tool({ id, name, icon: Icon }: { id: string; name: string; icon: LucideIcon }) {
  return (
    <BeamConnectorNode
      id={id}
      label={name}
      className="grid size-12 place-items-center rounded-2xl border border-border bg-card shadow-xs"
    >
      <Icon aria-hidden="true" className="size-5" />
      <span className="sr-only">{name}</span>
    </BeamConnectorNode>
  );
}

export default function BeamConnectorIntegrations() {
  return (
    <BeamConnector
      label="Six tools joined to your workspace"
      className="flex w-full max-w-lg items-center justify-between py-2"
    >
      <div className="flex flex-col gap-8">
        {left.map((tool) => (
          <Tool key={tool.id} {...tool} />
        ))}
      </div>
      <BeamConnectorNode
        id="hub"
        label="Workspace"
        className="grid size-16 place-items-center rounded-3xl border border-border bg-card shadow-sm"
      >
        <BoxesIcon aria-hidden="true" className="size-7 text-primary" />
        <span className="sr-only">Workspace</span>
      </BeamConnectorNode>
      <div className="flex flex-col gap-8">
        {right.map((tool) => (
          <Tool key={tool.id} {...tool} />
        ))}
      </div>
      {[...left, ...right].map(({ id }, i) => (
        <BeamConnectorLine key={id} from={id} to="hub" delay={i * 0.7} />
      ))}
    </BeamConnector>
  );
}
