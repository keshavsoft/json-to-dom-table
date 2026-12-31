import syncTableBody from "../body/syncTableBody.js";
import stampActionAttrs from "./stampActionAttrs.js";

const containerTableMap = new WeakMap();

/**
 * Optional delegated `input` listener for the toolbar search box rendered by `buildTable()`.
 */
export function hookSearch(container, table) {
    if (!container || typeof container.addEventListener !== "function" || !table) return null;

    const alreadyBound = containerTableMap.has(container);
    containerTableMap.set(container, table);
    if (alreadyBound) return container;

    container.addEventListener("input", (event) => {
        const activeTable = containerTableMap.get(container);
        if (!activeTable) return;

        const input = event.target?.closest?.("[data-role='search-input-slot'] input");
        if (!input || !container.contains?.(input)) return;

        const tableEl = container.querySelector?.("table");
        const tbody = tableEl?.querySelector?.("tbody") ?? null;
        const badge = container.querySelector?.("[data-role='search-helper-slot'] > *") ?? null;
        const rendered = syncTableBody({
            table: activeTable,
            targetTbody: tbody,
            badge,
            query: input.value ?? ""
        });
        stampActionAttrs(tableEl, { data: rendered });
    });

    return container;
}

export default hookSearch;
