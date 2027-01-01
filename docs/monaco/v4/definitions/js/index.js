import { definitionsUrl, loadDeclarativeSources, specUrl } from "./sources.js";

const sourceKey = "json-to-dom-table:v4:source-packet";
const selectionKey = "json-to-dom-table:v4:definition-selection";
const definitionSelect = document.getElementById("definitionSelect");
const useDefinitionButton = document.getElementById("useDefinitionButton");
const definitionPath = document.getElementById("definitionPath");
const baseName = document.getElementById("baseName");
const instructionNames = document.getElementById("instructionNames");
const definitionJson = document.getElementById("definitionJson");
const baseJson = document.getElementById("baseJson");
const definitionSource = document.getElementById("definitionSource");
const status = document.getElementById("status");

let definitionsByKey = {};
let baseSpecs = {};

const setStatus = (message, isError = false) => {
    status.textContent = message;
    status.classList.toggle("text-danger", isError);
    status.classList.toggle("text-secondary", !isError);
};

const verifySourcePacket = () => {
    const source = sessionStorage.getItem(sourceKey);
    if (!source) throw new Error("No Raka source packet was found. Return to Raka and send the inputs first.");
    const packet = JSON.parse(source);
    if (packet?.version !== 1 || !packet.raka || !Array.isArray(packet.rows)) {
        throw new Error("The Raka source packet is incomplete. Return to Raka and send it again.");
    }
};

const instructionSteps = (definition) => {
    if (Array.isArray(definition["instructions-type"])) return definition["instructions-type"];
    if (Array.isArray(definition.instructions)) {
        return definition.instructions.map((key) => ({ type: "single", key }));
    }
    return [];
};

const renderSelection = () => {
    const key = definitionSelect.value;
    const definition = definitionsByKey[key];
    if (!definition) throw new Error(`Definition table.${key} is missing from the CDN catalog.`);

    const baseSpecName = definition.baseFromSpec;
    const steps = instructionSteps(definition);
    definitionPath.textContent = `table.${key}`;
    baseName.textContent = baseSpecName || "No baseFromSpec";
    instructionNames.textContent = steps.length
        ? steps.map((step, index) => `${index + 1}. ${step.key} (${step.type || "single"})`).join(" · ")
        : "No instructions declared";
    definitionJson.textContent = JSON.stringify(definition, null, 2);
    baseJson.textContent = baseSpecName && baseSpecs[baseSpecName]
        ? JSON.stringify(baseSpecs[baseSpecName], null, 2)
        : baseSpecName
            ? `The CDN spec does not contain "${baseSpecName}".`
            : "This definition does not declare a baseFromSpec.";

    if (!baseSpecName) {
        setStatus(`table.${key} declares no baseFromSpec. Poka will show that explicitly.`, true);
    } else if (!baseSpecs[baseSpecName]) {
        setStatus(`Base spec "${baseSpecName}" is not present in the CDN spec.`, true);
    } else {
        setStatus(`Loaded table.${key}. Review its base and ${steps.length} declared instruction steps.`);
    }
};

const start = async () => {
    try {
        verifySourcePacket();
        const { definitions, spec } = await loadDeclarativeSources();
        if (!definitions.table || typeof definitions.table !== "object" || Array.isArray(definitions.table)) {
            throw new Error("The CDN definitions JSON has no table main key.");
        }
        definitionsByKey = definitions.table;
        baseSpecs = spec;
        const tableKeys = Object.keys(definitionsByKey);
        if (tableKeys.length === 0) throw new Error("The CDN table main key has no subkeys.");

        definitionSource.replaceChildren();
        const definitionsLink = document.createElement("a");
        definitionsLink.href = definitionsUrl;
        definitionsLink.textContent = "declarative-definitions CDN";
        definitionsLink.target = "_blank";
        definitionsLink.rel = "noreferrer";
        const specLink = document.createElement("a");
        specLink.href = specUrl;
        specLink.textContent = "declarative-spec CDN";
        specLink.target = "_blank";
        specLink.rel = "noreferrer";
        definitionSource.append(
            definitionsLink,
            document.createTextNode(` · ${tableKeys.length} table subkeys · `),
            specLink
        );

        definitionSelect.replaceChildren(...tableKeys.map((key) => {
            const option = document.createElement("option");
            option.value = key;
            option.textContent = `table.${key}`;
            return option;
        }));
        definitionSelect.disabled = false;
        useDefinitionButton.disabled = false;
        renderSelection();
        definitionSelect.addEventListener("change", renderSelection);
        useDefinitionButton.addEventListener("click", () => {
            const key = definitionSelect.value;
            if (!definitionsByKey[key]) {
                setStatus(`Cannot send unknown table definition "${key}".`, true);
                return;
            }
            sessionStorage.setItem(selectionKey, JSON.stringify({
                version: 1,
                path: `table.${key}`
            }));
            setStatus(`Selected table.${key}. Opening Poka.`, false);
            window.location.assign("../poka/");
        });
    } catch (error) {
        definitionSelect.disabled = true;
        useDefinitionButton.disabled = true;
        setStatus(`Unable to load table definitions: ${error.message}`, true);
        console.error(error);
    }
};

start();
