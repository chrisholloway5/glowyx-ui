"use client";

import { Field as BaseField } from "@base-ui/react/field";
import { cn } from "cn";
import { MoreHorizontalIcon, PlusIcon, TriangleAlertIcon, XIcon } from "lucide-react";
import {
  createContext,
  Fragment,
  forwardRef,
  memo,
  type ReactElement,
  type ReactNode,
  type Ref,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPartContext } from "../../hooks/part-context.js";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useFormReset, useResetValue } from "../../hooks/use-form-reset.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import {
  addToQuery,
  copyInQuery,
  findInQuery,
  groupInQuery,
  isQueryGroup,
  moveInQuery,
  newQueryRule,
  type QueryItem,
  queryIds,
  queryPlaces,
  queryRuleWithField,
  queryRuleWithOperator,
  removeFromQuery,
  replaceInQuery,
  ungroupInQuery,
  withoutValue,
} from "../../lib/query-builder-tree.js";
import {
  isConditionComplete,
  operatorsFor,
  type QueryCondition,
  type QueryField,
  type QueryNode,
  type QueryWords,
  queryToText,
} from "../../lib/query-conditions.js";
import { Button } from "./button.js";
import { Input } from "./input.js";
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from "./menu.js";
import { NativeSelect, NativeSelectOption } from "./native-select.js";
import { NumberField } from "./number-field.js";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./select.js";
import { TagsInput } from "./tags-input.js";

/** The words that it writes itself. Those of the operators and of the sentence are in `words`. */
export interface QueryBuilderLabels {
  /** What a group asks of its rules. Default `"All of these"`. */
  all: string;
  /** Default `"Any of these"`. */
  any: string;
  /** Default `"None of these"`. */
  none: string;
  /** Default `"Not all of these"`. */
  notAll: string;
  /** Names a group for screen readers. Default `"Group 2, any of these, 3 rules"`. */
  group: (number: number, word: string, rules: number) => string;
  /** Names the word of a group. Default `"Rules of group 2"`. */
  word: (group: number) => string;
  /** Default `"Field of rule 2"`. */
  field: (rule: number) => string;
  /** Default `"Operator of rule 2"`. */
  operator: (rule: number) => string;
  /** Default `"Value of rule 2"`. */
  value: (rule: number) => string;
  /** The two ends of a range. Default `"Lowest value of rule 2"`. */
  from: (rule: number) => string;
  /** Default `"Highest value of rule 2"`. */
  to: (rule: number) => string;
  /** Stands between the two ends. Default `"and"`. */
  and: string;
  /** Stands in a list while nothing is chosen. Default `"Choose"`. */
  choose: string;
  yes: string;
  no: string;
  /** Default `"Add rule"`. */
  addRule: string;
  /** Default `"Add group"`. */
  addGroup: string;
  /** Default `"Remove rule 2"`. */
  remove: (rule: number) => string;
  /** Default `"Remove group 2"`. */
  removeGroup: (group: number) => string;
  /** Default `"More for rule 2"`. */
  more: (rule: number) => string;
  /** Default `"More for group 2"`. */
  moreGroup: (group: number) => string;
  /** Default `"Duplicate"`. */
  copy: string;
  /** Default `"Put into a group"`. */
  wrap: string;
  /** Default `"Ungroup"`. */
  unwrap: string;
  /** Default `"Move up"`. */
  up: string;
  /** Default `"Move down"`. */
  down: string;
  /** Stands there while there is no rule. Default `"Everything matches"`. */
  empty: string;
  /** Stands under a rule without its value. Default `"Enter a value"`. */
  unfinished: string;
  /** Stands under a rule on a field that isn't there. Default `"This field is gone, so the rule doesn't count"`. */
  gone: string;
}

const english: QueryBuilderLabels = {
  all: "All of these",
  any: "Any of these",
  none: "None of these",
  notAll: "Not all of these",
  group: (number, word, rules) =>
    `Group ${number}, ${word.toLowerCase()}, ${rules} ${rules === 1 ? "rule" : "rules"}`,
  word: (group) => `Rules of group ${group}`,
  field: (rule) => `Field of rule ${rule}`,
  operator: (rule) => `Operator of rule ${rule}`,
  value: (rule) => `Value of rule ${rule}`,
  from: (rule) => `Lowest value of rule ${rule}`,
  to: (rule) => `Highest value of rule ${rule}`,
  and: "and",
  choose: "Choose",
  yes: "Yes",
  no: "No",
  addRule: "Add rule",
  addGroup: "Add group",
  remove: (rule) => `Remove rule ${rule}`,
  removeGroup: (group) => `Remove group ${group}`,
  more: (rule) => `More for rule ${rule}`,
  moreGroup: (group) => `More for group ${group}`,
  copy: "Duplicate",
  wrap: "Put into a group",
  unwrap: "Ungroup",
  up: "Move up",
  down: "Move down",
  empty: "Everything matches",
  unfinished: "Enter a value",
  gone: "This field is gone, so the rule doesn't count",
};

