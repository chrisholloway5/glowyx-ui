import {
  Avatar,
  AvatarFallback,
  AvatarImage,
  InlineMessage,
  initialsOf,
  useObjectUrl,
} from "glowyx-ui";
import { LinkIcon } from "lucide-react";
import type { Profile } from "./settings-profile-data";

interface ProfileCardProps {
  profile: Omit<Profile, "picture">;
  picture: File | string | null;
  title: string;
  noName: string;
}

/** An address without what nobody reads. */
const short = (address: string) =>
  address
    .trim()
    .replace(/^https?:\/\/(www\.)?/i, "")
    .replace(/\/$/, "");

/** The card that others see, as the fields are now. Its links lead nowhere: it is only a look at them. */
export function ProfileCard({ profile, picture, title, noName }: ProfileCardProps) {
  const { name, handle, job = "", about = "", links = [] } = profile;
  const src = useObjectUrl(picture);
  const shown = links.map(short).filter(Boolean);
  return (
    <figure className="wrap-break-word flex min-w-0 flex-col gap-2">
      <figcaption className="font-medium text-sm">{title}</figcaption>
      <div className="flex min-w-0 flex-col gap-3 rounded-lg border border-border bg-background p-4 text-sm shadow-sm">
        <Avatar size="xl" aria-hidden="true">
          <AvatarImage src={src} alt="" />
          <AvatarFallback>{initialsOf(name)}</AvatarFallback>
        </Avatar>
        <div className="flex min-w-0 flex-col gap-0.5">
          {name.trim() ? (
            <p className="font-semibold text-base leading-snug">{name}</p>
          ) : (
            <p className="text-base text-muted-foreground leading-snug">{noName}</p>
          )}
          {handle && (
            <p className="text-muted-foreground">
              {/* Or its sign would stand behind it in a page from right to left. */}
              <bdi dir="ltr">@{handle}</bdi>
            </p>
          )}
          {job.trim() && <p>{job}</p>}
        </div>
        {about.trim() && (
          <p className="whitespace-pre-line text-pretty text-muted-foreground leading-6">{about}</p>
        )}
        {shown.length > 0 && (
          <ul className="flex min-w-0 flex-col gap-1">
            {shown.map((link, at) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: two of them may be the same
              <li key={at}>
                <InlineMessage icon={<LinkIcon />}>{link}</InlineMessage>
              </li>
            ))}
          </ul>
        )}
      </div>
    </figure>
  );
}
