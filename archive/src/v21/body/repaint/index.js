import { runInstructions } from "dom-primitive-engine";
import instructions from "./instructions.json" with { type: "json" };
import syncTableBody from "../syncTableBody.js";

/** Repaints the existing tbody with the supplied table data. */
const repaintBody = ({ table, container, data, query = "" } = {}) => {
    if (!table || !container) return [];

    if (Array.isArray(data)) {
        table.data = data;
    }

    const targetTbody = runInstructions(container, instructions.findTableBody);
    return syncTableBody({ table, targetTbody, query });
};

export default repaintBody;
