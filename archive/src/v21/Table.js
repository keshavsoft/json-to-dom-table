import buildTable from "json-renderers-build-table";
import hookContainer from "./container/index.js";
import repaintBody from "./body/repaint/index.js";

/**
 * Config-driven Table model and DOM renderer with folder-driven delegated container listeners.
 */
class Table {
    constructor({ data = [], columns = [], options = {}, actions = {} } = {}) {
        this.data = data;
        this.columns = columns;
        this.options = options;
        this.actions = actions;
        this.sortColumn = null;
        this.sortOrder = "none";
        this.state = data;
        this.targetContainerId = "";
    }

    render({
        targetContainerId = "",
        type = "withFooter",
        appendPosition = "replace",
        autoHookEvents = true
    } = {}) {
        if (!targetContainerId) {
            console.warn("[json-to-dom-table v21] Missing targetContainerId in render().");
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

        if (autoHookEvents) {
            hookContainer({ targetContainerId, table: this });
        };

        return dom;
    };

    /** Updates the table data and repaints only its existing tbody. */
    repaintBody({ data = this.data, query = "" } = {}) {
        if (typeof document === "undefined" || !this.targetContainerId) return [];

        const container = document.getElementById(this.targetContainerId);
        if (!container) return [];

        return repaintBody({ table: this, container, data, query });
    };
};

export { Table };
export default Table;
