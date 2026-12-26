import { describe, expect, expectTypeOf, it } from "vitest";
import {
  type GeoFeatures,
  type GeoGeometry,
  type GeoPlace,
  type GeoProjectionName,
  type GeoView,
  geoCenter,
  geoPath,
  projection,
} from "./geo-projection.js";

const names: GeoProjectionName[] = ["equal-earth", "mercator", "equirectangular", "conic", "plane"];
const round: GeoProjectionName[] = names.filter((name) => name !== "plane");

const berlin: GeoPlace = { longitude: 13.4, latitude: 52.52 };
const nairobi: GeoPlace = { longitude: 36.82, latitude: -1.29 };
const wellington: GeoPlace = { longitude: 174.78, latitude: -41.29 };
const honolulu: GeoPlace = { longitude: -157.86, latitude: 21.31 };

const box = (west: number, south: number, east: number, north: number): GeoGeometry => ({
  type: "Polygon",
  coordinates: [
    [
      [west, south],
      [east, south],
      [east, north],
      [west, north],
      [west, south],
    ],
  ],
});
const all = (...shapes: (GeoGeometry | null)[]): GeoFeatures => ({
  type: "FeatureCollection",
  features: shapes.map((geometry) => ({ type: "Feature", geometry })),
});

/** The points of a path, piece by piece. */
const read = (path: string) =>
  path
    .split("M")
    .slice(1)
    .map((piece) => {
      const n = piece.replace("Z", "").split(/[L ]/).map(Number);
      return Array.from({ length: n.length / 2 }, (_, i) => ({
        x: n[2 * i] as number,
        y: n[2 * i + 1] as number,
      }));
    });
const areaOf = (path: string) =>
  read(path).reduce((sum, points) => {
    let twice = 0;
    points.forEach((b, i) => {
      const a = points.at(i - 1) as { x: number; y: number };
      twice += a.x * b.y - b.x * a.y;
    });
    return sum + Math.abs(twice) / 2;
  }, 0);
const place = (view: GeoView, at: GeoPlace) => {
  const point = view.project(at);
  if (!point) throw new Error("nowhere");
  return point;
};

