import { Blockquote, BlockquoteSource, BlockquoteText } from "glowyx-ui";

export default function BlockquoteOtherLanguages() {
  return (
    <div className="grid w-full max-w-lg gap-8">
      <Blockquote>
        <BlockquoteText lang="de" quoteMarks>
          Es irrt der Mensch, solang er strebt.
        </BlockquoteText>
        <BlockquoteSource>
          Johann Wolfgang von Goethe, <cite lang="de">Faust</cite>
        </BlockquoteSource>
      </Blockquote>
      <Blockquote>
        <BlockquoteText lang="fr" quoteMarks>
          Rien ne sert de courir&nbsp;; il faut partir à point.
        </BlockquoteText>
        <BlockquoteSource>
          Jean de La Fontaine, <cite lang="fr">Le Lièvre et la Tortue</cite>
        </BlockquoteSource>
      </Blockquote>
    </div>
  );
}
