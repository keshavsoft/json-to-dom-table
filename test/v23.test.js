import test from "node:test";
import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  columnsFromRaka,
  normalizeRows
} from "../src/v23/adapters/raka.js";
import {
  hookTableClick,
  stampActionAttrs,
  createDefaultHandlers
} from "../src/v23/events/index.js";

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function makeElement(tag, { attrs = {}, parent = null } = {}) {
  const listeners = new Map();
  const classes = new Set();
  const children = [];

  const el = {
    tagName: tag.toUpperCase(),
    parent,
    children,
    textContent: "",
    dataset: {},
    classList: {
      add: (c) => classes.add(c),
      remove: (c) => classes.delete(c),
      contains: (c) => classes.has(c)
    },
    getAttribute: (k) => (k in attrs ? attrs[k] : null),
    setAttribute: (k, v) => {
      attrs[k] = String(v);
      if (k.startsWith("data-")) {
        const camel = k.slice(5).replace(/-([a-z])/g, (_, ch) => ch.toUpperCase());
        el.dataset[camel] = String(v);
      }
    },
    hasAttribute: (k) => k in attrs,
    addEventListener: (type, fn) => {
      if (!listeners.has(type)) listeners.set(type, []);
      listeners.get(type).push(fn);
    },
    listenerCount: (type) => listeners.get(type)?.length ?? 0,
    dispatchClick: (target = el) => {
      const event = { target, defaultPrevented: false, preventDefault() { this.defaultPrevented = true; } };
      for (const fn of listeners.get("click") ?? []) fn(event);
      return event;
    },
    matches: (selector) => {
      if (selector === "[data-ks-action]") return "data-ks-action" in attrs;
      if (selector === "table") return el.tagName === "TABLE";
      if (selector === "tr") return el.tagName === "TR";
      if (selector === "tbody") return el.tagName === "TBODY";
      if (selector === ".ks-btn-edit") return classes.has("ks-btn-edit");
      if (selector === ".ks-btn-delete") return classes.has("ks-btn-delete");
      if (selector === ".ks-btn-show") return classes.has("ks-btn-show");
      if (selector === "thead th[data-role='sortable-header']") return el.tagName === "TH" && attrs["data-role"] === "sortable-header";
      return false;
    },
    closest: (selector) => {
      let curr = el;
      while (curr) {
        if (curr.matches(selector)) return curr;
        curr = curr.parent;
      }
      return null;
    },
    querySelector: (selector) => {
      for (const child of children) {
        if (child.matches(selector)) return child;
        const found = child.querySelector(selector);
        if (found) return found;
      }
      return null;
    },
    querySelectorAll: (selector) => {
      const out = [];
      for (const child of children) {
        if (child.matches(selector)) out.push(child);
        out.push(...child.querySelectorAll(selector));
      }
      return out;
    },
    append: (...nodes) => {
      for (const n of nodes) {
        n.parent = el;
        children.push(n);
      }
    },
    replaceChildren: (...nodes) => {
      children.length = 0;
      el.append(...nodes);
    }
  };

  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, v);
  }

  return el;
}

test("src/v23 has zero imports from dom-primitive-* packages", async () => {
  const v23Dir = path.join(ROOT_DIR, "src", "v23");
  async function scan(dir) {
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        await scan(full);
      } else if (entry.name.endsWith(".js")) {
        const text = await readFile(full, "utf8");
        assert.doesNotMatch(text, /from\s+["']dom-primitive-/);
      }
    }
  }
  await scan(v23Dir);
});

