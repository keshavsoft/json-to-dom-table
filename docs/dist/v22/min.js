import e from "json-renderers-build-table";
import { bindEvents as t } from "dom-primitive-bindings";
import { control as n } from "dom-primitive-controller";
import { runInstructions as r } from "dom-primitive-engine";
import i from "declarative-spec";
import { rowOnColumn as a } from "json-transformer-funcs-two-dimensions";
import o from "@keshavsoft/json-to-tag";
// src/v22/meta.js
var s = {
	version: "1.21.0",
	description: "Folder-driven Table with an exposed body repaint operation"
}, c = (e) => {
	typeof globalThis < "u" && e && (globalThis.ks ??= {}, globalThis.ks.jsonToDom ??= {}, globalThis.ks.jsonToDom.table ??= {}, globalThis.ks.jsonToDom.table.class = {
		meta: s,
		Table: e
	});
}, l = [{
	event: "input",
	action: "onInput"
}], u = [{
	narration: "Identify the search input that originated the input event.",
	sourcePath: { fileName: "root" },
	func: "closest",
	arguments: { selector: "[data-role='search-input-slot'] input" }
}], d = {
	readSearchValue: [{
		narration: "Read the current query text from the matched search input.",
		sourcePath: { fileName: "root" },
		func: "readValue"
	}],
	findHelperBadge: [{
		narration: "Walk up to the enclosing search toolbar.",
		sourcePath: { fileName: "root" },
		func: "closest",
		arguments: { selector: "[data-role='search-toolbar']" }
	}, {
		narration: "Locate the helper badge element inside the search helper slot.",
		sourcePath: { fileName: "previous" },
		func: "querySelector",
		arguments: { selector: "[data-role='search-helper-slot'] > *" }
	}],
	findTableBody: [{
		narration: "Walk up to the enclosing table parent wrapper.",
		sourcePath: { fileName: "root" },
		func: "closest",
		arguments: { selector: "[data-role='table-parent']" }
	}, {
		narration: "Drill down to the live tbody element for that table.",
		sourcePath: { fileName: "previous" },
		func: "querySelector",
		arguments: { selector: "table tbody" }
	}]
}, f = ({ data: e = [], columns: t = [], query: n = "" } = {}) => {
	let r = n.trim().toLowerCase();
	if (!r) return e;
	let i = t.map((e) => e?.columnName ?? e?.key).filter(Boolean);
	return e.filter((e) => (i.length > 0 ? i.map((t) => e?.[t]) : Object.values(e ?? {})).some((e) => e != null && String(e).toLowerCase().includes(r)));
}, p = ({ rowSpecs: e = [], options: t = {} } = {}) => {
	t?.serial && e.forEach((e, t) => {
		let n = structuredClone(i.buildBodyCell);
		n.textContent = t + 1, e.children.unshift(n);
	});
	let n = t?.options;
	if (!n || typeof n != "object") return e;
	let r = [
		[n.showButton, i.optionsButtonCell],
		[n.showEditButton, i.optionsEditButtonCell],
		[n.showDeleteButton, i.optionsDeleteButtonCell]
	];
	for (let [t, n] of r) t === !0 && n && e.forEach((e) => e.children.push(structuredClone(n)));
	return e;
}, m = ({ data: e = [], columns: t = [], options: n = {} } = {}) => {
	let r = a({
		columns: t,
		data: e,
		columnSpec: i.buildBodyCell,
		rowSpec: i.buildBodyTr
	});
	return p({
		rowSpecs: r,
		options: n
	}), o(r) ?? [];
}, h = ({ table: e, targetTbody: t, badge: n = null, query: r = "", emptyStatusText: i = "Showing all records" } = {}) => {
	if (!e) return [];
	let a = f({
		data: e.data,
		columns: e.columns,
		query: r
	});
	if (e.state = a, n && (n.textContent = String(r).trim() ? `Showing ${a.length} of ${e.data.length} records` : i), t) {
		let n = m({
			data: a,
			columns: e.columns,
			options: e.options
		});
		t.replaceChildren(...n);
	}
	return a;
}, g = ({ event: e, container: t, table: i }) => {
	let a = n(e, u);
	if (!a || !t.contains(a)) return !1;
	let o = r(a, d.readSearchValue) ?? "", s = r(a, d.findHelperBadge);
	return h({
		table: i,
		targetTbody: r(a, d.findTableBody),
		badge: s,
		query: o
	}), !0;
}, _ = ({ container: e, getTable: n }) => {
	t(e, l, { onInput: (t) => {
		let r = n();
		r && g({
			event: t,
			container: e,
			table: r
		});
	} });
}, v = [{
	event: "click",
	action: "onClick"
}], y = [{
	narration: "Identify the clicked sortable header.",
	sourcePath: { fileName: "root" },
	func: "closest",
	arguments: { selector: "thead th[data-role='sortable-header']" }
}], b = {
	findHeaderCells: [{
		narration: "Walk up from the clicked column header to its enclosing thead.",
		sourcePath: { fileName: "root" },
		func: "closest",
		arguments: { selector: "thead" }
	}, {
		narration: "Collect all header cells in that thead row to refresh sort indicators.",
		sourcePath: { fileName: "previous" },
		func: "querySelectorAll",
		arguments: { selector: "th" }
	}],
	readSearchQuery: [
		{
			narration: "Walk up to the enclosing table parent container.",
			sourcePath: { fileName: "root" },
			func: "closest",
			arguments: { selector: "[data-role='table-parent']" }
		},
		{
			narration: "Locate the table search input if the search toolbar is rendered.",
			sourcePath: { fileName: "previous" },
			func: "querySelector",
			arguments: { selector: "[data-role='search-input-slot'] input" }
		},
		{
			narration: "Read any active search filter so sorting preserves filtered results.",
			sourcePath: { fileName: "previous" },
			func: "readValue"
		}
	],
	findHelperBadge: [{
		narration: "Walk up to the enclosing table parent container.",
		sourcePath: { fileName: "root" },
		func: "closest",
		arguments: { selector: "[data-role='table-parent']" }
	}, {
		narration: "Locate the helper badge element inside the search helper slot.",
		sourcePath: { fileName: "previous" },
		func: "querySelector",
		arguments: { selector: "[data-role='search-helper-slot'] > *" }
	}],
	findTableBody: [{
		narration: "Walk up to the enclosing table element.",
		sourcePath: { fileName: "root" },
		func: "closest",
		arguments: { selector: "table" }
	}, {
		narration: "Select the live tbody element for that table.",
		sourcePath: { fileName: "previous" },
		func: "querySelector",
		arguments: { selector: "tbody" }
	}]
}, x = ({ data: e, columnName: t, order: n } = {}) => (!Array.isArray(e) || e.length === 0 || !t || e.sort((e, r) => {
	let i = e?.[t], a = r?.[t];
	if (i == null && a == null) return 0;
	if (i == null) return 1;
	if (a == null) return -1;
	let o = Number(i), s = Number(a), c = i !== "" && a !== "" && !Number.isNaN(o) && !Number.isNaN(s) ? o - s : String(i).localeCompare(String(a), void 0, {
		numeric: !0,
		sensitivity: "base"
	});
	return n === "asc" ? c : -c;
}), e), S = ["table-primary", "table-warning"], C = (e = []) => e.map((e) => e?.columnName ?? e?.key).filter(Boolean), w = (e, t, n) => {
	typeof CustomEvent == "function" && typeof e?.dispatchEvent == "function" && e.dispatchEvent(new CustomEvent(t, {
		bubbles: !0,
		detail: n
	}));
}, T = (e = {}, t = []) => {
	let n = C(t);
	return (n.length > 0 ? n.map((t) => e?.[t]) : Object.values(e ?? {})).filter((e) => e != null && String(e).trim() !== "").slice(0, 2).map(String).join(" · ") || "record";
}, E = (e, t, n) => {
	e?.children && t?.classList && (Array.from(e.children).forEach((e) => {
		S.forEach((t) => e.classList?.remove?.(t));
	}), t.classList.add(n));
}, D = ({ matchElement: e, table: t, instructions: n }) => {
	let i = r(e, n.findRow), a = r(e, n.findTableBody);
	if (!i || !a) return null;
	let o = Array.from(a.children ?? []).indexOf(i), s = C(t.columns), c = t.options?.serial ? [null, ...s] : s, l = r(e, n.readRowValues, { columns: c }) ?? {};
	return {
		row: i,
		tbody: a,
		rowIndex: o,
		extractedRow: l,
		record: o >= 0 && t.state?.[o] ? t.state[o] : l,
		badge: n.findHelperBadge ? r(e, n.findHelperBadge) : null
	};
}, O = ({ matchElement: e, event: t, table: n, instructions: r, rowClass: i, statusVerb: a, callbackName: o, eventName: s }) => {
	let c = D({
		matchElement: e,
		table: n,
		instructions: r
	});
	if (!c) return null;
	if (E(c.tbody, c.row, i), c.badge) {
		let e = T(c.record, n.columns);
		c.badge.textContent = `${a}: ${e}`;
	}
	let l = {
		rowIndex: c.rowIndex,
		record: c.record,
		extractedRow: c.extractedRow,
		row: c.row,
		table: n
	};
	return n.actions?.[o]?.({
		event: t,
		matchElement: e,
		...l
	}), w(e, s, l), c;
}, k = ({ headerCells: e = [], sortColumn: t, sortOrder: n }) => {
	e.forEach((e) => {
		let r = e.dataset?.column ?? e.getAttribute?.("data-column"), i = e.querySelector?.("[data-role='sort-indicator']");
		r === t ? (e.setAttribute?.("data-sort-order", n), i && (i.textContent = n === "asc" ? "↑" : "↓")) : e.hasAttribute?.("data-sort-order") && (e.setAttribute?.("data-sort-order", "none"), i && (i.textContent = "⇅"));
	});
}, A = ({ matchElement: e, event: t, table: n }) => {
	let i = e?.dataset?.column ?? e?.getAttribute?.("data-column");
	if (!i) return;
	let a = n.sortColumn === i && n.sortOrder === "asc" ? "desc" : "asc";
	n.sortColumn = i, n.sortOrder = a, x({
		data: n.data,
		columnName: i,
		order: a
	}), k({
		headerCells: r(e, b.findHeaderCells) ?? [],
		sortColumn: i,
		sortOrder: a
	});
	let o = r(e, b.readSearchQuery) ?? "", s = r(e, b.findHelperBadge);
	h({
		table: n,
		targetTbody: r(e, b.findTableBody),
		badge: s,
		query: o
	});
	let c = {
		columnName: i,
		sortOrder: a,
		state: n.state,
		table: n
	};
	n.actions?.onSort?.({
		event: t,
		matchElement: e,
		...c
	}), w(e, "ks:table:sort", c);
}, j = ({ event: e, container: t, table: r }) => {
	let i = n(e, y);
	return !i || !t.contains(i) ? !1 : (A({
		matchElement: i,
		event: e,
		table: r
	}), !0);
}, M = [{
	narration: "Identify the clicked Show button.",
	sourcePath: { fileName: "root" },
	func: "closest",
	arguments: { selector: ".ks-btn-show" }
}], N = {
	findRow: [{
		narration: "Walk up from the Show button to its enclosing table row.",
		sourcePath: { fileName: "root" },
		func: "closest",
		arguments: { selector: "tr" }
	}],
	findTableBody: [{
		narration: "Walk up from the Show button to the enclosing tbody.",
		sourcePath: { fileName: "root" },
		func: "closest",
		arguments: { selector: "tbody" }
	}],
	readRowValues: [
		{
			narration: "Walk up from the Show button to its enclosing row.",
			sourcePath: { fileName: "root" },
			func: "closest",
			arguments: { selector: "tr" }
		},
		{
			narration: "Collect all cell elements inside that row.",
			sourcePath: { fileName: "previous" },
			func: "querySelectorAll",
			arguments: { selector: "td" }
		},
		{
			narration: "Map cell texts onto configured column keys.",
			sourcePath: { fileName: "previous" },
			func: "mapValues",
			arguments: { read: "text" }
		}
	],
	findHelperBadge: [{
		narration: "Walk up to the enclosing table parent wrapper.",
		sourcePath: { fileName: "root" },
		func: "closest",
		arguments: { selector: "[data-role='table-parent']" }
	}, {
		narration: "Locate the helper badge element inside the search helper slot.",
		sourcePath: { fileName: "previous" },
		func: "querySelector",
		arguments: { selector: "[data-role='search-helper-slot'] > *" }
	}]
}, P = ({ matchElement: e, event: t, table: n }) => O({
	matchElement: e,
	event: t,
	table: n,
	instructions: N,
	rowClass: "table-primary",
	statusVerb: "Selected",
	callbackName: "onShow",
	eventName: "ks:table:show"
}), F = ({ event: e, container: t, table: r }) => {
	let i = n(e, M);
	return !i || !t.contains(i) ? !1 : (P({
		matchElement: i,
		event: e,
		table: r
	}), !0);
}, I = [{
	narration: "Identify the clicked Edit button.",
	sourcePath: { fileName: "root" },
	func: "closest",
	arguments: { selector: ".ks-btn-edit" }
}], L = {
	findRow: [{
		narration: "Walk up from the Edit button to its enclosing table row.",
		sourcePath: { fileName: "root" },
		func: "closest",
		arguments: { selector: "tr" }
	}],
	findTableBody: [{
		narration: "Walk up from the Edit button to the enclosing tbody.",
		sourcePath: { fileName: "root" },
		func: "closest",
		arguments: { selector: "tbody" }
	}],
	readRowValues: [
		{
			narration: "Walk up from the Edit button to its enclosing row.",
			sourcePath: { fileName: "root" },
			func: "closest",
			arguments: { selector: "tr" }
		},
		{
			narration: "Collect all cell elements inside that row.",
			sourcePath: { fileName: "previous" },
			func: "querySelectorAll",
			arguments: { selector: "td" }
		},
		{
			narration: "Map cell texts onto configured column keys.",
			sourcePath: { fileName: "previous" },
			func: "mapValues",
			arguments: { read: "text" }
		}
	],
	findHelperBadge: [{
		narration: "Walk up to the enclosing table parent wrapper.",
		sourcePath: { fileName: "root" },
		func: "closest",
		arguments: { selector: "[data-role='table-parent']" }
	}, {
		narration: "Locate the helper badge element inside the search helper slot.",
		sourcePath: { fileName: "previous" },
		func: "querySelector",
		arguments: { selector: "[data-role='search-helper-slot'] > *" }
	}]
}, R = ({ matchElement: e, event: t, table: n }) => O({
	matchElement: e,
	event: t,
	table: n,
	instructions: L,
	rowClass: "table-warning",
	statusVerb: "Editing",
	callbackName: "onEdit",
	eventName: "ks:table:edit"
}), z = ({ event: e, container: t, table: r }) => {
	let i = n(e, I);
	return !i || !t.contains(i) ? !1 : (R({
		matchElement: i,
		event: e,
		table: r
	}), !0);
}, B = [{
	narration: "Identify the clicked Delete button.",
	sourcePath: { fileName: "root" },
	func: "closest",
	arguments: { selector: ".ks-btn-delete" }
}], V = {
	findRow: [{
		narration: "Walk up from the Delete button to its enclosing table row.",
		sourcePath: { fileName: "root" },
		func: "closest",
		arguments: { selector: "tr" }
	}],
	findTableBody: [{
		narration: "Walk up from the Delete button to the enclosing tbody.",
		sourcePath: { fileName: "root" },
		func: "closest",
		arguments: { selector: "tbody" }
	}],
	readRowValues: [
		{
			narration: "Walk up from the Delete button to its enclosing row.",
			sourcePath: { fileName: "root" },
			func: "closest",
			arguments: { selector: "tr" }
		},
		{
			narration: "Collect all cell elements inside that row.",
			sourcePath: { fileName: "previous" },
			func: "querySelectorAll",
			arguments: { selector: "td" }
		},
		{
			narration: "Map cell texts onto configured column keys.",
			sourcePath: { fileName: "previous" },
			func: "mapValues",
			arguments: { read: "text" }
		}
	],
	readSearchQuery: [
		{
			narration: "Walk up to the enclosing table parent container.",
			sourcePath: { fileName: "root" },
			func: "closest",
			arguments: { selector: "[data-role='table-parent']" }
		},
		{
			narration: "Locate the table search input if the search toolbar is rendered.",
			sourcePath: { fileName: "previous" },
			func: "querySelector",
			arguments: { selector: "[data-role='search-input-slot'] input" }
		},
		{
			narration: "Read any active search filter before repainting rows.",
			sourcePath: { fileName: "previous" },
			func: "readValue"
		}
	],
	findHelperBadge: [{
		narration: "Walk up to the enclosing table parent wrapper.",
		sourcePath: { fileName: "root" },
		func: "closest",
		arguments: { selector: "[data-role='table-parent']" }
	}, {
		narration: "Locate the helper badge element inside the search helper slot.",
		sourcePath: { fileName: "previous" },
		func: "querySelector",
		arguments: { selector: "[data-role='search-helper-slot'] > *" }
	}]
}, H = ({ table: e, context: t }) => {
	let n = e.data.indexOf(t.record);
	if (n >= 0) return n;
	let r = C(e.columns);
	return r.length > 0 ? e.data.findIndex((e) => r.every((n) => String(e?.[n] ?? "") === String(t.extractedRow?.[n] ?? ""))) : e.state === e.data ? t.rowIndex : -1;
}, U = ({ matchElement: e, event: t, table: n }) => {
	let i = D({
		matchElement: e,
		table: n,
		instructions: V
	});
	if (!i) return;
	let a = {
		rowIndex: i.rowIndex,
		record: i.record,
		extractedRow: i.extractedRow,
		row: i.row,
		table: n
	};
	if (n.actions?.onDelete?.({
		event: t,
		matchElement: e,
		...a
	}) === !1) return;
	let o = H({
		table: n,
		context: i
	});
	o >= 0 && n.data.splice(o, 1);
	let s = r(e, V.readSearchQuery) ?? "";
	h({
		table: n,
		targetTbody: i.tbody,
		badge: i.badge,
		query: s,
		emptyStatusText: `Showing ${n.data.length} records`
	}), w(e, "ks:table:delete", a);
}, W = [
	j,
	F,
	z,
	({ event: e, container: t, table: r }) => {
		let i = n(e, B);
		return !i || !t.contains(i) ? !1 : (U({
			matchElement: i,
			event: e,
			table: r
		}), !0);
	}
], G = ({ container: e, getTable: n }) => {
	t(e, v, { onClick: (t) => {
		let r = n();
		if (r) {
			for (let n of W) if (n({
				event: t,
				container: e,
				table: r
			})) break;
		}
	} });
}, K = /* @__PURE__ */ new WeakMap(), q = ({ targetContainerId: e, table: t } = {}) => {
	if (typeof document > "u" || !e || !t) return;
	let n = document.getElementById(e);
	if (!n) return;
	let r = K.has(n);
	if (K.set(n, t), r) return;
	let i = () => K.get(n);
	_({
		container: n,
		getTable: i
	}), G({
		container: n,
		getTable: i
	});
}, J = { findTableBody: [{
	narration: "Locate the table body inside this table container.",
	sourcePath: { fileName: "root" },
	func: "querySelector",
	arguments: { selector: "[data-role='table-parent'] table tbody" }
}] }, Y = ({ table: e, container: t, data: n, query: i = "" } = {}) => !e || !t ? [] : (Array.isArray(n) && (e.data = n), h({
	table: e,
	targetTbody: r(t, J.findTableBody),
	query: i
})), X = class {
	constructor({ data: e = [], columns: t = [], options: n = {}, actions: r = {} } = {}) {
		this.data = e, this.columns = t, this.options = n, this.actions = r, this.sortColumn = null, this.sortOrder = "none", this.state = e, this.targetContainerId = "";
	}
	render({ targetContainerId: t = "", type: n = "withFooter", appendPosition: r = "replace", autoHookEvents: i = !0 } = {}) {
		if (!t) return console.warn("[json-to-dom-table v21] Missing targetContainerId in render()."), null;
		this.sortColumn = null, this.sortOrder = "none", this.state = this.data, this.targetContainerId = t;
		let a = e({
			type: n,
			data: this.data,
			columns: this.columns,
			options: this.options,
			targetHtmlId: t,
			appendPosition: r,
			classToApply: ""
		});
		return i && q({
			targetContainerId: t,
			table: this
		}), a;
	}
	repaintBody({ data: e = this.data, query: t = "" } = {}) {
		if (typeof document > "u" || !this.targetContainerId) return [];
		let n = document.getElementById(this.targetContainerId);
		return n ? Y({
			table: this,
			container: n,
			data: e,
			query: t
		}) : [];
	}
};
// src/v22/index.js
c(X);
var Z = X;
export { X as Table, Z as default };
