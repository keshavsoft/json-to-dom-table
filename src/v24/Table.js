import buildTable from "json-renderers-build-table";
import repaintBody from "./body/repaint/index.js";
import { columnsFromRaka, normalizeRows } from "./adapters/raka.js";
import {
    createDefaultHandlers,
    hookSearch,
    hookTableClick,
    stampActionAttrs
} from "./events/index.js";

/**
 * Config-driven Table renderer using a single delegated `click` listener on `<table>`
 * keyed by `data-ks-action` and accepting a Frictionless `datapackage.json` resource via `raka`.
 */
class Table {
    constructor({ data = [], raka = null, columns = [], options = {}, actions = {}, handlers = {} } = {}) {
        this.raka = raka;
        this.columns = raka ? columnsFromRaka(raka) : columns;
        this.data = normalizeRows(data, this.columns);
        this.options = options;
        this.actions = actions;
        this.handlers = handlers;
        this.sortColumn = null;
        this.sortOrder = "none";
        this.state = this.data;
        this.targetContainerId = "";
    }

    render({
        targetContainerId = "",
        type = "simple",
        appendPosition = "replace",
        autoHookEvents = true
    } = {}) {
        if (!targetContainerId) {
            console.warn("[json-to-dom-table v23] Missing targetContainerId in render().");
            return null;
        }

        this.sortColumn = null;
        this.sortOrder = "none";
        this.state = this.data;
        this.targetContainerId = targetContainerId;

        const dom = buildTable({
            type,
            data: this.data,
            columns: this.columns,
            options: this.options,
            targetHtmlId: targetContainerId,
            appendPosition,
            classToApply: ""
        });

        const container = typeof document !== "undefined"
            ? document.getElementById(targetContainerId)
            : null;
        const tableEl = container?.querySelector?.("table") ?? null;

        if (tableEl) {
            stampActionAttrs(tableEl, { data: this.state });
            if (autoHookEvents) {
                const actionHandlers = {
                    ...createDefaultHandlers(this),
                    ...this.handlers
                };
                hookTableClick(tableEl, actionHandlers, this.actions);
                hookSearch(container, this);
            }
        }

        return dom;
    }

    /** Updates the table data and repaints only its existing tbody. */
    repaintBody({ data = this.data, query = "" } = {}) {
        if (typeof document === "undefined" || !this.targetContainerId) return [];

        const container = document.getElementById(this.targetContainerId);
        if (!container) return [];

        const normalized = normalizeRows(data, this.columns);
        return repaintBody({ table: this, container, data: normalized, query });
    }
}

export { Table };
export default Table;
