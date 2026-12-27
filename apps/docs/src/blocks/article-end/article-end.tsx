import {
  NextLink,
  PreviousLink,
  PreviousNext,
  Section,
  type SectionProps,
  ShareActions,
  Tag,
  type Topic,
} from "glowyx-ui";
import {
  type Neighbour,
  article as ourArticle,
  labels as ourLabels,
  newer as ourNewer,
  older as ourOlder,
  topics as ourTopics,
} from "./article-end-data";
import { ArticleEndQuestion } from "./article-end-question";

export interface ArticleEndProps extends Omit<SectionProps, "title" | "children"> {
  /** The id of the piece that ends here. */
  article?: string;
  topics?: readonly Topic[];
  /** What is passed on. By default the page's own address and title. `null` for no buttons. */
  share?: { url?: string; title?: string; text?: string } | null;
  /** Whether it asks if the piece was useful. */
  question?: boolean;
  older?: Neighbour | null;
  newer?: Neighbour | null;
  labels?: Partial<typeof ourLabels>;
}

/** What stands below a text: its topics, sharing, one question, and the way to the pieces beside it. */
export function ArticleEnd({
  article = ourArticle,
  topics = ourTopics,
  share = {},
  question = true,
  older = ourOlder,
  newer = ourNewer,
  labels: ownLabels,
  ...props
}: ArticleEndProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const hasLine = topics.length > 0 || share !== null;
  if (!hasLine && !question && !older && !newer) return null;
  return (
    <Section spacing="sm" width="sm" {...props}>
      {hasLine && (
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 not-last:mb-6">
          {topics.length > 0 && (
            <ul
              aria-label={labels.topics}
              className="flex min-w-0 list-none flex-wrap gap-x-1.5 gap-y-1"
            >
              {topics.map(({ id, name, href }) => (
                <li key={id} className="flex min-w-0 max-w-full">
                  <Tag href={href}>{name}</Tag>
                </li>
              ))}
            </ul>
          )}
          {share && (
            <ShareActions
              {...share}
              // Its icons, and not the edges of their buttons, stand on the line of the text.
              className={topics.length > 0 ? "@max-xs:-ms-2 @xs:-me-2 @xs:ms-auto" : "-ms-2"}
              labels={{
                group: labels.share,
                share: labels.shareDevice,
                copy: labels.copy,
                copied: labels.copied,
                notCopied: labels.notCopied,
                email: labels.email,
              }}
            />
          )}
        </div>
      )}
      {question && (
        <div className="border-border border-y py-6 not-last:mb-6 empty:hidden">
          <ArticleEndQuestion article={article} labels={labels} />
        </div>
      )}
      {/* In the narrowest places the titles need the room of the pictures. */}
      <PreviousNext
        label={labels.more}
        className="@max-[15rem]:**:data-[slot=page-link-image]:hidden"
      >
        {older && (
          <PreviousLink
            href={older.href}
            title={older.title}
            label={labels.older}
            image={older.picture}
          />
        )}
        {newer && (
          <NextLink
            href={newer.href}
            title={newer.title}
            label={labels.newer}
            image={newer.picture}
          />
        )}
      </PreviousNext>
    </Section>
  );
}
