import { bindEvents } from "dom-primitive-bindings";
import bindings from "./bindings.json" with { type: "json" };
import onSearch from "./search/index.js";

/** Registers delegated input events; the search folder identifies and processes its control. */
const hookInput = ({ container, getTable }) => {
    const onInput = (event) => {
        const table = getTable();
        if (!table) return;
        onSearch({ event, container, table });
    };

    bindEvents(container, bindings, { onInput });
};

export default hookInput;