describe("projection", () => {
  it("puts known cities where they belong on each map of the world", () => {
    const whole = [-180, -90, 180, 90] as const;
    const flat = projection("equirectangular").fit(whole, { width: 360 });
    expect(flat.height).toBeCloseTo(180, 6);
    expect(place(flat, berlin).x).toBeCloseTo(193.4, 6);
    expect(place(flat, berlin).y).toBeCloseTo(37.48, 6);

    // The published size of the Equal Earth map: 5.41326 by 2.63473, and Berlin worked out by its formula.
    const equal = projection("equal-earth").fit(whole, { width: 1000 });
    expect(equal.height).toBeCloseTo((1000 * 2.63473) / 5.41326, 1);
    expect(place(equal, { longitude: 0, latitude: 0 }).x).toBeCloseTo(500, 6);
    expect(place(equal, { longitude: 180, latitude: 0 }).x).toBeCloseTo(1000, 6);
    expect(place(equal, { longitude: -180, latitude: 90 }).y).toBeCloseTo(0, 6);

    // Web maps: 256 px for the world, and y by the textbook formula.
    const web = projection("mercator").fit([-180, -85.0511287798, 180, 85.0511287798], {
      width: 256,
    });
    expect(web.height).toBeCloseTo(256, 4);
    const lat = (berlin.latitude * Math.PI) / 180;
    const y = 128 * (1 - Math.log(Math.tan(lat) + 1 / Math.cos(lat)) / Math.PI);
    expect(place(web, berlin).y).toBeCloseTo(y, 4);
    expect(place(web, berlin).x).toBeCloseTo((193.4 / 360) * 256, 6);
  });

  it.each(["equal-earth", "conic"] as const)("%s keeps the sizes of areas true", (name) => {
    // Ten degrees by ten at the equator, and at 60° north, where the globe has 0.45 times as much room.
    const low = box(0, 0, 10, 10);
    const high = box(20, 60, 30, 70);
    const view = projection(name).fit("world", { width: 4000 });
    const sin = (degrees: number) => Math.sin((degrees * Math.PI) / 180);
    const truth = (sin(70) - sin(60)) / sin(10);
    expect(areaOf(geoPath(high, view)) / areaOf(geoPath(low, view))).toBeCloseTo(truth, 2);
  });

  it("leaves x and y as they are on a plane", () => {
    const view = projection("plane").fit(all(box(0, 0, 40, 20)), { width: 40 });
    expect(view.height).toBe(20);
    expect(view.project({ longitude: 7, latitude: 3 })).toEqual({ x: 7, y: 3 });
    expect(view.invert({ x: 7, y: 3 })).toEqual({ longitude: 7, latitude: 3 });
    expect(
      geoPath(
        box(500, 200, 900, 600),
        projection("plane").fit([0, 0, 1000, 1000], { width: 1000 }),
      ),
    ).toBe("M500 200L900 200 900 600 500 600 500 200Z");
  });

  it.each(round)("%s finds the way back from a point to its place", (name) => {
    for (const center of [undefined, 150, -100]) {
      const view = projection(name, { center }).fit("world", { width: 900 });
      for (const city of [berlin, nairobi, wellington, honolulu]) {
        const back = view.invert(place(view, city));
        expect(back?.longitude).toBeCloseTo(city.longitude, 6);
        expect(back?.latitude).toBeCloseTo(city.latitude, 6);
      }
    }
  });

  it.each(round)("%s finds the poles again, and no place past the map's end", (name) => {
    const end = name === "mercator" ? 85.0511287798 : 90;
    for (const width of [70, 333, 900, 1717]) {
      const view = projection(name).fit([-10, 35, 30, 71], { width });
      for (const latitude of [-end, end]) {
        const point = place(view, { longitude: 20, latitude });
        expect(view.invert(point)?.latitude, `${width}`).toBeCloseTo(latitude, 3);
        // A cone's pole is a small arc around its tip, and what lies past that is its other side.
        if (name === "conic") continue;
        expect(view.invert({ x: point.x, y: point.y - Math.sign(latitude) })).toBeNull();
      }
    }
  });

  it.each(round)("%s links two places the short way round", (name) => {
    const view = projection(name).fit("world", { width: 800 });
    expect(view.link(berlin, nairobi)).toEqual([[place(view, berlin), place(view, nairobi)]]);
    const [out, back, ...more] = view.link(wellington, honolulu);
    expect(more).toEqual([]);
    expect(out?.[0]).toEqual(place(view, wellington));
    expect(back?.[1]).toEqual(place(view, honolulu));
    // It leaves the map at the latitude at which it comes in, where the way crosses that meridian.
    const share = (180 - wellington.longitude) / (360 + honolulu.longitude - wellington.longitude);
    const latitude = wellington.latitude + (honolulu.latitude - wellington.latitude) * share;
    const there = view.invert(out?.[1] as { x: number; y: number });
    expect([there?.longitude, there?.latitude]).toEqual([
      expect.closeTo(180, 6),
      expect.closeTo(latitude, 6),
    ]);
    const here = view.invert(back?.[0] as { x: number; y: number });
    expect([here?.longitude, here?.latitude]).toEqual([
      expect.closeTo(-180, 6),
      expect.closeTo(latitude, 6),
    ]);
    // And the way back is the same line.
    const home = view.link(honolulu, wellington);
    for (const [i, pair] of [back, out].entries()) {
      for (const j of [0, 1] as const) {
        expect(home[i]?.[j].x).toBeCloseTo(pair?.[1 - j]?.x as number, 6);
        expect(home[i]?.[j].y).toBeCloseTo(pair?.[1 - j]?.y as number, 6);
      }
    }
    // From one edge to the other is no way at all, but up or down.
    const along = view.link({ longitude: -180, latitude: 5 }, { longitude: 180, latitude: 9 });
    expect(along.flat().every(({ x, y }) => Number.isFinite(x) && Number.isFinite(y))).toBe(true);
    // With the date line in the middle nothing is cut.
    const turned = projection(name, { center: 180 }).fit("world", { width: 800 });
    expect(turned.link(wellington, honolulu)).toHaveLength(1);
  });

  it("links nothing to a place that can't be, and goes straight on a plane", () => {
    const view = projection().fit("world", { width: 800 });
    expect(view.link(berlin, { longitude: 3, latitude: Number.NaN })).toEqual([]);
    expect(view.link(berlin, berlin)).toHaveLength(1);
    const hall = projection("plane").fit([0, 0, 1000, 1000], { width: 1000 });
    expect(hall.link({ longitude: 1, latitude: 2 }, { longitude: 900, latitude: 5 })).toEqual([
      [
        { x: 1, y: 2 },
        { x: 900, y: 5 },
      ],
    ]);
  });

  it("has no place beside the map", () => {
    const view = projection("equal-earth").fit([-180, -90, 180, 90], { width: 800, padding: 10 });
    expect(view.invert({ x: 12, y: 12 })).toBeNull();
    expect(view.invert({ x: 5, y: view.height / 2 })).toBeNull();
    expect(view.invert({ x: Number.NaN, y: 0 })).toBeNull();
    expect(view.invert({ x: 400, y: -1e9 })).toBeNull();
  });

  it("gives null for what is no place, and goes round the world for a longitude past 180", () => {
    const view = projection().fit("world", { width: 800 });
    for (const bad of [
      { longitude: Number.NaN, latitude: 0 },
      { longitude: 0, latitude: Number.POSITIVE_INFINITY },
      { longitude: 0, latitude: 139.7 },
      { longitude: null, latitude: 3 } as unknown as GeoPlace,
    ]) {
      expect(view.project(bad)).toBeNull();
    }
    expect(place(view, { longitude: 181, latitude: 10 }).x).toBeCloseTo(
      place(view, { longitude: -179, latitude: 10 }).x,
      6,
    );
    // Neither edge jumps to the other side.
    expect(place(view, { longitude: 180, latitude: 0 }).x).toBeCloseTo(800, 6);
    expect(place(view, { longitude: -180, latitude: 0 }).x).toBeCloseTo(0, 6);
  });

  it("doesn't compile with an unknown name or with numbers in place of a place", () => {
    const view = projection().fit("world", { width: 10 });
    // @ts-expect-error: no such projection
    const wrong = () => projection("globe");
    // @ts-expect-error: longitude and latitude have names
    const swapped = () => view.project([52.5, 13.4]);
    // @ts-expect-error: a shape is drawn on a view, not on a projection
    const unfitted = () => geoPath(null, projection());
    // @ts-expect-error: TopoJSON has no features
    const topology = () => projection().fit({ type: "Topology", objects: {} }, { width: 10 });
    expect([wrong, swapped, unfitted, topology]).toHaveLength(4);
  });

  it("takes GeoJSON as an imported file has it, and as @types/geojson writes it", () => {
    const imported = {
      type: "FeatureCollection",
      name: "x",
      features: [
        {
          type: "Feature",
          properties: { id: "a" },
          geometry: { type: "Polygon", coordinates: [[[0, 1]]] },
        },
        {
          type: "Feature",
          properties: { id: "b" },
          geometry: { type: "MultiPolygon", coordinates: [[[[0, 1]]]] },
        },
      ],
    };
    expectTypeOf(imported).toExtend<GeoFeatures>();
    interface Typed {
      type: "FeatureCollection";
      features: {
        type: "Feature";
        id?: string | number;
        properties: { [name: string]: unknown } | null;
        geometry:
          | { type: "Polygon"; coordinates: number[][][] }
          | { type: "GeometryCollection"; geometries: { type: "Point"; coordinates: number[] }[] };
      }[];
    }
    expectTypeOf<Typed>().toExtend<GeoFeatures>();
  });
});

