"use client";

import { OpeningHours, type OpeningHoursProps, VideoEmbed } from "glowyx-ui";
import { type MapService, labels as ourLabels } from "./contact-map-data";

type OwnLabels = Partial<typeof ourLabels> | undefined;

/** What it says about being open is made of functions, which only a part that runs in the browser can hand on. */
export function ContactMapHours({
  labels,
  ...props
}: Omit<OpeningHoursProps, "labels"> & { labels: OwnLabels }) {
  return (
    <OpeningHours size="sm" weekStartsOn={1} {...props} labels={{ ...ourLabels, ...labels }} />
  );
}

/** The map of a service behind a button. Until somebody presses it, the service hears of nobody. */
export function ContactMapService({
  service: { src, allowed, onAllow },
  title,
  labels: ownLabels,
}: {
  service: MapService;
  title: string;
  labels: OwnLabels;
}) {
  const labels = { ...ourLabels, ...ownLabels };
  return (
    <VideoEmbed
      kind="map"
      {...{ src, title, allowed, onAllow }}
      labels={{ button: labels.show, mark: () => labels.load, notice: labels.notice }}
      className="absolute! inset-0 h-full"
    />
  );
}
