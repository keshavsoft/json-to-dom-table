import { control as identifyControl } from "dom-primitive-controller";
import { runInstructions } from "dom-primitive-engine";
import controlInstructions from "./controlInstructions.json" with { type: "json" };
import instructions from "./instructions.json" with { type: "json" };
import syncTableBody from "../../../body/syncTableBody.js";

/** Identifies the originating search control, extracts its context, and repaints the table body. */
const onSearch = ({ event, container, table }) => {
    const target = identifyControl(event, controlInstructions);
    if (!target || !container.contains(target)) return false;

    const query = runInstructions(target, instructions.readSearchValue) ?? "";
    const badge = runInstructions(target, instructions.findHelperBadge);
    const targetTbody = runInstructions(target, instructions.findTableBody);

    syncTableBody({ table, targetTbody, badge, query });
    return true;
};

export default onSearch;
