/*
 * Which lane each change of a history stands in, and which lines run through its row. No React in here, so a server can
 * work it out, too.
 */

/** What the lanes need to know of a change. */
export interface CommitNode {
  id: string;
  /** The ids of the changes it was made on: two or more for a merge, none for the first one. */
  parents: readonly string[];
}

/** One piece of a line, inside one row. */
export interface CommitLink {
  /** The lane where the piece begins, counted from 0. */
  from: number;
  /** The lane where it ends. */
  to: number;
  /** From the row's top edge to its bottom one, from the top edge to the change's dot, or from the dot to the bottom. */
  part: "through" | "in" | "out";
  /** Whether it belongs to a lane past the last one, and so shares that with others. */
  shared: boolean;
}

/** The row of one change. */
export interface CommitLane {
  /** The lane of its dot, counted from 0. */
  lane: number;
  /** Whether that lane is one past the last, drawn in the last one's place. */
  shared: boolean;
  links: CommitLink[];
}

export interface CommitLanesOptions {
  /** The most lanes there are. All further ones share the last. Default no limit. */
  maxLanes?: number | undefined;
}

/**
 * Gives each change of a list, the newest first, a lane and the pieces of line in its row. It goes through the list once
 * from the top and never looks ahead, so older changes that join at the end move nothing.
 */
export function commitLanes(
  commits: readonly CommitNode[],
  { maxLanes = Number.POSITIVE_INFINITY }: CommitLanesOptions = {},
): CommitLane[] {
  const last = Number.isNaN(maxLanes)
    ? Number.POSITIVE_INFINITY
    : Math.max(0, Math.floor(maxLanes) - 1);
  /** The change that each lane leads to, and null for a free lane. */
  const lanes: (string | null)[] = [];
  /** The same the other way round: the lanes that lead to a change. */
  const leading = new Map<string, number[]>();
  const above = new Set<string>();

  const freeLane = () => {
    const free = lanes.indexOf(null);
    return free < 0 ? lanes.length : free;
  };
  const lead = (lane: number, id: string) => {
    lanes[lane] = id;
    leading.set(id, [...(leading.get(id) ?? []), lane]);
  };

  return commits.map(({ id, parents }) => {
    const links: CommitLink[] = [];
    const drawn = new Set<string>();
    /** `own` is the lane that the line is about: the one that it doesn't leave. */
    const draw = (part: CommitLink["part"], from: number, to: number, own: number) => {
      const link = {
        from: Math.min(from, last),
        to: Math.min(to, last),
        part,
        shared: own > last,
      };
      // Many lanes in one place are one line.
      const key = link.shared ? `${part} ${link.from} ${link.to}` : "";
      if (drawn.has(key)) return;
      if (key) drawn.add(key);
      links.push(link);
    };

    const ends = (leading.get(id) ?? []).sort((a, b) => a - b);
    leading.delete(id);
    const lane = ends[0] ?? freeLane();
    for (const end of ends) lanes[end] = null;
    lanes.forEach((next, l) => {
      if (next !== null) draw("through", l, l, l);
    });
    for (const end of ends) draw("in", end, lane, end);

    above.add(id);
    // A line can't lead upwards, to a change that stands above in a list in the wrong order.
    const next = [...new Set(parents)].filter((parent) => !above.has(parent));
    next.forEach((parent, i) => {
      // The first parent keeps the lane, and a further one takes a lane that leads to it already.
      const known = i === 0 ? undefined : leading.get(parent)?.[0];
      const to = i === 0 ? lane : (known ?? freeLane());
      if (known === undefined) lead(to, parent);
      draw("out", lane, to, to);
    });
    while (lanes.length > 0 && lanes.at(-1) === null) lanes.pop();
    return { lane: Math.min(lane, last), shared: lane > last, links };
  });
}
