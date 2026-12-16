import { bindEvents } from "dom-primitive-bindings";
import bindings from "./bindings.json" with { type: "json" };
import onSortHeader from "./sortHeader/index.js";
import onRowShow from "./rowShow/index.js";
import onRowEdit from "./rowEdit/index.js";
import onRowDelete from "./rowDelete/index.js";

const handlers = [onSortHeader, onRowShow, onRowEdit, onRowDelete];

/** Registers the container click listener and delegates control resolution to each control folder. */
const hookClick = ({ container, getTable }) => {
    const onClick = (event) => {
        const table = getTable();
        if (!table) return;
        for (const handler of handlers) {
            if (handler({ event, container, table })) break;
        }
    };

    bindEvents(container, bindings, { onClick });
};

export default hookClick;