describe("fit", () => {
  it.each(names)("%s fits an area across its box, with room around it", (name) => {
    const shape = box(5, 42, 25, 55);
    for (const size of [
      { width: 300 },
      { width: 300, padding: 20 },
      { width: 300, height: 100, padding: 5 },
      { width: 100, height: 300 },
    ]) {
      const view = projection(name).fit(all(shape), size);
      const points = read(geoPath(shape, view, 0.01)).flat();
      const xs = points.map((p) => p.x);
      const ys = points.map((p) => p.y);
      const room = size.padding ?? 0;
      const [left, right] = [Math.min(...xs), Math.max(...xs)];
      const [top, bottom] = [Math.min(...ys), Math.max(...ys)];
      expect(view.width).toBe(size.width);
      if (size.height) expect(view.height).toBe(size.height);
      expect(left + right).toBeCloseTo(view.width, 0);
      expect(top + bottom).toBeCloseTo(view.height, 0);
      const slack = Math.min(left - room, top - room);
      expect(Math.abs(slack)).toBeLessThan(0.1);
    }
  });

  it("looks at the outline, not only at the corners", () => {
    // On a cone the south edge hangs lowest in its middle.
    const view = projection("conic").fit([-130, 20, -60, 60], { width: 600 });
    expect(place(view, { longitude: -95, latitude: 20 }).y).toBeCloseTo(view.height, 0);
    expect(place(view, { longitude: -130, latitude: 20 }).y).toBeLessThan(view.height - 20);
  });

  it("goes the short way round over the date line", () => {
    const pair = projection("mercator").fit([wellington, honolulu], { width: 400 });
    expect(pair.center).toBeCloseTo((174.78 + 360 - 157.86) / 2 - 360, 6);
    expect(place(pair, wellington).x).toBeCloseTo(0, 6);
    expect(place(pair, honolulu).x).toBeCloseTo(400, 6);
    expect(projection().fit([170, -50, -160, -10], { width: 100 }).center).toBeCloseTo(-175, 6);
    expect(
      projection().fit(all(box(177, -20, 180, -16), box(-180, -20, -178, -16)), { width: 100 })
        .center,
    ).toBeCloseTo(179.5, 6);
  });

  it("puts 0 in the middle of the world, or what it is told", () => {
    expect(projection().fit("world", { width: 100 }).center).toBe(0);
    expect(projection().fit([-180, -90, 180, 90], { width: 100 }).center).toBe(0);
    expect(projection().fit([-30, -60, 330, 80], { width: 100 }).center).toBeCloseTo(150, 6);
    const turned = projection("equal-earth", { center: 150 }).fit("world", { width: 100 });
    expect(turned.center).toBe(150);
    expect(turned.height).toBeCloseTo(projection().fit("world", { width: 100 }).height, 3);
    expect(
      projection("mercator", { center: Number.NaN }).fit([berlin], { width: 100 }).center,
    ).toBeCloseTo(13.4, 9);
  });

  it("gives one place, or a few in one town, some land around them", () => {
    const view = projection("equirectangular").fit([nairobi], { width: 100 });
    expect(view.project(nairobi)).toEqual({
      x: expect.closeTo(50, 6),
      y: expect.closeTo(view.height / 2, 6),
    });
    const west = place(view, { longitude: nairobi.longitude - 2.5, latitude: nairobi.latitude });
    expect(west.x).toBeCloseTo(0, 6);
  });

  it.each(names)("%s stays finite with nothing, one point, a line and useless numbers", (name) => {
    const maps = [
      [],
      [{ longitude: Number.NaN, latitude: 2 }],
      [{ longitude: 5, latitude: 5 }],
      [{ longitude: 3, latitude: 90 }],
      all(),
      all(null, { type: "Polygon", coordinates: [] }, { type: "Polygon" }),
      all({ type: "Point", coordinates: [4, 4] }),
      all({
        type: "LineString",
        coordinates: [
          [4, 1],
          [4, 9],
        ],
      }),
      all({
        type: "LineString",
        coordinates: [
          [1, 4],
          [9, 4],
        ],
      }),
      [Number.NaN, 0, 10, 10] as const,
      [5, 5, 5, 5] as const,
    ];
    const sizes = [
      { width: 100 },
      { width: 100, height: 50, padding: 500 },
      { width: 0 },
      { width: Number.NaN, height: -4 },
    ];
    for (const what of maps) {
      for (const size of sizes) {
        const view = projection(name).fit(what, size);
        const middle = view.project({ longitude: 5, latitude: 5 });
        const numbers = [view.width, view.height, middle?.x, middle?.y];
        expect(numbers.every(Number.isFinite), `${JSON.stringify(what)} ${numbers}`).toBe(true);
        expect(view.width).toBeGreaterThan(0);
        expect(view.height).toBeGreaterThan(0);
      }
    }
  });

  it("fits a plane of huge and of tiny numbers", () => {
    for (const unit of [1e-9, 1e12]) {
      const shape = box(-3 * unit, -unit, unit, unit);
      const view = projection("plane").fit(all(shape), { width: 200 });
      expect(geoPath(shape, view)).toBe("M0 0L200 0 200 100 0 100 0 0Z");
    }
  });
});

