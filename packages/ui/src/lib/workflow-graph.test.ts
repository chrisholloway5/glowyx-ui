import { describe, expect, it } from "vitest";
import {
  arrangeWorkflow,
  edgePath,
  nearestStep,
  type WorkflowBox,
  type WorkflowState,
  type WorkflowStep,
} from "./workflow-graph.js";

const size = { width: 240, height: 90 };

/** "a>b b>c" and the names of steps that nothing joins. */
function read(joints: string, loose = ""): WorkflowState {
  const edges = joints
    .split(" ")
    .filter(Boolean)
    .map((joint) => {
      const [source = "", target = ""] = joint.split(">");
      return { id: joint, source, target };
    });
  const ids = new Set([
    ...edges.flatMap((edge) => [edge.source, edge.target]),
    ...loose.split(" ").filter(Boolean),
  ]);
  // Crooked, but the same each time.
  return {
    nodes: [...ids].map((id, i) => ({
      id,
      x: 503 + ((i * 137) % 400),
      y: -211 + ((i * 89) % 350),
    })),
    edges,
  };
}

function frame(nodes: readonly WorkflowStep[]) {
  const left = Math.min(...nodes.map((node) => node.x));
  const top = Math.min(...nodes.map((node) => node.y));
  const right = Math.max(...nodes.map((node) => node.x + size.width));
  const bottom = Math.max(...nodes.map((node) => node.y + size.height));
  return { left, top, right, bottom, x: (left + right) / 2, y: (top + bottom) / 2 };
}

const at = (nodes: readonly WorkflowStep[], id: string) => {
  const found = nodes.find((node) => node.id === id);
  if (!found) throw new Error(`No step ${id}`);
  return found;
};

const mail = "mail>sort sort>reply sort>ask ask>reply reply>file";

