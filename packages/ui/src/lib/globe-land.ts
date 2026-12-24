/** A point on a ball of radius 1 round 0: `x` to the right, `y` up to the north, `z` towards the viewer. */
export interface GlobePoint {
  x: number;
  y: number;
  z: number;
}

/** How many points the spiral has, some 1.7° apart. The bits below fit this number alone. */
export const GLOBE_POINTS = 14_000;

const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

/**
 * Point `index` of `GLOBE_POINTS` on an even spiral over the globe from the north pole to the south one. The place at
 * latitude 0 and longitude 0 faces the viewer, and the east is on the right.
 */
export function globePoint(index: number): GlobePoint {
  const y = 1 - (2 * index + 1) / GLOBE_POINTS;
  const around = Math.sqrt(1 - y * y);
  const longitude = index * GOLDEN_ANGLE;
  return { x: around * Math.sin(longitude), y, z: around * Math.cos(longitude) };
}

/**
 * One bit for each point of the spiral, set where there is land. It says nothing about countries. Written by
 * scripts/globe-land/write.ts from Natural Earth's public-domain coastlines.
 */
// biome-ignore format: one text
const LAND = "AAAAAAAAABICQkJICAgJISsgJAQEhJAREHJCBkrIABgaAAdg7MAMnJEjM3MkZszMlZh5EvN25tvce5tve+1t7v2dt7329v/+ytvf/zt/f+3t/f+dtfv/dv7+ytv5eytr/+2t/P2Vt/P3Vtbu21v5eytn5++svJ2Vl/J3VmbOzUm5OysrZ+akzJyR03N3Un7OzemZOSM/5+bk7JyZ0zNzYn7Ozem5OSG35+bk/Jybm3Nzcm7Pzen5OTU35+bk3Jya03Nzem7Ozcm5OTU35+b0nJyam3Nzek7Ozek5OTW35+bUnJya23Nzak7Ozak5OTUn52bUnJya03Nzak7Ozag5OTUj5+bUnJyZUXNyYkbGyeg5PTWj5mTknJ6RUXNyYkbFyIg5NTen5uTEnJqTk3N6Yk7FyIk5NSMn5uTUnJqREzNqQk7EyIk5NSMm5+SEnIoREzNqSk7OyIk5NSMnZuSEnJwRUzNqQkbPyCkZOSOmZsSEjJ4RUzN6QkzNiAkZPSOmZvSEjJoRUzJqQkzNqCkZNSGmZNSEnJoTUzJqQkzJ6CkZNSemZNSUnJpSU3JqSkzJqSk5NSem5BSUmJJTU3JKSkzJKSk5Naek5JSUmJJTUnJKSknJKSkxNaek5BSUmpJSUjJKSknJKSkxJaek5BSUkpJSUiJKSknBKSk1BaekwJSUkoJSUipKSknBKSklBaWk4JSUkoJSUipqSkmBKSklBaWk0NSUkgJSUmoqSEmBKSklBaSmUJCQkgJTUmoqSE2BISElBaSkUBCQkgpDQmoKSE2hISk1BYSkUBCQmgJDQmoKSEmhISA1BYSkVBCQmsJCQGoKCEmhISA1BYSgFBAQmkJCQGoICEUhISA0hYWglBAQikJCQGoKCEUhISAUhYWglBAQikJCQAoKCEEpISAEhYSAFBAQikJCQAgoCEEpoSAkhYSAlFQQgkpCQEgoCAEpoSAUlYSAkFAQAkpCQUgoCAUpqSAElIWClFAQCkpCQQgoCgUhqSAElISCEFAQAkpCQQgoCgUpqSAElISCEFAQAkpCQQAoCAUlqCAAlKSiAlAQAgpCQQAoCEUFqCAAFKSCAlAQiApQQQAoCEUFoCAAFKCCAlAQiApQQQAoCEUFoCAQFaCCAFAUigpQQSAqAAUFoCAQFaCCAFQAigpAQSAqAAUFoCAUFaCCQlQACgpAQSAqQkUFoAAUFaCCQlQAiopAASEqQkXFoIAUFKGCQlQAiopAASEqQgXFoIAUFKECQlAACopBASEoQAXFoIAUFIECQlBACopBATkoAAXEoIAUFKECQlAACopRASkoAgXEqIAUFKECQlAACghRASkoAAXEoAAUFIECQlAACghBASkoAAXEoAAUFIACUlAACghBASgoAAWEoAAUFIICUlAACghBASgoAkWkoAAUEIIiUFAACghBASgoAEWgoAAUEIKiUFAEikhBASgqAEWhoAAUEYIiUFAEikJBASgiAEWhoAgUkYIiUFQEikJBASgiAEWgqAgUlYAiUEQEikJBESgiAEWgiAgUhYAiUEQAikARESgqAEWgiAgUhSIiUEQEikARESgKQUWgiAgUgSIiUBSEikARESgKRUWgiAgVgSIiUBSEikARESgCRUSgKAgVgSIiUBSEikARECoCRUSgKAgVgSIgUASOiEARECoCRUCgCAgRgSIgUASKiEARECoCRUCgCBgRgSIgVASKgEARECICRUCgCBgRgSIgVASKgEARMCICRUCgCBABgSIgRASKgEARMAICRUCACBABgQIgBASKgEARIAICBUCICBQBgQJgBAQKgAABIAICBUAIABQAAQJAAAQIgAAAIAACBIAAABAAAQBAAAQIgAAAIAACBIAACBAAAQBAIAQIAAEAIBACAIAAABAAAABAIAAAAAEAIAAAAIAAAAAAAgBAAAAAAIEAAAACAIAAAAAAAgAAAAQAAAEAAAAAAIAAAAAAAgEAAAAAAAEAAAAEAgAAAAAAAgAAAAgEAAAAAAAEAAAAAAAAAgAAAAgAAAAAAAAEAAAAEAAAAgAAAAgAAAAAAAAEAAAAEAAAAAAAAAgAAAAAAAAAAAAAEAAAAAAAAAgAAAAAAAAAAAAAEAAAAAAAAAgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAEAAAAAQAgIASAlIAQElIiQkpASQkpGSUlpOSUlJzS0lJ6Sktr6Sktvael9fSentbzU35+z+/5+T2/7+f1/L7f3/Pzen7/z+///f///////w==";

let dots: readonly GlobePoint[] | undefined;

/**
 * The points of an even spiral over the globe that lie on land, some 4,000, from north to south. Worked out at the first
 * call and kept, so it is the same list each time.
 */
export function landDots(): readonly GlobePoint[] {
  if (dots) return dots;
  const bytes = atob(LAND);
  const found: GlobePoint[] = [];
  for (let i = 0; i < GLOBE_POINTS; i++) {
    if ((bytes.charCodeAt(i >> 3) >> (i & 7)) & 1) found.push(globePoint(i));
  }
  dots = found;
  return dots;
}
