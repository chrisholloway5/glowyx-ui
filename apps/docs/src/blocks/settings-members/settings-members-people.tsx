"use client";

import { cn } from "cn";
import {
  type DataColumn,
  DataTable,
  DataTableBulkBar,
  DataTableFilters,
  DataTablePagination,
  DataTableSearch,
  DataTableToolbar,
  SelectionBarAction,
  type TableFeature,
  useDataTable,
} from "glowyx-ui";
import { BanIcon, ChevronRightIcon, UserMinusIcon, UserPenIcon } from "lucide-react";
import { type ReactNode, useEffect, useMemo } from "react";
import type { Member, tableLabels } from "./settings-members-data";
import { type MembersPaging, queryOf, type useMembers, usePage } from "./settings-members-pages";
import {
  LastActive,
  PersonCell,
  PersonMenu,
  RoleCell,
  SecondStep,
  usePeople,
} from "./settings-members-person";
import { manages, rolesFor, whyNoRemoval, whyNoRole } from "./settings-members-rules";

// By the width of the section: with less room a row is a person and their role, and opens everything else.
const wide = "hidden @2xl/members:table-cell";
const places: Record<string, string> = {
  name: "@2xl/members:min-w-50",
  role: `${wide} min-w-44`,
  twoFactor: wide,
  lastActiveAt: "hidden @min-[44rem]/members:table-cell",
};

/** Hides columns by the width, and says whose row it is, for the focus. */
const feature: TableFeature<Member> = {
  id: "members",
  headProps: ({ id }) => ({ className: places[id] }),
  cellProps: (_, { column }) => ({ className: places[column.id] }),
  rowProps: (entry) => ({ "data-member": entry.kind === "row" ? entry.id : undefined }) as object,
};

interface PeopleTableProps {
  words: typeof tableLabels;
  paging: MembersPaging | null;
  pages: Pick<ReturnType<typeof useMembers>, "version" | "learn" | "clock">;
  /** The ids of those the page brought along. */
  first: readonly string[];
  total: number;
  pageSize: number;
  loading: boolean;
  error: ReactNode;
  onRetry: (() => void) | undefined;
  /** What was done last, or how many there are. */
  children: ReactNode;
}

