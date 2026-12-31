import { control as identifyControl } from "dom-primitive-controller";
import controlInstructions from "./controlInstructions.json" with { type: "json" };
import instructions from "./instructions.json" with { type: "json" };
import { dispatchRowSelection } from "../shared/rowTarget.js";

/**
 * Handles `.ks-btn-edit` clicks: extracts row record, highlights the row for edit, and notifies listeners.
 */
const handleRowEdit = ({ matchElement, event, table }) => dispatchRowSelection({
    matchElement,
    event,
    table,
    instructions,
    rowClass: "table-warning",
    statusVerb: "Editing",
    callbackName: "onEdit",
    eventName: "ks:table:edit"
});

const onRowEdit = ({ event, container, table }) => {
    const matchElement = identifyControl(event, controlInstructions);
    if (!matchElement || !container.contains(matchElement)) return false;
    handleRowEdit({ matchElement, event, table });
    return true;
};

export default onRowEdit;
