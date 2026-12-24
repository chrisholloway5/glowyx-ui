import {
  Button,
  Illustration,
  ResponsiveDialog,
  ResponsiveDialogBody,
  ResponsiveDialogClose,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
  ResponsiveDialogTrigger,
} from "glowyx-ui";

export default function ResponsiveDialogWhatsNew() {
  return (
    <ResponsiveDialog>
      <ResponsiveDialogTrigger render={<Button variant="outline" />}>
        What's new
      </ResponsiveDialogTrigger>
      <ResponsiveDialogContent size="sm">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>Your week at a glance</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            The calendar has a new view. It shows seven days side by side, with room for notes.
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody>
          <div className="flex justify-center rounded-lg bg-muted py-6">
            <Illustration>
              <rect x="40" y="30" width="120" height="92" rx="8" fill="var(--glowyx-art-surface)" />
              <path d="M40 52h120M70 22v16M130 22v16" />
              <path d="M57 52v70M74 52v70M91 52v70M109 52v70M126 52v70M143 52v70" />
              <path
                d="M60 64h11v18H60zM94 74h12v30H94zM129 60h11v14h-11z"
                fill="var(--glowyx-art-accent)"
                stroke="none"
              />
              <path
                d="M77 88h11v20H77zM146 84h11v24h-11z"
                fill="var(--glowyx-art-soft)"
                stroke="none"
              />
            </Illustration>
          </div>
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <ResponsiveDialogClose render={<Button variant="outline" />}>
            Not now
          </ResponsiveDialogClose>
          <ResponsiveDialogClose render={<Button />}>Show my week</ResponsiveDialogClose>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}