export interface QueryBuilderOwnProps<Row = unknown> {
  /** What rules can be about: a label, a kind and, for a choice, its options. */
  fields: readonly QueryField<Row>[];
  /** The rules, when you control them. */
  value?: QueryNode | undefined;
  /** The rules at the start, and after a reset of the form. Default: none. */
  defaultValue?: QueryNode | undefined;
  onValueChange?: ((value: QueryNode) => void) | undefined;
  /** How many groups can stand in each other, with the outermost. 1 has no groups. Default `3`. */
  maxDepth?: number | undefined;
  /** Offers "None of these" and "Not all of these" too. Default `false`. */
  allowNot?: boolean | undefined;
  /** Puts "Move up" and "Move down" into the menus. Default `false`. */
  sortable?: boolean | undefined;
  /**
   * When a rule without its value is marked: as its form is sent, which the browser then holds back;
   * at once; or never. Default `"submit"`.
   */
  validate?: "submit" | "always" | "never" | undefined;
  /** `"boxes"` tints the groups, `"lines"` has only the line at their start. Default `"boxes"`. */
  look?: "boxes" | "lines" | undefined;
  /** The height of the fields: `sm` is 32px and `md` 40px. Default `"md"`. */
  size?: "sm" | "md" | undefined;
  /** Whether all of it stands below in words. Default `true`. */
  sentence?: boolean | undefined;
  /** The name in a form's data. The rules are sent as JSON. */
  name?: string | undefined;
  /** Whether it can be read but not changed. Default `false`. */
  readOnly?: boolean | undefined;
  /** Whether it is out of use. Default `false`. */
  disabled?: boolean | undefined;
  /** For the numbers and days in the sentence. Default: the visitor's. */
  locale?: Intl.LocalesArgument | undefined;
  /** The operators and the sentence, for another language. */
  words?: QueryWords | undefined;
  /** The other words, for another language. */
  labels?: Partial<QueryBuilderLabels> | undefined;
  /** What draws the rules, in place of one QueryGroup. */
  children?: ReactNode | undefined;
}

export type QueryBuilderProps<Row = unknown> = QueryBuilderOwnProps<Row> &
  Omit<PartProps<"div">, keyof QueryBuilderOwnProps>;

/** What has the focus after a change: the first control of something, its menu, or a group's button. */
interface Target {
  id: string;
  part: "first" | "more" | "add";
}

interface Builder {
  fields: readonly QueryField[];
  words: QueryWords | undefined;
  labels: QueryBuilderLabels;
  locale: Intl.LocalesArgument;
  look: "boxes" | "lines";
  size: "sm" | "md";
  maxDepth: number;
  allowNot: boolean;
  sortable: boolean;
  validate: "submit" | "always" | "never";
  readOnly: boolean;
  disabled: boolean;
  /** The rules that weren't finished when the form was sent. */
  marked: ReadonlySet<string>;
  /** Changes the query, and says where the focus goes then. */
  update: (
    make: (query: QueryNode) => QueryNode,
    focus?: (next: QueryNode) => Target | null | undefined,
  ) => void;
  /** Tells of a menu that opens. */
  onMenu: (isOpen: boolean) => void;
  /** What a menu gives the focus to as it closes. */
  afterMenu: () => HTMLElement | true;
}
const [BuilderProvider, useBuilder] = createPartContext<Builder>("QueryBuilder");

interface Tree {
  query: QueryNode;
  /** Rules and groups are numbered from the top, each kind by itself. */
  numbers: ReadonlyMap<QueryItem, number>;
}
const [TreeProvider, useTree] = createPartContext<Tree>("QueryBuilder");
const DepthContext = createContext(0);
/** The number of the rule that is drawn here. */
const NumberContext = createContext(0);
type DrawRule = (rule: QueryCondition) => ReactNode;
const drawPlain: DrawRule = (rule) => <QueryRule rule={rule} />;
const DrawContext = createContext<DrawRule>(drawPlain);

