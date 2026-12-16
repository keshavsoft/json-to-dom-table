import { bindEvents } from "dom-primitive-bindings";
import { control as identifyControl } from "dom-primitive-controller";
import bindings from "./bindings.json" with { type: "json" };
import controlInstructions from "./controlInstructions.json" with { type: "json" };
import onSortHeader from "./sortHeader/index.js";
import onRowShow from "./rowShow/index.js";
import onRowEdit from "./rowEdit/index.js";
import onRowDelete from "./rowDelete/index.js";

/**
 * Hooks the delegated click event and identifies its originating table control.
 */
const hookClick = ({ container, getTable }) => {
    const onClick = (event) => {
        const table = getTable();
        if (!table) return;

        const matchElement = identifyControl(event, controlInstructions);
        if (!matchElement || !container.contains(matchElement)) return;

        const handler = matchElement.matches?.("thead th[data-role='sortable-header']")
            ? onSortHeader
            : matchElement.matches?.(".ks-btn-show")
                ? onRowShow
                : matchElement.matches?.(".ks-btn-edit")
                    ? onRowEdit
                    : matchElement.matches?.(".ks-btn-delete")
                        ? onRowDelete
                        : null;

        if (handler) handler({ matchElement, event, container, table });
    };

    bindEvents(container, bindings, { onClick });
};

export default hookClick;
