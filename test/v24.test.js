import test from "node:test";
import assert from "node:assert/strict";
import dataPackage from "../docs/monaco/v2/data/datapackage.json" with { type: "json" };
import vouchers from "../docs/monaco/v2/data/vouchers.json" with { type: "json" };
import voucherLines from "../docs/monaco/v2/data/voucherLines.json" with { type: "json" };
import Table from "../src/v24/Table.js";
import { hookTableClick } from "../src/v24/events/hookTableClick.js";

function makeElement(tagName, attrs = {}, parent = null) {
    const listeners = new Map();
    const element = {
        tagName: tagName.toUpperCase(),
        attrs,
        parent,
        dataset: {},
        classList: [],
        getAttribute(name) {
            return this.attrs[name] ?? null;
        },
        addEventListener(type, listener) {
            const registered = listeners.get(type) ?? [];
            registered.push(listener);
            listeners.set(type, registered);
        },
        listenerCount(type) {
            return listeners.get(type)?.length ?? 0;
        },
        closest(selector) {
            let current = this;
            while (current) {
                if (selector === "[data-ks-action]" && current.getAttribute("data-ks-action") !== null) return current;
                if (selector === "tr" && current.tagName === "TR") return current;
                if (selector === "table" && current.tagName === "TABLE") return current;
                current = current.parent;
            }
            return null;
        },
        dispatchClick(target) {
            for (const listener of listeners.get("click") ?? []) listener({ target });
        }
    };

    for (const [name, value] of Object.entries(attrs)) {
        if (name.startsWith("data-")) {
            const key = name.slice(5).replace(/-([a-z])/g, (_, letter) => letter.toUpperCase());
            element.dataset[key] = value;
        }
    }

    return element;
}

test("V24 delegates nested action clicks and updates handlers without another listener", () => {
    const table = makeElement("table");
    const row = makeElement("tr", { "data-ks-id": "42" }, table);
    const button = makeElement("button", { "data-ks-action": "edit" }, row);
    const icon = makeElement("span", {}, button);
    const calls = [];

    hookTableClick(table, { edit: () => calls.push("old handler") });
    hookTableClick(table, {
        edit: (context) => calls.push([context.action, context.id, context.row, context.button])
    });

    assert.equal(table.listenerCount("click"), 1);
    table.dispatchClick(icon);
    assert.deepEqual(calls, [["edit", "42", row, button]]);
});

test("V2 voucher resources derive columns from Raka and keep the foreign-key sample consistent", () => {
    const vouchersResource = dataPackage.resources.find((resource) => resource.name === "vouchers");
    const linesResource = dataPackage.resources.find((resource) => resource.name === "voucherLines");
    assert.ok(vouchersResource);
    assert.ok(linesResource);

    const voucherTable = new Table({ data: vouchers, raka: vouchersResource });
    const lineTable = new Table({ data: voucherLines, raka: linesResource });
    assert.deepEqual(voucherTable.columns.map((column) => column.columnName), [
        "voucherNumber",
        "voucherDate",
        "reference"
    ]);
    assert.deepEqual(lineTable.columns.map((column) => column.columnName), [
        "voucherId",
        "accountName",
        "description",
        "amount"
    ]);
    assert.equal(lineTable.data[1].description, "");

    const parentIds = new Set(voucherTable.data.map((row) => row.id));
    assert.ok(lineTable.data.every((row) => parentIds.has(row.voucherId)));
});