const nothing: QueryNode = { id: "root", combinator: "and", rules: [] };
const noIds: ReadonlySet<string> = new Set();
const isSameQuery = (a: QueryNode, b: QueryNode) =>
  a === b || JSON.stringify(a) === JSON.stringify(b);

/** The next in its group, or the button that adds another. If the group has gone too, the same outside. */
function afterRemoval(before: QueryNode, next: QueryNode, id: string): Target | null {
  let place = findInQuery(before, id);
  while (place?.parent) {
    const group = findInQuery(next, place.parent.id)?.item;
    if (group && isQueryGroup(group)) {
      const item = group.rules[place.at];
      return item ? { id: item.id, part: "first" } : { id: group.id, part: "add" };
    }
    place = findInQuery(before, place.parent.id);
  }
  return null;
}

/** Conditions with "all of these", "any of these" and groups in groups, for segments, alerts and rules. */
export const QueryBuilder = forwardRef<HTMLElement, QueryBuilderProps>(function QueryBuilder(
  {
    fields,
    value,
    defaultValue = nothing,
    onValueChange,
    maxDepth = 3,
    allowNot = false,
    sortable = false,
    validate = "submit",
    look = "boxes",
    size = "md",
    sentence = true,
    name,
    readOnly = false,
    disabled = false,
    locale: givenLocale,
    words,
    labels: ownLabels,
    children,
    ...props
  },
  forwardedRef,
) {
  const root = useRef<HTMLElement>(null);
  const { key, ref: resetRef } = useFormReset<HTMLElement>(forwardedRef);
  const ref = useMergedRefs(root, resetRef);
  const [query, setQuery] = useResetValue(key, value, defaultValue, isSameQuery);
  const [marked, setMarked] = useResetValue(key, undefined, noIds);
  const labels = useMemo(() => ({ ...english, ...ownLabels }), [ownLabels]);
  const locale = useFormatLocale(givenLocale);
  const { announce, region } = useAnnounce({ delay: 1000 });
  const write = (next: QueryNode) => queryToText(next, fields, { locale, words }) || labels.empty;

  /** Where the focus goes once a change is there. Its owner may take that later, or not at all. */
  const wanted = useRef<{
    target: Target;
    before: QueryNode;
    /** What had the focus then. Somebody who has gone elsewhere since stays there. */
    from: Element | null | undefined;
    isNew: boolean;
  } | null>(null);
  const find = ({ id, part }: Target): HTMLElement | null => {
    const elements = root.current?.querySelectorAll<HTMLElement>(`[data-query-${part}]`) ?? [];
    const element = [...elements].find((one) => one.getAttribute(`data-query-${part}`) === id);
    return part === "first"
      ? (element?.querySelector<HTMLElement>("select, input, button") ?? null)
      : (element ?? null);
  };
  useIsomorphicLayoutEffect(() => {
    if (!wanted.current?.isNew || wanted.current.before === query) return;
    wanted.current.isNew = false;
    const now = root.current?.ownerDocument.activeElement;
    if (now === wanted.current.from || now?.matches("body, [role=menu], [role=menu] *")) {
      find(wanted.current.target)?.focus();
    }
  });
  const onMenu = useStableCallback((isOpen: boolean) => {
    if (isOpen) wanted.current = null;
  });
  const afterMenu = useStableCallback(
    () => (wanted.current && !wanted.current.isNew && find(wanted.current.target)) || true,
  );
  const update = useStableCallback(((make, focus) => {
    const next = make(query);
    if (next === query) return;
    const target = focus?.(next);
    const from = root.current?.ownerDocument.activeElement;
    wanted.current = target ? { target, before: query, from, isNew: true } : null;
    setQuery(next);
    onValueChange?.(next);
    announce(write(next));
  }) satisfies Builder["update"]);

  const mark = useStableCallback(() => {
    const rules = [...queryPlaces(query)].map(({ item }) => item);
    const unfinished = rules.filter(
      (item) => !isQueryGroup(item) && !isConditionComplete(item, fields),
    );
    setMarked(new Set(unfinished.map(({ id }) => id)));
  });
  useEffect(() => {
    const element = root.current;
    if (!element || validate !== "submit") return;
    const page = element.getRootNode();
    // Only a form without the browser's own checks gets this far with a rule that isn't finished.
    const onSubmit = (event: Event) => {
      if (event.target === element.closest("form")) mark();
    };
    element.addEventListener("invalid", mark, true);
    page.addEventListener("submit", onSubmit, true);
    return () => {
      element.removeEventListener("invalid", mark, true);
      page.removeEventListener("submit", onSubmit, true);
    };
  }, [validate, mark]);

  const numbers = useMemo(() => {
    const all = new Map<QueryItem, number>();
    const count = { rules: 0, groups: 0 };
    for (const { item } of queryPlaces(query)) {
      all.set(item, isQueryGroup(item) ? ++count.groups : ++count.rules);
    }
    return all;
  }, [query]);

  const element = usePart(
    "div",
    "query-builder",
    "@container/query relative grid min-w-0 grid-cols-1 gap-3 text-foreground text-sm",
    {
      ...((props["aria-label"] || props["aria-labelledby"]) && { role: "group" }),
      "data-size": size,
      "data-variant": look,
      "aria-disabled": disabled || undefined,
      ...props,
      children: (
        <>
          {children ?? <QueryGroup />}
          {sentence && query.rules.length > 0 && (
            <p
              data-slot="query-builder-sentence"
              className="wrap-anywhere m-0 text-muted-foreground text-sm"
              suppressHydrationWarning
            >
              {write(query)}
            </p>
          )}
          {name !== undefined && (
            <input type="hidden" name={name} value={JSON.stringify(query)} disabled={disabled} />
          )}
          {region}
        </>
      ),
    } as PartProps<"div">,
    ref,
  );
  return (
    <BuilderProvider
      value={{
        ...{ fields, words, labels, locale, look, size, maxDepth, allowNot, sortable, validate },
        ...{ readOnly, disabled, marked, update, onMenu, afterMenu },
      }}
    >
      <TreeProvider value={{ query, numbers }}>{element}</TreeProvider>
    </BuilderProvider>
  );
}) as <Row = unknown>(
  props: QueryBuilderProps<Row> & { ref?: Ref<HTMLElement> | undefined },
) => ReactElement;