describe("arrangeWorkflow", () => {
  it("puts each step after those that lead to it, in every direction", () => {
    const flow = read(mail);
    const right = arrangeWorkflow(flow, { sizes: size });
    const left = arrangeWorkflow(flow, { sizes: size, direction: "left" });
    const down = arrangeWorkflow(flow, { sizes: size, direction: "down" });
    for (const { source, target } of flow.edges) {
      expect(at(right, target).x).toBeGreaterThanOrEqual(at(right, source).x + size.width + 48);
      expect(at(left, target).x).toBeLessThanOrEqual(at(left, source).x - size.width - 48);
      expect(at(down, target).y).toBeGreaterThanOrEqual(at(down, source).y + size.height + 48);
    }
  });

  it("keeps the middle of the drawing, and changes nothing the second time", () => {
    const flow = read(mail, "note");
    const once = arrangeWorkflow(flow, { sizes: size });
    const [before, after] = [frame(flow.nodes), frame(once)];
    expect(Math.abs(after.x - before.x)).toBeLessThanOrEqual(8);
    expect(Math.abs(after.y - before.y)).toBeLessThanOrEqual(8);
    const twice = arrangeWorkflow({ ...flow, nodes: once }, { sizes: size });
    twice.forEach((node, i) => {
      expect(node).toBe(once[i]);
    });
  });

  it("sets every step on the grid, with the whole gap between two that are no multiple of it", () => {
    const flow = read("a>b a>c a>d", "e f");
    const placed = arrangeWorkflow(flow, { sizes: { width: 233, height: 71 }, gap: 40, grid: 20 });
    for (const node of placed) {
      expect(Math.abs(node.x % 20)).toBe(0);
      expect(Math.abs(node.y % 20)).toBe(0);
      for (const other of placed) {
        if (other === node) continue;
        const beside = Math.abs(node.x - other.x) >= 233 + 40;
        expect(beside || Math.abs(node.y - other.y) >= 71 + 40).toBe(true);
      }
    }
  });

  it("puts steps that nothing joins below the rest", () => {
    const flow = read(mail, "note idea draft");
    for (const direction of ["right", "left", "down"] as const) {
      const placed = arrangeWorkflow(flow, { sizes: size, direction });
      const lowest = Math.max(
        ...["mail", "sort", "reply", "ask", "file"].map((id) => at(placed, id).y),
      );
      for (const id of ["note", "idea", "draft"]) {
        expect(at(placed, id).y).toBeGreaterThanOrEqual(lowest + size.height + 48);
      }
    }
  });

  it("takes each step's own size, and a usual one where it isn't known", () => {
    const flow = read("a>b a>c");
    const placed = arrangeWorkflow(flow, {
      sizes: (node) => (node.id === "b" ? { width: 240, height: 400 } : undefined),
    });
    expect(Math.abs(at(placed, "c").y - at(placed, "b").y)).toBeGreaterThanOrEqual(96 + 48);
    const [upper, lower] = [at(placed, "b"), at(placed, "c")].sort((a, b) => a.y - b.y);
    const height = upper?.id === "b" ? 400 : 96;
    expect((lower?.y ?? 0) - (upper?.y ?? 0)).toBeGreaterThanOrEqual(height + 48);
  });

  it("survives a loop, a joint to itself, a missing step and no steps", () => {
    const flow = read("a>b b>c c>a b>b a>gone");
    const nodes = flow.nodes.filter((node) => node.id !== "gone");
    const placed = arrangeWorkflow({ nodes, edges: flow.edges }, { sizes: size });
    expect(placed.map((node) => node.id)).toEqual(["a", "b", "c"]);
    expect(placed.every((node) => Number.isFinite(node.x) && Number.isFinite(node.y))).toBe(true);
    expect(arrangeWorkflow({ nodes: [], edges: [] })).toEqual([]);
  });

  it("takes in a step without a place yet, and keeps the data", () => {
    const placed = arrangeWorkflow({
      nodes: [
        { id: "a", x: 0, y: 0, data: { name: "Read the mail" } },
        { id: "b", x: Number.NaN, y: Number.NaN, data: { name: "Reply" } },
      ],
      edges: [{ source: "a", target: "b" }],
    });
    expect(placed.map((node) => node.data.name)).toEqual(["Read the mail", "Reply"]);
    expect(at(placed, "b").x).toBeGreaterThan(at(placed, "a").x);
  });

  it("places 300 steps in a moment", () => {
    const joints = Array.from({ length: 299 }, (_, i) => `s${Math.floor(i / 2)}>s${i + 1}`);
    const flow = read(joints.join(" "));
    let least = Infinity;
    for (let round = 0; round < 3; round++) {
      const start = performance.now();
      arrangeWorkflow(flow, { sizes: size });
      least = Math.min(least, performance.now() - start);
    }
    // 20 ms on a quiet machine.
    expect(least).toBeLessThan(200);
  });
});

/** Points along a path of M, L, Q and C, close enough to see whether it goes through something. */
function along(d: string) {
  const points: { x: number; y: number }[] = [];
  let [x, y] = [0, 0];
  for (const [, command = "", rest = ""] of d.matchAll(/([MLQC])([^MLQC]*)/g)) {
    const n = rest.trim().split(/\s+/).map(Number);
    const all = [x, y, ...n];
    const ends: [number, number][] = [];
    for (let i = 0; i < all.length; i += 2) ends.push([all[i] ?? 0, all[i + 1] ?? 0]);
    if (command !== "M") {
      for (let part = 0; part <= 50; part++) {
        const t = part / 50;
        let level = ends;
        while (level.length > 1) {
          level = level.slice(1).map(([bx, by], i) => {
            const [ax, ay] = level[i] as [number, number];
            return [ax + (bx - ax) * t, ay + (by - ay) * t];
          });
        }
        const [px, py] = level[0] as [number, number];
        points.push({ x: px, y: py });
      }
    }
    [x, y] = n.slice(-2) as [number, number];
  }
  return points;
}

const inside = (box: WorkflowBox) => (point: { x: number; y: number }) =>
  point.x > box.x + 0.5 &&
  point.x < box.x + box.width - 0.5 &&
  point.y > box.y + 0.5 &&
  point.y < box.y + box.height - 0.5;

const portOf = (box: WorkflowBox, side: "left" | "right" | "top" | "bottom") => ({
  x: side === "left" ? box.x : side === "right" ? box.x + box.width : box.x + box.width / 2,
  y: side === "top" ? box.y : side === "bottom" ? box.y + box.height : box.y + box.height / 2,
});

