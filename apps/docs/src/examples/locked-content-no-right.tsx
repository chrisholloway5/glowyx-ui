import {
  Button,
  LockedContent,
  LockedContentActions,
  LockedContentDescription,
  LockedContentMessage,
  LockedContentTitle,
  Skeleton,
} from "glowyx-ui";

export default function LockedContentNoRight() {
  return (
    <section
      aria-labelledby="locked-content-salaries"
      className="flex w-full max-w-lg flex-col gap-4 rounded-xl border border-border bg-card p-5 text-card-foreground"
    >
      <h2 id="locked-content-salaries" className="font-semibold text-lg">
        Salaries
      </h2>
      <LockedContent
        variant="blur"
        reason="permission"
        size="sm"
        message={
          <LockedContentMessage>
            <LockedContentTitle>Only for the people team</LockedContentTitle>
            <LockedContentDescription>
              Ana Silva and Ben Okoro can give you access.
            </LockedContentDescription>
            <LockedContentActions>
              <Button size="sm" variant="outline">
                Ask for access
              </Button>
            </LockedContentActions>
          </LockedContentMessage>
        }
      >
        {/* Grey bars in the shape of the table: there is nothing here to find out. */}
        <div className="flex flex-col gap-5 py-2">
          {[70, 45, 60, 55, 40, 65].map((width) => (
            <div key={width} className="flex items-center gap-4">
              <Skeleton className="size-8 rounded-full" />
              <Skeleton className="h-3.5" style={{ width: `${width}%` }} />
              <Skeleton className="ms-auto h-3.5 w-14" />
            </div>
          ))}
        </div>
      </LockedContent>
    </section>
  );
}