/** Three groups deep, and with a large text, a button may be wider than its place. */
const wraps =
  "h-auto min-h-(--glowyx-button-height-sm,var(--glowyx-control-sm,--spacing(8))) max-w-full whitespace-normal";

const drawGroup = (node: QueryNode) => <QueryGroup node={node} />;

const lines = {
  and: "border-chart-1",
  or: "border-chart-2",
};

export interface QueryGroupOwnProps {
  /** The group. Default: the outermost one, with all that is in it. */
  node?: QueryNode | undefined;
  /** Draws a rule, in this group and in those inside. Default: a QueryRule. */
  children?: ((rule: QueryCondition) => ReactNode) | undefined;
}

export type QueryGroupProps = QueryGroupOwnProps & Omit<PartProps<"div">, keyof QueryGroupOwnProps>;

/** A group of rules: what it asks of them, the rules, and what adds another. */
export const QueryGroup = forwardRef<HTMLElement, QueryGroupProps>(function QueryGroup(
  { node: given, children, ...props },
  ref,
) {
  const { query, numbers } = useTree("QueryGroup");
  const builder = useBuilder("QueryGroup");
  const { labels, look, size, fields, maxDepth, allowNot, readOnly, disabled, update } = builder;
  const inherited = useContext(DrawContext);
  const draw = children ?? inherited;
  const depth = useContext(DepthContext);
  const node = given ?? query;
  const isOutermost = node.id === query.id;
  const number = numbers.get(node) ?? 1;
  const isEmpty = node.rules.length === 0;

  const word = node.not
    ? node.combinator === "and"
      ? "notAll"
      : "none"
    : node.combinator === "and"
      ? "all"
      : "any";
  const change = (next: string) =>
    update((query) => {
      const isNot = next === "none" || next === "notAll";
      return replaceInQuery(query, node.id, {
        ...node,
        combinator: next === "all" || next === "notAll" ? "and" : "or",
        not: isNot || undefined,
      });
    });
  const add = (isGroup: boolean) => {
    const [field] = fields;
    if (!field) return;
    update(
      (query) => {
        const nextId = queryIds(query);
        const rule = newQueryRule(nextId(), field);
        const item: QueryItem = isGroup
          ? { id: nextId(), combinator: node.combinator === "and" ? "or" : "and", rules: [rule] }
          : rule;
        return addToQuery(query, node.id, item);
      },
      (next) => {
        const group = findInQuery(next, node.id)?.item;
        let item = group && isQueryGroup(group) ? group.rules.at(-1) : undefined;
        if (item && isQueryGroup(item)) [item] = item.rules;
        return item ? { id: item.id, part: "first" } : null;
      },
    );
  };

  const inside = (
    <DrawContext.Provider value={draw}>
      <DepthContext.Provider value={depth + 1}>
        {(!isEmpty || !isOutermost) && (
          <div data-slot="query-group-header" className="flex min-w-0 flex-wrap items-center gap-1">
            {readOnly ? (
              <span data-slot="query-group-word" className="font-medium">
                {labels[word]}
              </span>
            ) : (
              <Alone>
                <NativeSelect
                  size="sm"
                  aria-label={labels.word(number)}
                  value={word}
                  onValueChange={change}
                  disabled={disabled}
                  className="w-auto max-w-full font-medium"
                >
                  {(["all", "any", "none", "notAll"] as const)
                    .filter((one) => one === "all" || one === "any" || allowNot || node.not)
                    .map((one) => (
                      <NativeSelectOption key={one} value={one}>
                        {labels[one]}
                      </NativeSelectOption>
                    ))}
                </NativeSelect>
              </Alone>
            )}
            {!isOutermost && !readOnly && (
              <Actions item={node} number={number} canWrap={false} className="ms-auto" />
            )}
          </div>
        )}
        {isEmpty ? (
          <p data-slot="query-builder-empty" className="m-0 text-muted-foreground">
            {labels.empty}
          </p>
        ) : (
          <ul
            // biome-ignore lint/a11y/noRedundantRoles: Safari takes a list without marks for no list
            role="list"
            data-slot="query-group-rules"
            className={cn(
              "m-0 grid min-w-0 grid-cols-1 list-none p-0",
              readOnly ? "gap-2" : "gap-4 @lg/query:gap-2",
            )}
          >
            {node.rules.map((item) => (
              <li key={item.id} data-slot="query-group-item" className="min-w-0">
                {isQueryGroup(item) ? (
                  drawGroup(item)
                ) : (
                  <NumberContext.Provider value={numbers.get(item) ?? 0}>
                    {draw(item)}
                  </NumberContext.Provider>
                )}
              </li>
            ))}
          </ul>
        )}
        {!readOnly && (
          <div data-slot="query-group-footer" className="-ms-1 flex flex-wrap gap-1">
            <Button
              variant="ghost"
              size="sm"
              className={wraps}
              data-query-add={node.id}
              disabled={disabled || fields.length === 0}
              onClick={() => add(false)}
            >
              <PlusIcon aria-hidden="true" />
              {labels.addRule}
            </Button>
            {depth + 1 < maxDepth && (
              <Button
                variant="ghost"
                size="sm"
                className={wraps}
                disabled={disabled || fields.length === 0}
                onClick={() => add(true)}
              >
                <PlusIcon aria-hidden="true" />
                {labels.addGroup}
              </Button>
            )}
          </div>
        )}
      </DepthContext.Provider>
    </DrawContext.Provider>
  );
  return usePart(
    "div",
    "query-group",
    cn(
      "grid min-w-0 grid-cols-1 gap-3 border-s-2",
      lines[node.combinator],
      look === "boxes" ? "rounded-e-lg bg-foreground/4 p-2 @lg/query:p-3" : "ps-2 @lg/query:ps-3",
      size === "sm" && "gap-2",
    ),
    {
      role: "group",
      "aria-label": labels.group(number, labels[word], node.rules.length),
      "data-combinator": node.combinator,
      "data-query-first": node.id,
      ...props,
      children: inside,
    } as PartProps<"div">,
    ref,
  );
});

