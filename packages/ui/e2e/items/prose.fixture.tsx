import {
  AnchorHeading,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CodeBlock,
  Heading,
  Prose,
  ProseSkip,
} from "glowyx-ui";
import { useState } from "react";

const Things = () => (
  <>
    <Button>Join the count</Button>
    <Card>
      <CardHeader>
        <CardTitle>Swifts</CardTitle>
      </CardHeader>
      <CardContent>
        <h3>Plain words in a component</h3>
        <p>
          With <a href="#nests">a link to the nests</a>, <code>code</code> and <mark>a mark</mark>.
        </p>
        <p>And a second line.</p>
        <hr />
        <p>After a line.</p>
        <ul>
          <li>One</li>
          <li>
            <p>Two</p>
          </li>
        </ul>
        <table>
          <tbody>
            <tr>
              <th>Year</th>
              <td>2025</td>
            </tr>
          </tbody>
        </table>
      </CardContent>
    </Card>
    <ProseSkip>
      <div>
        <div>
          <h2>Three levels down</h2>
          <blockquote>A quote</blockquote>
          <ol>
            <li>
              <a href="#three">Three</a>
            </li>
          </ol>
          <pre>
            <code>as it is</code>
          </pre>
          <details>
            <summary>More</summary>
            <p>Inside</p>
          </details>
        </div>
      </div>
    </ProseSkip>
  </>
);

/** The same things in a text and beside it. */
export const Beside = () => (
  <>
    <Prose data-glowyx-prose="" numbered measure="none">
      <h2>In a text</h2>
      <p>Before them.</p>
      <div data-copy="in">
        <Things />
      </div>
    </Prose>
    <div data-beside="">
      <div data-copy="out">
        <Things />
      </div>
    </div>
  </>
);

const Text = () => (
  <>
    <h2 id="low">Low water</h2>
    <p>
      Leave two hours <a href="#low">before it</a>.
    </p>
    <h3>To take along</h3>
    <ul>
      <li>
        Boots
        <ul>
          <li>Or bare feet</li>
        </ul>
      </li>
      <li>A map</li>
    </ul>
    <hr />
    <p className="glowyx text-sm" style={{ marginTop: 3 }}>
      Set by hand.
    </p>
    <h2>High water</h2>
    <p>After it the sea is back within six hours.</p>
    <AnchorHeading level={2}>One with a link</AnchorHeading>
    <p>Send it to whoever comes along.</p>
    <Heading level={3}>A component that is a heading</Heading>
    <p>The end.</p>
  </>
);

export const Plain = () => (
  <Prose data-glowyx-prose="">
    <Text />
  </Prose>
);

export const InACard = () => (
  <Card>
    <CardContent>
      <Prose data-glowyx-prose="">
        <Text />
      </Prose>
    </CardContent>
  </Card>
);

export const Nested = () => (
  <Prose data-glowyx-prose="" divider="ornament">
    <p>Outside, first.</p>
    <p>Outside, second.</p>
    <Prose size="sm" spacing="tight" id="inner">
      <p>Inside, first.</p>
      <p>Inside, second.</p>
      <hr />
    </Prose>
    <hr />
  </Prose>
);

export const Numbered = () => (
  <Prose data-glowyx-prose="" numbered>
    <h2>Low water</h2>
    <h3>Before it</h3>
    <ProseSkip>
      <h2>Not counted</h2>
    </ProseSkip>
    <Heading level={3}>After it</Heading>
    <h2>High water</h2>
    <h3>Again</h3>
  </Prose>
);

const picture =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='90' height='60'/%3E";

/** What stands in a text without a paragraph or a figure around it, and boxes to tick outside of a list. */
export const Bare = () => (
  <Prose data-glowyx-prose="">
    <p>Low water at Wick.</p>
    <iframe title="A film" width="400" height="60" />
    <p>The same as a picture.</p>
    <img alt="" width="90" height="60" src={picture} />
    <p>
      <label>
        <input type="checkbox" /> I have read the tables
      </label>
    </p>
    <ul>
      <li>
        <input type="checkbox" aria-label="Boots" /> Boots
      </li>
    </ul>
  </Prose>
);

/** Code in its own component: one as it comes, one with room that the app chose. */
export const Code = () => (
  <Prose data-glowyx-prose="">
    <p>Ask for the tables.</p>
    <CodeBlock code="wick 02:14" />
    <p>Then for the next day.</p>
    <CodeBlock code="wick 03:02" className="mt-1" />
    <h2>By hand</h2>
    <CodeBlock code="wick 03:55" />
    <blockquote>
      <CodeBlock code="wick 04:40" />
    </blockquote>
  </Prose>
);

const address = `https://example.com/${"tides-and-more/".repeat(12)}`;

export const Wide = () => (
  <Prose data-glowyx-prose="">
    <h2>{"Gezeitentabellen".repeat(4)}</h2>
    <p>
      <a href={address}>{address}</a>
    </p>
    <p>
      <code>{"tides".repeat(30)}</code>
    </p>
    <pre>
      <code>{"a long line of code that nobody has broken ".repeat(5)}</code>
    </pre>
    <table>
      <thead>
        <tr>
          <th>Harbour</th>
          <th>Coordinates</th>
          <th>Remarks</th>
          <th>Low</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>Llanfairpwllgwyngyll</td>
          <td>53.2213,-4.2023</td>
          <td>Unwahrscheinlichkeitsberechnung</td>
          <td>02:14</td>
        </tr>
      </tbody>
    </table>
    <p>
      <img
        alt=""
        width="2000"
        height="100"
        src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='2000' height='100'/%3E"
      />
    </p>
  </Prose>
);

const blocks = [
  <h2 key="a">Low water</h2>,
  <p key="b">Leave two hours before it.</p>,
  <ul key="c">
    <li>Boots</li>
  </ul>,
  <pre key="d">
    <code>wick 02:14</code>
  </pre>,
  <blockquote key="e">
    <p>Turn round in time.</p>
  </blockquote>,
  <h3 key="f">After it</h3>,
  <Button key="g">Look it up</Button>,
  <hr key="h" />,
  <p key="i">The end.</p>,
];

/** A text that is still being written. */
export function Growing() {
  const [count, setCount] = useState(1);
  return (
    <>
      <button type="button" onClick={() => setCount(count + 1)}>
        Next
      </button>
      <Prose data-glowyx-prose="">{blocks.slice(0, count)}</Prose>
    </>
  );
}

export const Paper = () => (
  <Prose data-glowyx-prose="">
    <p>
      See <a href="https://example.com/tides">the tables</a> or <a href="#below">below</a>.
    </p>
    <ProseSkip>
      <a href="https://example.com/skip">Not this one</a>
    </ProseSkip>
    <pre>
      <code>{"a long line of code that nobody has broken ".repeat(5)}</code>
    </pre>
  </Prose>
);