test("hookTableClick delegates header, body (including nested icon), and footer controls cleanly", () => {
  const table = makeElement("table");
  const tbody = makeElement("tbody");
  const tr = makeElement("tr", { attrs: { "data-ks-id": "42" } });
  const td = makeElement("td");
  const editBtn = makeElement("button", { attrs: { "data-ks-action": "edit" } });
  const iconSpan = makeElement("span");
  const overrideBtn = makeElement("button", { attrs: { "data-ks-action": "delete", "data-ks-id": "99" } });
  const footerBtn = makeElement("button", { attrs: { "data-ks-action": "add" } });

  editBtn.append(iconSpan);
  td.append(editBtn, overrideBtn);
  tr.append(td);
  tbody.append(tr);
  table.append(tbody, footerBtn);

  const calls = [];
  hookTableClick(table, {
    edit: (ctx) => calls.push(["edit", ctx.id, ctx.row === tr, ctx.button === editBtn]),
    delete: (ctx) => calls.push(["delete", ctx.id, ctx.row === tr, ctx.button === overrideBtn]),
    add: (ctx) => calls.push(["add", ctx.id, ctx.row, ctx.button === footerBtn])
  });

  // Calling again replaces handlers without attaching a second listener
  assert.equal(table.listenerCount("click"), 1);
  hookTableClick(table, {
    edit: (ctx) => calls.push(["edit-v2", ctx.id]),
    delete: (ctx) => calls.push(["delete", ctx.id]),
    add: (ctx) => calls.push(["add", ctx.id])
  });
  assert.equal(table.listenerCount("click"), 1);

  table.dispatchClick(iconSpan);     // nested span inside edit button -> resolves tr data-ks-id="42"
  table.dispatchClick(overrideBtn);  // button data-ks-id="99" overrides tr id
  table.dispatchClick(footerBtn);    // footer button outside tr -> id=null
  table.dispatchClick(td);           // plain cell click -> ignored

  assert.deepEqual(calls, [
    ["edit-v2", "42"],
    ["delete", "99"],
    ["add", null]
  ]);
});

test("hookTableClick ignores clicks originating inside nested tables", () => {
  const outer = makeElement("table");
  const inner = makeElement("table");
  const innerBtn = makeElement("button", { attrs: { "data-ks-action": "delete", "data-ks-id": "7" } });
  inner.append(innerBtn);
  outer.append(inner);

  let called = false;
  hookTableClick(outer, { delete: () => { called = true; } });
  outer.dispatchClick(innerBtn);
  assert.equal(called, false);
});

test("stampActionAttrs stamps legacy buttons and row IDs, and createDefaultHandlers honors onDelete=false", () => {
  const tableEl = makeElement("table");
  const tbody = makeElement("tbody");
  const tr = makeElement("tr");
  const editBtn = makeElement("button");
  editBtn.classList.add("ks-btn-edit");
  const delBtn = makeElement("button");
  delBtn.classList.add("ks-btn-delete");
  tr.append(editBtn, delBtn);
  tbody.append(tr);
  tableEl.append(tbody);

  const tableModel = {
    data: [{ id: 101, voucherNumber: "VCH-1" }],
    state: [{ id: 101, voucherNumber: "VCH-1" }],
    columns: [{ columnName: "voucherNumber" }],
    actions: {
      onEdit: ({ id, record }) => { edited = [id, record.voucherNumber]; },
      onDelete: () => false
    }
  };

  let edited = null;
  stampActionAttrs(tableEl, { data: tableModel.state });
  assert.equal(editBtn.getAttribute("data-ks-action"), "edit");
  assert.equal(delBtn.getAttribute("data-ks-action"), "delete");
  assert.equal(tr.getAttribute("data-ks-id"), "101");

  hookTableClick(tableEl, createDefaultHandlers(tableModel));
  tableEl.dispatchClick(editBtn);
  assert.deepEqual(edited, ["101", "VCH-1"]);

  tableEl.dispatchClick(delBtn);
  assert.equal(tableModel.data.length, 1); // canceled because onDelete returned false
});

test("columnsFromRaka converts datapackage resource fields and normalizeRows fills missing optional keys", () => {
  const raka = {
    name: "vouchers",
    schema: {
      primaryKey: ["id"],
      fields: [
        { name: "id", type: "string" },
        { name: "voucherNumber", type: "string" },
        { name: "voucherDate", type: "date" },
        { name: "reference", type: "string" }
      ]
    }
  };

  const columns = columnsFromRaka(raka);
  assert.deepEqual(columns, [
    { columnName: "voucherNumber", label: "Voucher Number", type: "string" },
    { columnName: "voucherDate", label: "Voucher Date", type: "date" },
    { columnName: "reference", label: "Reference", type: "string" }
  ]);

  const rows = normalizeRows(
    [{ id: 1, voucherNumber: "VCH-1", voucherDate: "2026-12-31" }],
    columns
  );
  assert.equal(rows[0].reference, "");
});
