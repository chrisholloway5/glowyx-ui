import {
  EmptyState,
  EmptyStateActions,
  EmptyStateDescription,
  EmptyStateMedia,
  EmptyStateTitle,
} from "glowyx-ui";
import { LockIcon, SearchXIcon, Trash2Icon } from "lucide-react";
import { type ReactNode, type RefObject, useEffect, useRef } from "react";
import type { Found, labels as ourLabels } from "./record-page-data";

const icons = { unknown: SearchXIcon, deleted: Trash2Icon, denied: LockIcon };

/** What is missing under an address, in words. */
export function missingTitle(
  missing: keyof typeof icons,
  recordId: string,
  labels: typeof ourLabels,
): string {
  return missing === "denied" ? labels.denied : labels[missing](recordId);
}

/** Says why there is no record: it never was there, it was deleted, or somebody may not see it. */
export function Missing({
  found: { missing, by, day },
  recordId,
  wasThere,
  heading: Heading,
  labels,
  write,
  children,
}: {
  found: Extract<Found, { missing: unknown }>;
  recordId: string;
  /** Whether the record stood here a moment ago: then the focus comes here, as what had it is gone. */
  wasThere: RefObject<boolean>;
  heading: "h1";
  labels: typeof ourLabels;
  /** Writes a day. */
  write: (day: string) => string;
  /** The way to the others. */
  children: ReactNode;
}) {
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (wasThere.current) title.current?.focus();
  }, [wasThere]);
  const Icon = icons[missing];
  const texts = {
    unknown: labels.unknownText,
    deleted: by && day ? labels.deletedBy(by, write(day)) : labels.deletedText,
    denied: labels.deniedText,
  };
  return (
    <EmptyState>
      <EmptyStateMedia>
        <Icon />
      </EmptyStateMedia>
      <EmptyStateTitle
        render={<Heading ref={title} tabIndex={-1} className="focus-visible:outline-hidden" />}
      >
        {missingTitle(missing, recordId, labels)}
      </EmptyStateTitle>
      <EmptyStateDescription suppressHydrationWarning>{texts[missing]}</EmptyStateDescription>
      <EmptyStateActions>{children}</EmptyStateActions>
    </EmptyState>
  );
}
