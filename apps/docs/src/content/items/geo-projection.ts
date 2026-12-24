import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "geo-projection",
  title: "Geo Projection",
  description: "Turns longitude and latitude into places on a flat map.",
  exports: [
    "GeoArea",
    "GeoCenter",
    "GeoCoordinates",
    "GeoFeature",
    "GeoFeatures",
    "GeoGeometry",
    "GeoPlace",
    "GeoProjection",
    "GeoProjectionName",
    "GeoProjectionOptions",
    "GeoSize",
    "GeoView",
    "geoCenter",
    "geoPath",
    "projection",
  ],
  size: {
    limit: 4200,
    why: "It holds five projections with their way back, and what a map package would bring: cutting shapes at the map's edge, bending long edges and finding the room for a name. Only maps load it.",
  },
} as const satisfies Item;
