import syncTableBody from "../syncTableBody.js";
import stampActionAttrs from "../../events/stampActionAttrs.js";

/** Repaints the existing tbody with supplied table data and re-stamps `data-ks-action` / `data-ks-id`. */
const repaintBody = ({ table, container, data, query = "" } = {}) => {
    if (!table || !container) return [];

    if (Array.isArray(data)) {
        table.data = data;
    }

    const tableEl = container.tagName?.toLowerCase() === "table"
        ? container
        : container.querySelector?.("table");
    const targetTbody = tableEl?.querySelector?.("tbody") ?? null;
    const rendered = syncTableBody({ table, targetTbody, query });
    stampActionAttrs(tableEl, { data: rendered });
    return rendered;
};

export default repaintBody;
