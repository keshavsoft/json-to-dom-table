const tableHandlersMap = new WeakMap();

export function hookTableClick(table, handlers = {}) {
    if (!table || typeof table.addEventListener !== "function") return null;

    const alreadyBound = tableHandlersMap.has(table);
    tableHandlersMap.set(table, handlers);
    if (alreadyBound) return table;

    table.addEventListener("click", (event) => {
        const activeHandlers = tableHandlersMap.get(table);
        if (!activeHandlers) return;

        const button = event.target?.closest?.("[data-ks-action]");
        if (!button || button.closest?.("table") !== table) return;

        const action = button.dataset?.ksAction ?? button.getAttribute?.("data-ks-action");
        const handler = action ? activeHandlers[action] : undefined;
        if (typeof handler !== "function") return;

        const row = button.closest?.("tr") ?? null;
        const id = button.dataset?.ksId
            ?? button.getAttribute?.("data-ks-id")
            ?? row?.dataset?.ksId
            ?? row?.getAttribute?.("data-ks-id")
            ?? null;

        handler({ action, id, row, button, table, event });
    });

    return table;
}

export default hookTableClick;
