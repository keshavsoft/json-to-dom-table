import { bindEvents } from "dom-primitive-bindings";
import { control as identifyControl } from "dom-primitive-controller";
import bindings from "./bindings.json" with { type: "json" };
import controlInstructions from "./controlInstructions.json" with { type: "json" };
import onSearch from "./search/index.js";

/**
 * Hooks delegated input events and identifies the originating search control.
 */
const hookInput = ({ container, getTable }) => {
    const onInput = (event) => {
        const table = getTable();
        if (!table) return;

        const target = identifyControl(event, controlInstructions);
        if (!target || !container.contains(target)) return;

        onSearch({ target, event, container, table });
    };

    bindEvents(container, bindings, { onInput });
};

export default hookInput;
