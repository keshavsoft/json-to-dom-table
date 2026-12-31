import { control as identifyControl } from "dom-primitive-controller";
import controlInstructions from "./controlInstructions.json" with { type: "json" };
import instructions from "./instructions.json" with { type: "json" };
import { dispatchRowSelection } from "../shared/rowTarget.js";

/**
 * Handles `.ks-btn-show` clicks: extracts row record, highlights the row, and notifies listeners.
 */
const handleRowShow = ({ matchElement, event, table }) => dispatchRowSelection({
    matchElement,
    event,
    table,
    instructions,
    rowClass: "table-primary",
    statusVerb: "Selected",
    callbackName: "onShow",
    eventName: "ks:table:show"
});

const onRowShow = ({ event, container, table }) => {
    const matchElement = identifyControl(event, controlInstructions);
    if (!matchElement || !container.contains(matchElement)) return false;
    handleRowShow({ matchElement, event, table });
    return true;
};

export default onRowShow;