describe("edgePath", () => {
  it("is one curve from port to port when it leads on, with its label in the middle", () => {
    const path = edgePath({ x: 0, y: 0 }, { x: 200, y: 100 });
    expect(path).toEqual({ d: "M0 0C100 0 100 100 200 100", label: { x: 100, y: 50 } });
  });

  it("goes round both steps whichever sides it joins and wherever they stand", () => {
    const sides = ["left", "right", "top", "bottom"] as const;
    const fromBox = { x: 0, y: 0, width: 240, height: 90 };
    const places = [
      [-400, 0],
      [-300, 160],
      [20, 170],
      [0, -180],
      [330, 10],
      [300, -150],
    ] as const;
    for (const [x, y] of places) {
      const toBox = { x, y, width: 200, height: 120 };
      for (const fromSide of sides) {
        for (const toSide of sides) {
          const from = portOf(fromBox, fromSide);
          const to = portOf(toBox, toSide);
          const points = along(edgePath(from, to, { fromSide, toSide, fromBox, toBox }).d);
          const where = `${fromSide} to ${toSide} at ${x} ${y}`;
          expect(points[0], where).toEqual(from);
          expect(points.at(-1)?.x, where).toBeCloseTo(to.x, 0);
          expect(points.some(inside(fromBox)), `${where}: through the first`).toBe(false);
          expect(points.some(inside(toBox)), `${where}: through the second`).toBe(false);
        }
      }
    }
  });

  it("goes round steps of the usual size when it isn't told theirs", () => {
    const from = { x: 240, y: 48 };
    const to = { x: -300, y: 48 };
    const points = along(edgePath(from, to).d);
    expect(points.some(inside({ x: 0, y: 0, width: 240, height: 96 }))).toBe(false);
    expect(points.some(inside({ x: -300, y: 0, width: 240, height: 96 }))).toBe(false);
  });

  it("puts the label of a way round on its longest straight part", () => {
    const fromBox = { x: 0, y: 0, width: 240, height: 90 };
    const toBox = { x: -400, y: 0, width: 240, height: 90 };
    const { label } = edgePath(portOf(fromBox, "right"), portOf(toBox, "left"), { fromBox, toBox });
    expect(label.x).toBe(-80);
    expect([-24, 114]).toContain(label.y);
  });

  it("writes finite numbers for ports on one spot", () => {
    expect(edgePath({ x: 5, y: 5 }, { x: 5, y: 5 }).d).not.toMatch(/NaN|Infinity/);
  });
});

describe("nearestStep", () => {
  const nodes = [
    { id: "here", x: 0, y: 0 },
    { id: "beside", x: 300, y: 40 },
    { id: "close but askew", x: 200, y: 180 },
    { id: "below", x: 20, y: 150 },
    { id: "behind", x: -300, y: 0 },
  ];

  it("takes the neighbour in line before one that is nearer but askew", () => {
    expect(nearestStep(nodes, "here", "right")?.id).toBe("beside");
    expect(nearestStep(nodes, "here", "down")?.id).toBe("below");
    expect(nearestStep(nodes, "here", "left")?.id).toBe("behind");
  });

  it("never leads to a step behind, nor to one outside the cone", () => {
    expect(nearestStep(nodes, "here", "up")).toBeNull();
    expect(nearestStep(nodes, "behind", "left")).toBeNull();
    expect(
      nearestStep([nodes[0] as WorkflowStep, { id: "low", x: 50, y: 200 }], "here", "right"),
    ).toBeNull();
    expect(nearestStep(nodes, "gone", "right")).toBeNull();
  });

  it("measures from middle to middle when it knows the sizes", () => {
    const tall = [
      { id: "here", x: 0, y: 200 },
      { id: "tall", x: 300, y: 0 },
      { id: "low", x: 300, y: 340 },
    ];
    const sizes = (node: WorkflowStep) => ({ width: 240, height: node.id === "tall" ? 480 : 80 });
    expect(nearestStep(tall, "here", "right")?.id).toBe("low");
    expect(nearestStep(tall, "here", "right", { sizes })?.id).toBe("tall");
  });
});
