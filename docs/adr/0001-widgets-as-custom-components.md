# Widgets are custom catalog components; the server recomputes their math

Each Widget is a single custom A2UI catalog component with typed props, implemented in our own React code. Its deterministic math lives in a shared TS module that the client and the server both import. The tutor only picks a Widget and fills its props and inputs, through three stage operations (`show_widget`, `patch_widget`, `clear_stage`). It never composes Widgets from basic-catalog primitives. When the learner's Widget Snapshot arrives, the server reads only the inputs and recomputes every output itself; it never trusts numbers the client computed.

## Considered Options

- **Tutor composes Widgets from basic-catalog primitives** (Slider, Text, Row) bound to the data model. Rejected: Widgets are the product's novelty, and the model can't reliably assemble rich, correct interactive pieces from primitives. The math would also end up in prompts instead of in trusted code.
- **Trust outputs computed on the client.** Rejected: the tutor would teach from numbers it can't verify. Recomputing on the server is cheap because the math is shared.
