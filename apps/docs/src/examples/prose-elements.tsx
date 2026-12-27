import { Prose } from "glowyx-ui";

export default function ProseElements() {
  return (
    <Prose render={<article />}>
      <h2>Reading a tide table</h2>
      <p>
        A tide table lists <dfn>high</dfn> and <em>low water</em> for one harbour. Times are in{" "}
        <abbr title="Coordinated Universal Time">UTC</abbr>, heights in metres above chart datum.
        <sup>
          <a href="#note-1" id="ref-1">
            1
          </a>
        </sup>{" "}
        Press <kbd>T</kbd> in the app, or run <code>tides --harbour wick</code>.
      </p>
      <h3>One day in Wick</h3>
      <table>
        <caption>Friday, 26 December</caption>
        <thead>
          <tr>
            <th>Water</th>
            <th>Time</th>
            <th>Height</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Low</td>
            <td>02:14</td>
            <td>1.1 m</td>
          </tr>
          <tr>
            <td>High</td>
            <td>08:31</td>
            <td>3.2 m</td>
          </tr>
        </tbody>
      </table>
      <h4>What it means for a walk</h4>
      <ol>
        <li>
          Find low water, and count two hours back from it.
          <ul>
            <li>With wind from the sea, one hour.</li>
            <li>After heavy rain, leave the river mouth out.</li>
          </ul>
        </li>
        <li>
          Turn round at low water, <mark>not after it</mark>.
        </li>
      </ol>
      <pre>
        <code>{"harbour  low    high\nwick     02:14  08:31\nthurso   01:40  07:58"}</code>
      </pre>
      <figure>
        <svg viewBox="0 0 320 80" role="img" aria-label="The water rises and falls twice a day">
          <path
            d="M0 60C30 60 50 20 80 20s50 40 80 40 50-40 80-40 50 40 80 40"
            fill="none"
            stroke="var(--primary)"
            strokeWidth="3"
          />
        </svg>
        <figcaption>Two tides in a day, each a little later than the day before.</figcaption>
      </figure>
      <ul>
        <li>
          <input type="checkbox" disabled defaultChecked aria-label="Done" /> Look up the harbour
        </li>
        <li>
          <input type="checkbox" disabled aria-label="Not done" /> Tell somebody when you will be
          back
        </li>
      </ul>
      <dl>
        <dt>Spring tide</dt>
        <dd>
          Around full and new moon. The water goes out furthest, and comes back <del>slowly</del>{" "}
          <ins>fast</ins>.
        </dd>
        <dt>Neap tide</dt>
        <dd>A week later. There is little difference between high and low.</dd>
      </dl>
      <details>
        <summary>Why is it later every day?</summary>
        <p>The moon moves on, and the earth needs about 50 minutes more to catch up with it.</p>
      </details>
      <hr />
      <blockquote>
        <p>Time and tide wait for no man.</p>
      </blockquote>
      <section className="footnotes" aria-label="Notes">
        <ol>
          <li id="note-1">
            The lowest water that the chart expects. H<sub>2</sub>O doesn’t read charts, so leave
            some room. <a href="#ref-1">Back to the text</a>
          </li>
        </ol>
      </section>
    </Prose>
  );
}