export function PeopleTable({
  words,
  paging,
  pages,
  first,
  total,
  pageSize,
  loading,
  error,
  onRetry,
  children,
}: PeopleTableProps) {
  const people = usePeople();
  const { me, members, owners, roles, labels, locale } = people;
  const look = { me, owners, roles };
  const canManage = manages(look);
  const hidesSecondStep =
    members.length > 0 && members.every(({ twoFactor }) => twoFactor === undefined);

  const columns = useMemo<DataColumn<Member>[]>(
    () => [
      {
        id: "name",
        header: labels.person,
        rowHeader: true,
        sortable: true,
        hideable: false,
        cell: (person) => <PersonCell person={person} />,
      },
      // Not drawn: the first cell shows it. The search and the filter need them.
      { id: "email", header: labels.person },
      {
        id: "status",
        header: labels.state,
        filter: {
          kind: "choice",
          options: [
            { value: "active", label: labels.active },
            { value: "suspended", label: labels.suspended },
          ],
        },
      },
      {
        id: "role",
        header: labels.role,
        sortable: (a, b) => {
          const at = ({ role }: Member) => roles.findIndex(({ id }) => id === role);
          return at(a) - at(b);
        },
        searchable: false,
        filter: {
          kind: "choice",
          options: roles.map(({ id, name }) => ({ value: id, label: name })),
        },
        cell: (person) => <RoleCell person={person} />,
      },
      ...(hidesSecondStep
        ? []
        : [
            {
              id: "twoFactor",
              header: labels.secondStep,
              value: ({ twoFactor }) => (twoFactor === undefined ? "" : twoFactor ? "on" : "off"),
              searchable: false,
              filter: {
                kind: "choice",
                options: [
                  { value: "on", label: labels.secondStepOn },
                  { value: "off", label: labels.secondStepOff },
                ],
              },
              cell: ({ twoFactor }) => twoFactor !== undefined && <SecondStep isOn={twoFactor} />,
            } satisfies DataColumn<Member>,
          ]),
      {
        id: "lastActiveAt",
        header: labels.lastActive,
        value: ({ lastActiveAt }) => (lastActiveAt ? new Date(lastActiveAt) : null),
        sortable: true,
        searchable: false,
        cell: ({ lastActiveAt }) => <LastActive at={lastActiveAt} />,
      },
    ],
    [labels, roles, hidesSecondStep],
  );

  const isPaged = paging !== null;
  const page = usePage({ paging, pageSize, first, total, ...pages });
  const byId = useMemo(() => new Map(members.map((one) => [one.id, one])), [members]);
  const rows = useMemo(
    () => (isPaged ? page.ids.flatMap((id) => byId.get(id) ?? []) : members),
    [isPaged, page.ids, byId, members],
  );

  const table = useDataTable({
    ...(isPaged && { mode: "server", rowCount: page.matching }),
    rows,
    columns,
    getRowId: ({ id }) => id,
    selectionMode: canManage ? "multiple" : "none",
    isRowSelectable: (person) =>
      person.id !== me?.id &&
      (whyNoRole(person, look) === null || whyNoRemoval(person, look) === null),
    defaultState: { pageSize, hidden: ["email", "status"] },
    locale,
  });

  const { state, toggleRow } = table;
  const { show } = page;
  useEffect(() => {
    if (isPaged) show(queryOf(state));
  }, [isPaged, show, state]);
  // On another page the table can't know that somebody has gone, and would still count them as selected.
  useEffect(() => {
    const gone = state.selected.filter((id) => !byId.has(id));
    if (gone.length > 0) toggleRow(gone, false);
  }, [state.selected, byId, toggleRow]);

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <DataTableToolbar>
        <DataTableSearch
          table={table}
          label={labels.search}
          clearLabel={words.search.clear}
          loadingLabel={words.search.loading}
        />
        <DataTableFilters
          table={table}
          columns={hidesSecondStep ? ["role", "status"] : ["role", "twoFactor", "status"]}
          labels={words.filters}
          locale={locale}
          className="flex-1"
        />
      </DataTableToolbar>
      {children}
      <DataTable
        table={table}
        label={labels.members}
        features={[feature]}
        labels={words.table}
        locale={locale}
        noMatches={labels.noMatches}
        loading={loading || page.isLoading}
        error={error || (page.hasFailed && labels.notLoaded)}
        onRetry={page.hasFailed ? page.retry : onRetry}
        rowTone={({ id }) => (people.problems[id] ? "error" : "default")}
        onRowAction={({ id }) => people.open(id)}
        rowActions={(person) => (
          <>
            <span className="hidden @2xl/members:block">
              <PersonMenu person={person} />
            </span>
            <ChevronRightIcon
              aria-hidden="true"
              className="size-4 text-muted-foreground @2xl/members:hidden rtl:rotate-180"
            />
          </>
        )}
        className={cn(
          canManage &&
            "@max-2xl/members:[&_[data-select]]:hidden @max-2xl/members:[&_thead_th:first-child]:hidden",
        )}
      />
      {canManage && (
        <DataTableBulkBar
          table={table}
          label={words.bulk.name}
          labels={words.bulk}
          locale={locale}
          clearAfter
          // The ids of those on other pages aren't here, and it goes by ids.
          showSelectAll={!isPaged}
        >
          {({ ids }) => (
            <>
              <SelectionBarAction
                icon={<UserMinusIcon />}
                variant="destructive"
                onClick={() => people.remove(ids)}
              >
                {labels.remove}
              </SelectionBarAction>
              <SelectionBarAction icon={<BanIcon />} onClick={() => people.suspend(ids, true)}>
                {labels.suspend}
              </SelectionBarAction>
              {[...rolesFor(look)].reverse().map(({ id, name }) => (
                <SelectionBarAction
                  key={id}
                  icon={<UserPenIcon />}
                  onClick={() => people.setRole(ids, id)}
                >
                  {labels.makeAll(name)}
                </SelectionBarAction>
              ))}
            </>
          )}
        </DataTableBulkBar>
      )}
      {total > pageSize && (
        <DataTablePagination
          table={table}
          label={words.pages.name}
          labels={words.pages}
          locale={locale}
        />
      )}
    </div>
  );
}
