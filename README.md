# json-to-dom-table

Data-package-driven Table renderer (`v23`) with a **single delegated `click` listener directly on `<table>`** keyed by `data-ks-action` — zero `dom-primitive-*` dependencies.

[![Version](https://img.shields.io/badge/version-23.0.0-0969da)](./package.json) [![npm version](https://img.shields.io/npm/v/json-to-dom-table)](https://www.npmjs.com/package/json-to-dom-table) [![GitHub Pages](https://img.shields.io/badge/docs-GitHub%20Pages-0969da)](https://keshavsoft.github.io/json-to-dom-table/) [![License: MIT](https://img.shields.io/badge/license-MIT-blue)](./package.json)

**[Docs (GitHub Pages)](https://keshavsoft.github.io/json-to-dom-table/)** · **[npm](https://www.npmjs.com/package/json-to-dom-table)** · **[GitHub](https://github.com/keshavsoft/json-to-dom-table)**

**[Monaco stories](https://keshavsoft.github.io/json-to-dom-table/monaco/)** · [V1: Raka to Poka](https://keshavsoft.github.io/json-to-dom-table/monaco/v1/) · [V2: Data Package CRUD](https://keshavsoft.github.io/json-to-dom-table/monaco/v2/) · [V3: Stepwise table assembly](https://keshavsoft.github.io/json-to-dom-table/monaco/v3/) · [V4: Raka → Definition → Poka](https://keshavsoft.github.io/json-to-dom-table/monaco/v4/) · [Studio source](./docs/monaco/)

---

## Core Idea (`v23`) — From `columns` to `raka`

We shifted away from hand-writing `columns` arrays. Pass your JSON `data` and a Frictionless `datapackage.json` resource (**`raka`**) straight in — see the [interactive v23 story on GitHub Pages](https://keshavsoft.github.io/json-to-dom-table/):

```js
import { Table } from "https://keshavsoft.github.io/json-to-dom-table/dist/v23/min.js";
import datapackage from "./datapackage.json" with { type: "json" };

const raka = datapackage.resources.find((item) => item.name === "vouchers");
const data = await (await fetch("/api/v1/vouchers")).json();

const table = new Table({
  data,
  raka,
  options: {
    options: {
      showEditButton: true,
      showDeleteButton: true
    }
  },
  actions: {
    onEdit: ({ id }) => {
      location.href = `create.html?id=${encodeURIComponent(id)}`;
    },
    onDelete: async ({ id, table }) => {
      if (!confirm(`Delete record ${id}?`)) return false;
      const res = await fetch(`/api/v1/vouchers/${encodeURIComponent(id)}`, { method: "DELETE" });
      if (res.ok) {
        const fresh = await (await fetch("/api/v1/vouchers")).json();
        table.repaintBody({ data: fresh });
      }
    }
  }
});

table.render({
  targetContainerId: "table-container",
  type: "simple"
});
```

### What `v23` Does Under the Hood
- **Adapts `raka` at the boundary:** `columnsFromRaka(raka)` reads `raka.schema.fields` (skipping `primaryKey`), and `normalizeRows(data, columns)` fills missing optional keys with `""`.
- **Single-listener delegation (`hookTableClick`):** hooks **one** `click` listener directly on `<table>` using `data-ks-action` and `data-ks-id` (with `WeakMap` duplicate-binding guard and nested-table isolation).
- **Async-safe `onDelete`:** returning `false` cancels deletion; returning a `Promise` (`async`) lets your `onDelete` handle the API call and call `table.repaintBody({ data: fresh })`.

---

## Standalone `hookTableClick` (Zero Dependencies)

If your HTML `<table>` is already rendered (e.g. by `html-create`), import `hookTableClick` by itself:

```js
import { hookTableClick } from "json-to-dom-table/hookTableClick";

hookTableClick(document.getElementById("table-tag-id"), {
  edit: ({ id }) => { ... },
  delete: ({ id }) => { ... }
});
```

---

## Examples (`v23`)

- [Vouchers (`raka` + `actions`)](./examples/v23/vouchers/)
- [Voucher Lines (`raka` + `actions`)](./examples/v23/voucherLines/)

## Tests & Build

```bash
npm test    # Runs the V23 and V24 regression suites
npm run build
```

## License

MIT — [KeshavSoft](https://github.com/keshavsoft)