describe("geoPath", () => {
  const view = projection("equirectangular").fit([-180, -90, 180, 90], { width: 360 });

  it("draws every kind of shape, holes and all", () => {
    const hole = [
      [2, 2],
      [2, 4],
      [4, 4],
      [2, 2],
    ];
    const ring = (box(0, 0, 10, 10).coordinates as number[][][])[0] as number[][];
    const line = [
      [0, 0],
      [10, 5],
    ];
    expect(geoPath({ type: "Polygon", coordinates: [ring, hole] }, view)).toBe(
      "M180 90L190 90 190 80 180 80 180 90ZM182 88L182 86 184 86 182 88Z",
    );
    expect(
      read(geoPath({ type: "MultiPolygon", coordinates: [[ring, hole], [ring]] }, view)),
    ).toHaveLength(3);
    expect(geoPath({ type: "LineString", coordinates: line }, view)).toBe("M180 90L190 85");
    expect(geoPath({ type: "MultiLineString", coordinates: [line, line] }, view)).toBe(
      "M180 90L190 85M180 90L190 85",
    );
    expect(
      geoPath(
        { type: "GeometryCollection", geometries: [{ type: "LineString", coordinates: line }] },
        view,
      ),
    ).toBe("M180 90L190 85");
  });

  it("is empty for a shape that isn't there, and leaves out points that are none", () => {
    expect(geoPath(null, view)).toBe("");
    expect(geoPath(undefined, view)).toBe("");
    expect(geoPath({ type: "Point", coordinates: [1, 1] }, view)).toBe("");
    expect(geoPath({ type: "Polygon", coordinates: [] }, view)).toBe("");
    expect(geoPath({ type: "Polygon", coordinates: [[]] }, view)).toBe("");
    expect(geoPath({ type: "Blob", coordinates: [[[1, 1]]] }, view)).toBe("");
    const broken = [
      [0, 0],
      null,
      [Number.NaN, 3],
      [10, 0],
      ["x", 1],
      [10, 10],
    ] as unknown as number[][];
    expect(geoPath({ type: "Polygon", coordinates: [broken] }, view)).toBe(
      "M180 90L190 90 190 80 180 90Z",
    );
  });

  it("drops points that nobody can tell apart, but no whole region", () => {
    const circle = Array.from({ length: 5000 }, (_, i) => {
      const a = (i / 5000) * 2 * Math.PI;
      return [10 * Math.cos(a), 10 * Math.sin(a)];
    });
    const round = { type: "Polygon", coordinates: [circle] };
    const points = read(geoPath(round, view)).flat();
    expect(points.length).toBeLessThan(2 * Math.PI * 10 * (1 / 0.3) + 2);
    expect(points.length).toBeGreaterThan(150);
    expect(areaOf(geoPath(round, view))).toBeCloseTo(Math.PI * 100, -1);
    // A map that zooms asks for more.
    expect(geoPath(round, view, 0.03).length).toBeGreaterThan(geoPath(round, view).length * 4);

    const island = box(14.4, 35.8, 14.5, 35.9);
    expect(geoPath(island, view)).toMatch(/^M19[34][.\d]* 53[.\d]*h1v1h-1Z$/);
    // Nor one that has a few points left, yet covers a tenth of a pixel. A map that zooms to eight times its size
    // shows its true shape there.
    const speck = box(14, 35, 14.4, 35.4);
    expect(geoPath(speck, view)).toBe("M193.7 54.3h1v1h-1Z");
    expect(read(geoPath(speck, view, 0.3 / 8))).toEqual([expect.objectContaining({ length: 5 })]);
    expect(geoPath(box(14, 35, 14.01, 35.01), view, 0.3 / 8)).toMatch(/h0.13v0.13h-0.13Z$/);
    // An islet beside a country may go.
    const country = box(0, 40, 10, 50).coordinates as number[][][];
    const both = {
      type: "MultiPolygon",
      coordinates: [country, island.coordinates as number[][][]],
    };
    expect(read(geoPath(both, view))).toHaveLength(1);
  });

  it("bends a long edge where the map does", () => {
    const wide = box(-60, 40, 60, 60);
    const conic = projection("conic").fit(all(wide), { width: 500 });
    const drawn = read(geoPath(wide, conic)).flat();
    const lowest = place(conic, { longitude: 0, latitude: 40 }).y;
    expect(Math.max(...drawn.map((p) => p.y))).toBeCloseTo(lowest, 0);
    // The other projections draw a parallel straight, with no more points than it needs.
    const equal = projection().fit("world", { width: 500 });
    expect(read(geoPath(box(0, 0, 25, 1), equal)).flat().length).toBeLessThan(8);
  });

  it("cuts what reaches over the edge of the map", () => {
    const fiji = box(177, -20, 183, -16);
    const written = box(177, -20, -177, -16);
    const cut = [
      [
        [357, 110, 360, 106],
        [0, 110, 3, 106],
      ],
    ].flat();
    for (const shape of [fiji, written]) {
      const found = read(geoPath(shape, view)).map((points) => {
        const xs = points.map((p) => p.x);
        const ys = points.map((p) => p.y);
        return [Math.min(...xs), Math.max(...ys), Math.max(...xs), Math.min(...ys)];
      });
      expect(found.sort((a, b) => (b[0] as number) - (a[0] as number))).toEqual(cut);
    }
    const flight = {
      type: "LineString",
      coordinates: [
        [170, 0],
        [-170, 10],
      ],
    };
    expect(geoPath(flight, view).split("M").slice(1).sort()).toEqual([
      "0 85L10 80",
      "350 90L360 85",
    ]);
    // On a map with the date line in its middle nothing is cut.
    const pacific = projection("mercator").fit(all(fiji), { width: 100 });
    expect(read(geoPath(fiji, pacific))).toHaveLength(1);
    // And data that was cut at the date line is cut again somewhere else.
    const turned = projection("equirectangular", { center: 150 }).fit([-180, -90, 180, 90], {
      width: 360,
    });
    expect(areaOf(geoPath(box(-60, 0, 20, 10), turned))).toBeCloseTo(800, 6);
    expect(read(geoPath(box(-60, 0, 20, 10), turned))).toHaveLength(2);
  });

  it.each(["equal-earth", "conic"] as const)("bends the new edge of a cut shape on %s", (name) => {
    // Both keep areas, so what is cut in two is as large as when it is whole.
    const whole = projection(name).fit("world", { width: 800 });
    for (const [west, center] of [
      [-60, 150],
      [-100, 100],
      [-60, 125],
    ] as const) {
      const shape = box(west, -50, west + 80, 80);
      const cut = projection(name, { center }).fit("world", { width: 800 });
      expect(read(geoPath(shape, cut))).toHaveLength(2);
      const ratio = areaOf(geoPath(shape, cut)) / areaOf(geoPath(shape, whole));
      expect(ratio, `${center}`).toBeCloseTo(1, 2);
    }
  });

  it("fills the pole, whether the data was cut at the date line or goes round it", () => {
    const coast = Array.from({ length: 36 }, (_, i) => [-175 + i * 10, -70]);
    const uncut = { type: "Polygon", coordinates: [[...coast, coast[0] as number[]]] };
    const cut = {
      type: "Polygon",
      coordinates: [[[-180, -90], [-180, -70], ...coast, [180, -70], [180, -90], [-180, -90]]],
    };
    for (const center of [0, 77]) {
      const map = projection("equirectangular", { center }).fit([-180, -90, 180, 90], {
        width: 360,
      });
      expect(areaOf(geoPath(uncut, map))).toBeCloseTo(360 * 20, 0);
      expect(areaOf(geoPath(cut, map))).toBeCloseTo(360 * 20, 0);
    }
  });

  it("draws 20,000 points in a moment, twice the same", () => {
    // 200 regions of 100 points each: some 20 ms on a desktop.
    const regions = Array.from({ length: 200 }, (_, r): GeoGeometry => {
      const [x, y] = [(r % 20) * 17 - 165, Math.floor(r / 20) * 13 - 55];
      return {
        type: "Polygon",
        coordinates: [
          Array.from({ length: 100 }, (_, i) => {
            const a = (i / 100) * 2 * Math.PI;
            return [x + 7 * Math.cos(a), y + 6 * Math.sin(a)];
          }),
        ],
      };
    });
    const draw = () => {
      const map = projection().fit(all(...regions), { width: 800 });
      return regions.map((shape) => geoPath(shape, map)).join("");
    };
    const first = draw();
    let best = Number.POSITIVE_INFINITY;
    for (let i = 0; i < 6; i++) {
      const start = performance.now();
      expect(draw() === first).toBe(true);
      best = Math.min(best, performance.now() - start);
    }
    expect(first).not.toMatch(/NaN|Infinity|e-/);
    // Reading the whole map again for each region would take seconds.
    expect(best).toBeLessThan(400);
  });
});

