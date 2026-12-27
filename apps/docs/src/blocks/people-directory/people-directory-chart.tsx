"use client";

import { OrgChart, OrgChartNode, safeUrl } from "glowyx-ui";
import { type ReactElement, useMemo } from "react";
import type { DirectoryGroup, DirectoryPerson, labels as ourLabels } from "./people-directory-data";

export interface DirectoryChartProps {
  people: readonly DirectoryPerson[];
  teams: readonly DirectoryGroup[];
  labels: typeof ourLabels;
  /** More people than this, and only the teams show at first. */
  large: number;
  renderLink?: ((link: { href: string }) => ReactElement) | undefined;
}

/** Whether somebody comes back to themselves on the way up. */
function isInCircle(person: DirectoryPerson, all: ReadonlyMap<string, DirectoryPerson>) {
  const met = new Set<string>();
  let boss = all.get(person.manager ?? "");
  while (boss && !met.has(boss.id)) {
    if (boss.id === person.id) return true;
    met.add(boss.id);
    boss = all.get(boss.manager ?? "");
  }
  return false;
}

/** The teams, each with its people under those they report to. In a file of its own, since it weighs something. */
export function DirectoryChart({ people, teams, labels, large, renderLink }: DirectoryChartProps) {
  const nodes = useMemo(() => {
    const all = new Map(people.map((person) => [person.id, person]));
    // One that isn't among `teams` stands here by its id, or its people would be nowhere.
    const known = new Map(teams.map((one) => [one.id, one.label]));
    const own = new Set(people.map((person) => person.team));
    const roots = [...known.keys(), ...[...own].filter((one) => !known.has(one))]
      .filter((one) => own.has(one))
      .map((one) => ({
        ...{ id: `team:${one}`, label: known.get(one) ?? one },
        ...{ parent: null, person: null },
      }));
    return [
      ...roots,
      ...[...all.values()].map((person) => {
        const boss = all.get(person.manager ?? "");
        const isBelow = boss?.team === person.team && !isInCircle(person, all);
        return {
          id: person.id,
          label: person.name,
          parent: isBelow ? boss.id : `team:${person.team}`,
          person,
        };
      }),
    ];
  }, [people, teams]);
  const isLarge = people.length > large;
  return (
    <OrgChart
      key={isLarge ? "large" : "small"}
      label={labels.chart}
      nodes={nodes}
      getId={(node) => node.id}
      getParentId={(node) => node.parent}
      getLabel={(node) => node.label}
      {...(isLarge ? { defaultOpenDepth: 1 } : { defaultExpanded: true as const })}
      layout="list"
      labels={{ team: labels.under, empty: labels.nobody }}
    >
      {({ person }) => {
        if (!person) return <OrgChartNode media={null} />;
        const to = safeUrl(person.href)?.href;
        return (
          <OrgChartNode
            src={person.picture}
            href={to}
            linkRender={to ? renderLink?.({ href: to }) : undefined}
            description={
              <>
                <bdi>{person.role}</bdi>
                {person.today && <> · {labels.today[person.today]}</>}
              </>
            }
          />
        );
      }}
    </OrgChart>
  );
}
