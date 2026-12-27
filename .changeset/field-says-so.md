---
"glowyx-ui": patch
---

**Field** says in development when it holds a second control with a name or a label of its own. A Field has one name, one label and one check, so two ticked boxes `a` and `b` in one were sent as `b` twice, and a press on the label of the second ticked the first. The warning says what to do: a Field for each control, and a FieldItem for each option of a Radio Group or Checkbox Group. Its page shows how. In production nothing changes.