describe("geoCenter", () => {
  const view = projection("equirectangular").fit([-180, -90, 180, 90], { width: 360 });

  it("is the middle of the largest part, with that part's size", () => {
    const parts = [box(-100, 0, -90, 5), box(20, 10, 60, 30)].map(
      (b) => b.coordinates as number[][][],
    );
    const center = geoCenter({ type: "MultiPolygon", coordinates: parts }, view);
    expect(center?.x).toBeCloseTo(220, 6);
    expect(center?.y).toBeCloseTo(70, 6);
    expect(center?.width).toBeCloseTo(40, 6);
    expect(center?.height).toBeCloseTo(20, 6);
    expect(center?.room).toBeCloseTo(40, 6);
  });

  it("lies inside a crescent, and beside a hole", () => {
    const crescent = {
      type: "Polygon",
      coordinates: [
        [
          [0, 0],
          [40, 0],
          [40, 5],
          [5, 5],
          [5, 35],
          [40, 35],
          [40, 40],
          [0, 40],
        ],
      ],
    };
    const inside = geoCenter(crescent, view);
    expect(inside?.x).toBeGreaterThan(180);
    expect(inside?.x).toBeLessThan(185);
    // It is 40 wide as a whole, but a name has only its back to stand on.
    expect(inside?.width).toBeCloseTo(40, 6);
    expect(inside?.room).toBeCloseTo(5, 6);
    const ring = [box(0, 0, 40, 40), box(5, 5, 35, 35)].flatMap(
      (b) => b.coordinates as number[][][],
    );
    const beside = geoCenter({ type: "Polygon", coordinates: ring }, view)?.x as number;
    expect(beside < 185 || beside > 215).toBe(true);
  });

  it("leaves a hole's other half on the far side of the map alone", () => {
    const rings = [box(-60, 0, 40, 40), box(-50, 5, 30, 35)].flatMap(
      (b) => b.coordinates as number[][][],
    );
    const cut = projection("equirectangular", { center: 150 }).fit([-180, -90, 180, 90], {
      width: 360,
    });
    // The larger piece runs from 0 to 70 and is hollow up to 60. The hole goes on at 340.
    const center = geoCenter({ type: "Polygon", coordinates: rings }, cut);
    expect(center).toMatchObject({ x: expect.closeTo(65, 6), room: expect.closeTo(10, 6) });
  });

  it("finds an area too small to draw, and nothing where there is none", () => {
    const tiny = geoCenter(box(14.4, 35.8, 14.4001, 35.8001), view);
    expect(tiny?.x).toBeCloseTo(194.4, 3);
    expect(tiny?.width).toBeLessThan(0.001);
    const flat = geoCenter(
      {
        type: "Polygon",
        coordinates: [
          [
            [3, 3],
            [3, 3],
            [3, 3],
          ],
        ],
      },
      view,
    );
    expect(flat).toEqual({ x: 183, y: 87, width: 0, height: 0, room: 0 });
    expect(geoCenter(null, view)).toBeNull();
    expect(
      geoCenter(
        {
          type: "LineString",
          coordinates: [
            [0, 0],
            [1, 1],
          ],
        },
        view,
      ),
    ).toBeNull();
  });
});
