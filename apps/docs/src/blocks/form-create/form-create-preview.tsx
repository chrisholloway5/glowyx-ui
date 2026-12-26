import { cn } from "cn";
import {
  Badge,
  formatDate,
  formatMoney,
  formatTimeOfDay,
  type UploadFile,
  useObjectUrl,
} from "glowyx-ui";
import { CalendarIcon, ImageIcon, MapPinIcon } from "lucide-react";
import type { ReactNode } from "react";
import type { Choice, EventValues, Hall, labels as ourLabels } from "./form-create-data";

export interface EventPreviewProps {
  values: EventValues;
  picture: UploadFile | undefined;
  kinds: readonly Choice[];
  halls: readonly Hall[];
  labels: typeof ourLabels;
  locale: string;
  currency: string;
}

/** The event as people will see it, with what is already said. */
export function EventPreview(props: EventPreviewProps) {
  const { values, picture, kinds, halls, labels, locale, currency } = props;
  const kind = kinds.find(({ value }) => value === values.kind);
  const hall = halls.find(({ value }) => value === values.hall);
  const time = (value: string) => formatTimeOfDay(value, { locale });
  const cost = (price: string | null) =>
    price === null
      ? null
      : Number(price) === 0
        ? labels.free
        : formatMoney(price, { currency, locale, trimZeros: true });
  const tickets = values.tickets.filter(({ name }) => name.trim());

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card text-card-foreground">
      <Picture picture={picture} />
      <div className="flex min-w-0 flex-col gap-3 p-4">
        {kind && (
          <Badge variant="secondary" className="self-start">
            {kind.label}
          </Badge>
        )}
        <p
          className={cn(
            "wrap-anywhere text-balance font-semibold text-xl leading-tight",
            !values.title.trim() && "text-muted-foreground",
          )}
        >
          {values.title.trim() || labels.untitled}
        </p>
        <Line icon={<CalendarIcon />}>
          {values.day
            ? formatDate(values.day, {
                locale,
                parts: { weekday: "short", day: "numeric", month: "long" },
              })
            : labels.noDay}
          {values.begins && (
            <span className="block" suppressHydrationWarning>
              {values.ends
                ? labels.between(time(values.begins), time(values.ends))
                : time(values.begins)}
            </span>
          )}
        </Line>
        {hall && <Line icon={<MapPinIcon />}>{hall.label}</Line>}
        {values.about.trim() && (
          <p className="wrap-anywhere whitespace-pre-line text-pretty text-sm">{values.about}</p>
        )}
        {tickets.length > 0 && (
          <dl className="mt-1 flex flex-col gap-1.5 border-border border-t pt-3 text-sm">
            {tickets.map(({ name, price }, at) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: two rows may have the same name for a while
              <div key={at} className="flex min-w-0 justify-between gap-4">
                <dt className="wrap-anywhere min-w-0">{name}</dt>
                <dd className="shrink-0 tabular-nums" suppressHydrationWarning>
                  {cost(price)}
                </dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </div>
  );
}

function Line({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <div className="flex min-w-0 items-start gap-2 text-sm">
      <span
        aria-hidden="true"
        className="flex h-lh shrink-0 items-center text-muted-foreground [&_svg]:size-4"
      >
        {icon}
      </span>
      {/* The server and the browser may write a day differently. */}
      <div className="wrap-anywhere min-w-0" suppressHydrationWarning>
        {children}
      </div>
    </div>
  );
}

/** The first picture, straight from the device: nobody waits for the upload to see it. */
function Picture({ picture }: { picture: UploadFile | undefined }) {
  const address = useObjectUrl(picture?.file ?? picture?.preview ?? picture?.url);
  const place = "aspect-video w-full";
  if (!address) {
    return (
      <div className={cn(place, "flex items-center justify-center bg-muted text-muted-foreground")}>
        <ImageIcon aria-hidden="true" className="size-8" />
      </div>
    );
  }
  return (
    // biome-ignore lint/performance/noImgElement: it is a file on the device, which nothing can make smaller
    <img src={address} alt="" className={cn(place, "object-cover")} />
  );
}