const contentsOnly = (props: { children?: ReactNode }) => <>{props.children}</>;

/** A Field around all of it is for the whole: without one of its own each control would take it. */
const Alone = ({ children }: { children: ReactNode }) => (
  <BaseField.Root render={contentsOnly}>{children}</BaseField.Root>
);

/** What can be done with a rule or a group: a cross that removes it, and a menu with the rest. */
function Actions({
  item,
  number,
  canWrap,
  className,
}: {
  item: QueryItem;
  number: number;
  canWrap: boolean;
  className?: string | undefined;
}) {
  const { labels, sortable, disabled, update, onMenu, afterMenu } = useBuilder("QueryRule");
  const { id } = item;
  const isGroup = isQueryGroup(item);
  const stay = (): Target => ({ id, part: "more" });
  const button = { variant: "ghost", size: "icon-sm", disabled } as const;
  return (
    <div data-slot="query-actions" className={cn("flex flex-wrap items-center", className)}>
      <Button
        {...button}
        aria-label={isGroup ? labels.removeGroup(number) : labels.remove(number)}
        onClick={() => {
          let before: QueryNode | undefined;
          update(
            (query) => {
              before = query;
              return removeFromQuery(query, id);
            },
            (next) => before && afterRemoval(before, next, id),
          );
        }}
      >
        <XIcon aria-hidden="true" />
      </Button>
      <Menu onOpenChange={onMenu}>
        <MenuTrigger
          render={<Button {...button} />}
          data-query-more={id}
          aria-label={isGroup ? labels.moreGroup(number) : labels.more(number)}
        >
          <MoreHorizontalIcon aria-hidden="true" />
        </MenuTrigger>
        <MenuContent align="end" finalFocus={afterMenu}>
          <MenuItem
            onClick={() =>
              update(
                (query) => copyInQuery(query, id),
                (next) => {
                  const place = findInQuery(next, id);
                  const copy = place?.parent?.rules[place.at + 1];
                  return copy ? { id: copy.id, part: "first" } : null;
                },
              )
            }
          >
            {labels.copy}
          </MenuItem>
          {canWrap && (
            <MenuItem onClick={() => update((query) => groupInQuery(query, id), stay)}>
              {labels.wrap}
            </MenuItem>
          )}
          {isGroup && (
            <MenuItem
              onClick={() =>
                update(
                  (query) => ungroupInQuery(query, id),
                  () => (item.rules[0] ? { id: item.rules[0].id, part: "first" } : null),
                )
              }
            >
              {labels.unwrap}
            </MenuItem>
          )}
          {sortable && (
            <>
              <MenuSeparator />
              <MoveItem id={id} step={-1} onMove={stay} />
              <MoveItem id={id} step={1} onMove={stay} />
            </>
          )}
        </MenuContent>
      </Menu>
    </div>
  );
}

