const DEFAULT_SELECTOR_ACTIONS = [
    ["thead th[data-role='sortable-header']", "sort"],
    [".ks-btn-show", "show"],
    [".ks-btn-edit", "edit"],
    [".ks-btn-delete", "delete"]
];

/**
 * Stamps `data-ks-action` onto legacy controls emitted by `json-renderers-build-table`
 * (and `data-ks-id` onto `tbody tr` rows when records contain an `id` field).
 */
export function stampActionAttrs(tableEl, { data = [], selectorActions = DEFAULT_SELECTOR_ACTIONS } = {}) {
    if (!tableEl?.querySelectorAll) return tableEl;

    for (const [selector, action] of selectorActions) {
        for (const node of tableEl.querySelectorAll(selector)) {
            if (!node.getAttribute?.("data-ks-action")) {
                node.setAttribute?.("data-ks-action", action);
            }
        }
    }

    const tbody = tableEl.querySelector?.("tbody");
    if (tbody?.children && Array.isArray(data)) {
        Array.from(tbody.children).forEach((tr, index) => {
            const recordId = data[index]?.id;
            if (recordId !== undefined && recordId !== null && !tr.getAttribute?.("data-ks-id")) {
                tr.setAttribute?.("data-ks-id", String(recordId));
            }
        });
    }

    return tableEl;
}

export default stampActionAttrs;
