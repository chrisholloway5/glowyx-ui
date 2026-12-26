import { Prose } from "glowyx-ui";

export default function ProseNumbered() {
  return (
    <Prose numbered divider="ornament">
      <h2>Using the workshop</h2>
      <p>Members can come at any time. The door opens with your card.</p>
      <h3>Before you start</h3>
      <p>Read the sheet that hangs beside the machine, also if you know it from another shop.</p>
      <h3>When you leave</h3>
      <p>Sweep the floor around your bench, and switch off the extraction last.</p>
      <h2>Borrowing tools</h2>
      <p>
        Hand tools can go home with you for a week, see <a href="#before">1.1</a> for the others.
      </p>
      <hr />
      <p>These rules hold from 1 March. The members changed them at the winter meeting.</p>
    </Prose>
  );
}