/** Looks whether there is a way only once the menu is open. */
function MoveItem({ id, step, onMove }: { id: string; step: -1 | 1; onMove: () => Target }) {
  const { labels, update } = useBuilder("QueryRule");
  const { query } = useTree("QueryRule");
  return (
    <MenuItem
      disabled={moveInQuery(query, id, step) === query}
      onClick={() => update((query) => moveInQuery(query, id, step), onMove)}
    >
      {step === 1 ? labels.down : labels.up}
    </MenuItem>
  );
}

/** The rule with this value, or without one. */
function withValue(rule: QueryCondition, value: unknown): QueryCondition {
  const isNone =
    value === undefined ||
    value === null ||
    value === "" ||
    (Array.isArray(value) && value.every((one) => one === null || one === undefined || one === ""));
  return isNone ? withoutValue(rule) : { ...rule, value };
}

export interface QueryRuleOwnProps {
  /** The rule, as QueryGroup gives it. */
  rule: QueryCondition;
  /** Something of yours below its fields, such as how many records it lets through. */
  children?: ReactNode | undefined;
}

export type QueryRuleProps = QueryRuleOwnProps & Omit<PartProps<"div">, keyof QueryRuleOwnProps>;

/** One rule: a field, an operator and a value. */
export const QueryRule = memo(
  forwardRef<HTMLElement, QueryRuleProps>(function QueryRule({ rule, children, ...props }, ref) {
    const builder = useBuilder("QueryRule");
    const { fields, words, labels, locale, size, maxDepth, readOnly, disabled, update } = builder;
    const number = useContext(NumberContext);
    const depth = useContext(DepthContext);
    const messageId = useId();
    const field = fields.find(({ id }) => id === rule.field);
    const operators = field ? operatorsFor(field, words) : [];
    const operator = operators.find(({ value }) => value === rule.operator);
    const isWrong =
      field !== undefined &&
      (builder.validate === "always" ||
        (builder.validate === "submit" && builder.marked.has(rule.id))) &&
      !isConditionComplete(rule, fields);

    /** What the rule was on each field that was passed on the way, until its value is changed. */
    const passed = useRef(new Map<string, QueryCondition>());
    /** What it last was with a value, while only the operator has changed since. */
    const valued = useRef<QueryCondition | null>(null);
    /** The rule as it was left here. In another query the same id can stand for something else. */
    const left = useRef(rule);
    const put = (next: QueryCondition) => {
      left.current = next;
      update((query) => replaceInQuery(query, rule.id, next));
    };
    const forget = () => {
      passed.current.clear();
      valued.current = null;
    };
    const check = () => {
      if (JSON.stringify(left.current) !== JSON.stringify(rule)) forget();
    };
    const edit = (value: unknown) => {
      forget();
      put(withValue(rule, value));
    };
    const pickField = (id: string) => {
      const next = fields.find((one) => one.id === id);
      if (!next) return;
      check();
      passed.current.set(rule.field, rule);
      valued.current = null;
      put({ ...(passed.current.get(id) ?? queryRuleWithField(rule, next, field)), id: rule.id });
    };
    const pickOperator = (next: string) => {
      if (!field) return;
      check();
      if (rule.value !== undefined) valued.current = rule;
      put(queryRuleWithOperator(valued.current ?? rule, field, next));
    };

    const options = { locale, words };
    const message = !field ? labels.gone : isWrong ? labels.unfinished : undefined;
    const isKept = operator === undefined;
    const contents = readOnly ? (
      <p data-slot="query-rule-text" className="wrap-anywhere m-0" suppressHydrationWarning>
        {queryToText(rule, fields, options)}
      </p>
    ) : (
      <div
        data-slot="query-rule-fields"
        className="grid min-w-0 grid-cols-1 gap-2 @[11rem]/rule:grid-cols-[minmax(0,1fr)_auto] @lg/rule:grid-cols-[minmax(0,3fr)_minmax(0,3fr)_minmax(0,4fr)_auto]"
      >
        <div
          data-slot="query-rule-field"
          className="min-w-0 @[11rem]/rule:col-span-2 @lg/rule:col-span-1"
        >
          <Alone>
            <NativeSelect
              size={size}
              aria-label={labels.field(number)}
              aria-describedby={field ? undefined : messageId}
              value={rule.field}
              onValueChange={pickField}
              disabled={disabled}
            >
              {!field && <NativeSelectOption value={rule.field}>{rule.field}</NativeSelectOption>}
              {fields.map(({ id, label }) => (
                <NativeSelectOption key={id} value={id}>
                  {label}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </Alone>
        </div>
        {field ? (
          <>
            <div
              data-slot="query-rule-operator"
              className="min-w-0 @[11rem]/rule:col-span-2 @lg/rule:col-span-1"
            >
              <Alone>
                <NativeSelect
                  size={size}
                  aria-label={labels.operator(number)}
                  value={rule.operator}
                  onValueChange={pickOperator}
                  disabled={disabled}
                >
                  {isKept && (
                    <NativeSelectOption value={rule.operator}>{rule.operator}</NativeSelectOption>
                  )}
                  {operators.map(({ value, label }) => (
                    <NativeSelectOption key={value} value={value}>
                      {label}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
              </Alone>
            </div>
            <div data-slot="query-rule-value" className="min-w-0">
              {(operator?.needsValue ?? true) && (
                <ValueControl
                  // One operator takes a list where another takes a single value.
                  key={`${field.id} ${rule.operator}`}
                  field={field}
                  rule={rule}
                  number={number}
                  isWrong={isWrong}
                  describedBy={isWrong ? messageId : undefined}
                  onEdit={edit}
                />
              )}
            </div>
          </>
        ) : (
          // Nobody can say which operators a field had that is gone, but what the rule said stays.
          <p
            data-slot="query-rule-kept"
            className="wrap-anywhere m-0 min-w-0 self-center @lg/rule:col-span-2"
          >
            {queryToText(rule, fields, {
              locale,
              words: { ...words, sentence: ({ operator, value }) => `${operator} ${value}`.trim() },
            })}
          </p>
        )}
        <Actions
          item={rule}
          number={number}
          canWrap={depth < maxDepth}
          className="self-start justify-self-end [min-height:var(--query-row)]"
        />
      </div>
    );
    return usePart(
      "div",
      "query-rule",
      cn(
        "@container/rule min-w-0",
        size === "sm"
          ? "[--query-row:var(--glowyx-control-sm,--spacing(8))]"
          : "[--query-row:var(--glowyx-control-md,--spacing(10))]",
      ),
      {
        "data-query-first": rule.id,
        "data-state": !field ? "gone" : isWrong ? "unfinished" : "default",
        ...props,
        children: (
          <>
            {contents}
            {message && (
              <p
                id={messageId}
                data-slot="query-rule-message"
                className={cn(
                  "m-0 mt-1 flex items-start gap-1.5 text-xs/5",
                  field ? "text-destructive" : "text-muted-foreground",
                )}
              >
                {!field && (
                  <TriangleAlertIcon
                    data-slot="query-rule-icon"
                    aria-hidden="true"
                    className="mt-0.5 size-4 shrink-0"
                  />
                )}
                {message}
              </p>
            )}
            {children}
          </>
        ),
      } as PartProps<"div">,
      ref,
    );
  }),
);

const noop = () => {};

/** What an operator needs, by the kind of the field, or the field's own editor. */
function ValueControl({
  field,
  rule,
  number,
  isWrong,
  describedBy,
  onEdit,
}: {
  field: QueryField;
  rule: QueryCondition;
  number: number;
  isWrong: boolean;
  describedBy: string | undefined;
  onEdit: (value: unknown) => void;
}) {
  const { labels, locale, size, disabled, validate } = useBuilder("QueryRule");
  const values: readonly unknown[] =
    rule.value === undefined || rule.value === null ? [] : [rule.value].flat();
  const isRange = rule.operator === "between";
  const { kind, options = [] } = field;
  const chosen = values.filter((one) => one !== null && one !== undefined).map(String);
  // It may come from an address: any of several texts or numbers. It stays a list then.
  const [isList] = useState(!isRange && Array.isArray(rule.value) && values.length > 1);
  const named = {
    "aria-label": labels.value(number),
    "aria-invalid": isWrong || undefined,
    "aria-describedby": describedBy,
  };
  const shared = { size, disabled, required: validate !== "never", ...named };

  if (field.editor) {
    const Editor = field.editor;
    return (
      // biome-ignore lint/a11y/useSemanticElements: a fieldset brings a look of its own
      <div role="group" aria-label={named["aria-label"]} aria-describedby={describedBy}>
        <Editor field={field} value={rule.value} onValueChange={onEdit} close={noop} />
      </div>
    );
  }
  if (kind === "choice") {
    // Options that are gone stay there to be taken off.
    const gone = chosen.filter((value) => !options.some((option) => option.value === value));
    const all = [...options, ...gone.map((value) => ({ value, label: value, icon: undefined }))];
    return (
      <Alone>
        <Select
          multiple
          items={all.map(({ value, label }) => ({ value, label }))}
          value={chosen}
          onValueChange={(next) => onEdit(next)}
          required={shared.required}
          disabled={disabled}
        >
          <SelectTrigger size={size} {...named}>
            <SelectValue placeholder={labels.choose} />
          </SelectTrigger>
          <SelectContent>
            {all.map(({ value, label, icon }) => (
              <SelectItem key={value} value={value}>
                {icon}
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Alone>
    );
  }
  if (kind === "boolean") {
    return (
      <Alone>
        <NativeSelect
          {...shared}
          placeholder={labels.choose}
          value={chosen[0] ?? null}
          onValueChange={(next) => onEdit(next === "true")}
        >
          <NativeSelectOption value="true">{labels.yes}</NativeSelectOption>
          <NativeSelectOption value="false">{labels.no}</NativeSelectOption>
        </NativeSelect>
      </Alone>
    );
  }
  if (isList) {
    return (
      <Alone>
        <TagsInput
          {...named}
          size={size}
          disabled={disabled}
          value={chosen}
          onValueChange={(next) => onEdit(next)}
        />
      </Alone>
    );
  }

  const type = (at: number, next: unknown) =>
    onEdit(isRange ? [0, 1].map((end) => (end === at ? next : (values[end] ?? null))) : next);
  const input = (at: number) => {
    const look = {
      ...shared,
      ...(isRange && { "aria-label": at === 0 ? labels.from(number) : labels.to(number) }),
    };
    const held = values[at];
    if (kind === "number") {
      const read = held === undefined || held === null || held === "" ? Number.NaN : Number(held);
      return (
        <NumberField
          {...look}
          locale={locale}
          value={Number.isNaN(read) ? null : read}
          onValueChange={(next) => type(at, next)}
        />
      );
    }
    return (
      <Input
        {...look}
        type={kind === "date" ? "date" : "text"}
        value={String(held ?? "")}
        onChange={(event) => type(at, event.target.value)}
      />
    );
  };
  if (!isRange) return <Alone>{input(0)}</Alone>;
  return (
    <div
      data-slot="query-rule-range"
      className="grid min-w-0 grid-cols-1 items-center gap-1 text-muted-foreground"
    >
      {[0, 1].map((at) => (
        <Fragment key={at}>
          {at === 1 && (
            <span data-slot="query-rule-and" className="px-1 text-xs">
              {labels.and}
            </span>
          )}
          <Alone>{input(at)}</Alone>
        </Fragment>
      ))}
    </div>
  );
}
