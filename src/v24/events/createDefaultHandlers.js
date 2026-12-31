import sortRows from "../body/sortRows.js";
import syncTableBody from "../body/syncTableBody.js";
import stampActionAttrs from "./stampActionAttrs.js";

const ROW_HIGHLIGHT_CLASSES = ["table-primary", "table-warning"];

function getColumnKeys(columns = []) {
    return columns.map((col) => col?.columnName ?? col?.key).filter(Boolean);
}

function dispatchTableEvent(target, eventName, detail) {
    if (typeof CustomEvent !== "function" || typeof target?.dispatchEvent !== "function") return;
    target.dispatchEvent(new CustomEvent(eventName, { bubbles: true, detail }));
}

function formatSummary(record = {}, columns = []) {
    const keys = getColumnKeys(columns);
    const values = (keys.length > 0 ? keys.map((key) => record?.[key]) : Object.values(record ?? {}))
        .filter((val) => val !== undefined && val !== null && String(val).trim() !== "")
        .slice(0, 2)
        .map(String);
    return values.join(" · ") || "record";
}

function highlightRow(tbody, activeRow, className) {
    if (!tbody?.children || !activeRow?.classList) return;
    Array.from(tbody.children).forEach((tr) => {
        ROW_HIGHLIGHT_CLASSES.forEach((cls) => tr.classList?.remove?.(cls));
    });
    activeRow.classList.add(className);
}

function resolveRowContext({ id, row, table, tableEl }) {
    const tbody = row?.closest?.("tbody") ?? tableEl?.querySelector?.("tbody") ?? null;
    const rowIndex = tbody?.children && row ? Array.from(tbody.children).indexOf(row) : -1;

    let record = null;
    if (id !== null && id !== undefined) {
        record = table.state?.find?.((item) => String(item?.id) === String(id))
            ?? table.data?.find?.((item) => String(item?.id) === String(id))
            ?? null;
    }
    if (!record && rowIndex >= 0 && table.state?.[rowIndex]) {
        record = table.state[rowIndex];
    }

    const wrapper = tableEl?.closest?.("[data-role='table-parent']");
    const searchInput = wrapper?.querySelector?.("[data-role='search-input-slot'] input");
    const badge = wrapper?.querySelector?.("[data-role='search-helper-slot'] > *") ?? null;
    const query = searchInput?.value ?? "";

    return { tbody, rowIndex, record, badge, query };
}

function makeSelectionHandler({ table, rowClass, statusVerb, callbackName, eventName }) {
    return ({ action, id, row, button, table: tableEl, event }) => {
        const context = resolveRowContext({ id, row, table, tableEl });
        highlightRow(context.tbody, row, rowClass);

        if (context.badge && context.record) {
            context.badge.textContent = `${statusVerb}: ${formatSummary(context.record, table.columns)}`;
        }

        const detail = {
            action,
            id,
            rowIndex: context.rowIndex,
            record: context.record,
            row,
            table
        };

        table.actions?.[callbackName]?.({ event, matchElement: button, ...detail });
        dispatchTableEvent(button, eventName, detail);
    };
}

/**
 * Default repository of click handlers for `Table` (`show`, `edit`, `delete`, `sort`).
 * Consumers can override or extend any key via `table.actions` or custom `handlers`.
 */
export function createDefaultHandlers(table) {
    return {
        show: makeSelectionHandler({
            table,
            rowClass: "table-primary",
            statusVerb: "Selected",
            callbackName: "onShow",
            eventName: "ks:table:show"
        }),
        edit: makeSelectionHandler({
            table,
            rowClass: "table-warning",
            statusVerb: "Editing",
            callbackName: "onEdit",
            eventName: "ks:table:edit"
        }),
        delete: ({ action, id, row, button, table: tableEl, event }) => {
            const context = resolveRowContext({ id, row, table, tableEl });
            const detail = {
                action,
                id,
                rowIndex: context.rowIndex,
                record: context.record,
                row,
                table
            };

            const result = table.actions?.onDelete?.({ event, matchElement: button, ...detail });
            if (result === false || typeof result?.then === "function") {
                return;
            }

            const dataIndex = context.record
                ? table.data.indexOf(context.record)
                : (table.state === table.data ? context.rowIndex : -1);
            if (dataIndex >= 0) {
                table.data.splice(dataIndex, 1);
            }

            const rendered = syncTableBody({
                table,
                targetTbody: context.tbody,
                badge: context.badge,
                query: context.query,
                emptyStatusText: `Showing ${table.data.length} records`
            });
            stampActionAttrs(tableEl, { data: rendered });
            dispatchTableEvent(button, "ks:table:delete", detail);
        },
        sort: ({ button, table: tableEl, event }) => {
            const columnName = button?.dataset?.column ?? button?.getAttribute?.("data-column");
            if (!columnName) return;

            const nextOrder = table.sortColumn === columnName && table.sortOrder === "asc"
                ? "desc"
                : "asc";
            table.sortColumn = columnName;
            table.sortOrder = nextOrder;

            sortRows({ data: table.data, columnName, order: nextOrder });

            for (const th of tableEl.querySelectorAll?.("thead th[data-role='sortable-header']") ?? []) {
                const col = th.dataset?.column ?? th.getAttribute?.("data-column");
                const indicator = th.querySelector?.("[data-role='sort-indicator']");
                if (col === columnName) {
                    th.setAttribute?.("data-sort-order", nextOrder);
                    if (indicator) indicator.textContent = nextOrder === "asc" ? "↑" : "↓";
                } else {
                    th.setAttribute?.("data-sort-order", "none");
                    if (indicator) indicator.textContent = "⇅";
                }
            }

            const context = resolveRowContext({ id: null, row: null, table, tableEl });
            const rendered = syncTableBody({
                table,
                targetTbody: context.tbody,
                badge: context.badge,
                query: context.query
            });
            stampActionAttrs(tableEl, { data: rendered });

            const detail = { columnName, sortOrder: nextOrder, state: table.state, table };
            table.actions?.onSort?.({ event, matchElement: button, ...detail });
            dispatchTableEvent(button, "ks:table:sort", detail);
        }
    };
}

export default createDefaultHandlers;
