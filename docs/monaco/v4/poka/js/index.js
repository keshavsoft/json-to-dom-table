import { columnsFromRaka, normalizeRows } from "../../../../dist/v24/min.js?v=24.1.1";
import { loadDeclarativeSources } from "../../definitions/js/sources.js";

const sourceKey = "json-to-dom-table:v4:source-packet";
const selectionKey = "json-to-dom-table:v4:definition-selection";
const sourceState = document.getElementById("sourceState");
const definitionPath = document.getElementById("definitionPath");
const baseName = document.getElementById("baseName");
const definitionInstructions = document.getElementById("definitionInstructions");
const baseButton = document.getElementById("baseButton");
const baseStepDetail = document.getElementById("baseStepDetail");
const restartButton = document.getElementById("restartButton");
const baseNotice = document.getElementById("baseNotice");
const stepList = document.getElementById("stepList");
const stepDetails = document.getElementById("stepDetails");
const tableTarget = document.getElementById("tableTarget");
const status = document.getElementById("status");

let prepared = null;
let selectedDefinition = null;
let table = null;
let wrapper = null;
let instructionSteps = [];
let stepButtons = [];
let nextStep = 0;
let baseReady = false;
let sortDirection = 1;
let lastSortedColumn = -1;

const setStatus = (message, isError = false) => {
    status.textContent = message;
    status.classList.toggle("text-danger", isError);
    status.classList.toggle("text-secondary", !isError);
};

const requireElement = (selector, label = selector) => {
    const element = table?.querySelector(selector);
    if (!element) throw new Error(`The selected base has no ${label}.`);
    return element;
};

const createPlaceholder = (row, label, cellTag = "td") => {
    const cell = document.createElement(cellTag);
    cell.colSpan = Math.max(prepared.columns.length, 1);
    cell.className = "base-placeholder";
    cell.textContent = label;
    row.append(cell);
};

const createBaseNode = (nodeSpec) => {
    if (!nodeSpec || typeof nodeSpec.tagName !== "string") {
        throw new Error("The selected declarative base contains an invalid node.");
    }
    const element = document.createElement(nodeSpec.tagName);
    for (const [name, value] of Object.entries(nodeSpec.attributes ?? {})) {
        element.setAttribute(name, nodeSpec.tagName === "table" && name === "id" ? "table" : String(value));
    }
    if (typeof nodeSpec.textContent === "string") element.textContent = nodeSpec.textContent;
    for (const childSpec of nodeSpec.children ?? []) {
        element.append(createBaseNode(childSpec));
    }
    return element;
};

const renderBase = () => {
    tableTarget.replaceChildren(createBaseNode(selectedDefinition.baseSpec));
    table = tableTarget.querySelector("#table");
    if (!table) throw new Error("The selected base did not create its table target.");
    wrapper = table.parentElement;

    const headerRow = table.querySelector('[data-role="table-header-row"]');
    if (headerRow) createPlaceholder(headerRow, "Header labels will come from Raka", "th");

    const tbody = table.querySelector('[data-role="table-body"]');
    if (tbody) {
        const row = document.createElement("tr");
        row.dataset.basePlaceholder = "true";
        createPlaceholder(row, "Rows will be added from the supplied JSON");
        tbody.append(row);
    }

    const footerRow = table.querySelector('[data-role="table-footer-row"]');
    if (footerRow) createPlaceholder(footerRow, "Footer area from the selected definition");

    baseNotice.hidden = true;
};

const sortBody = (columnIndex) => {
    const tbody = requireElement('[data-role="table-body"]', "table body");
    const column = prepared.columns[columnIndex];
    if (!column) throw new Error(`Column ${columnIndex + 1} is unavailable for sorting.`);
    sortDirection = lastSortedColumn === columnIndex ? sortDirection * -1 : 1;
    lastSortedColumn = columnIndex;

    const rows = Array.from(tbody.rows).filter((row) => !row.dataset.basePlaceholder);
    rows.sort((left, right) => {
        const a = JSON.parse(left.dataset.sortValues)[columnIndex] ?? "";
        const b = JSON.parse(right.dataset.sortValues)[columnIndex] ?? "";
        const result = column.type === "number" || column.type === "integer"
            ? Number(a) - Number(b)
            : String(a).localeCompare(String(b));
        return result * sortDirection;
    });
    rows.forEach((row) => tbody.append(row));
    const serialCells = Array.from(tbody.querySelectorAll(".serial-cell"));
    serialCells.forEach((cell, index) => {
        cell.textContent = String(index + 1);
    });
};

const addSearchToolbar = () => {
    if (wrapper.querySelector('[data-role="search-toolbar"]')) {
        throw new Error("The search toolbar already exists.");
    }
    const toolbar = document.createElement("div");
    toolbar.className = "row g-2 align-items-end mb-3";
    toolbar.dataset.role = "search-toolbar";

    for (const [role, className] of [
        ["search-label-slot", "col-md-auto"],
        ["search-helper-slot", "col-md"],
        ["search-input-slot", "col-md-5"]
    ]) {
        const slot = document.createElement("div");
        slot.className = className;
        slot.dataset.role = role;
        toolbar.append(slot);
    }
    wrapper.insertBefore(toolbar, table);
    return "Added the search toolbar frame before the table.";
};

const addSearchLabel = () => {
    const slot = wrapper.querySelector('[data-role="search-label-slot"]');
    if (!slot) throw new Error("Run the search toolbar instruction first.");
    const label = document.createElement("label");
    label.className = "form-label mb-1";
    label.htmlFor = "tableSearch";
    label.textContent = "Search table";
    slot.append(label);
    return "Added the search label.";
};

const addSearchHelper = () => {
    const slot = wrapper.querySelector('[data-role="search-helper-slot"]');
    if (!slot) throw new Error("Run the search toolbar instruction first.");
    const helper = document.createElement("small");
    helper.className = "text-secondary";
    helper.textContent = "Filter the visible table rows.";
    slot.append(helper);
    return "Added the search helper text.";
};

const addSearchInput = () => {
    const slot = wrapper.querySelector('[data-role="search-input-slot"]');
    if (!slot) throw new Error("Run the search toolbar instruction first.");
    const input = document.createElement("input");
    input.id = "tableSearch";
    input.className = "form-control form-control-sm";
    input.type = "search";
    input.placeholder = "Search rows";
    input.setAttribute("aria-label", "Search table rows");
    input.addEventListener("input", () => {
        const query = input.value.trim().toLocaleLowerCase();
        const tbody = table.querySelector('[data-role="table-body"]');
        tbody?.querySelectorAll("tr").forEach((row) => {
            if (row.dataset.basePlaceholder) return;
            row.hidden = !row.textContent.toLocaleLowerCase().includes(query);
        });
    });
    slot.append(input);
    return "Added the search input.";
};

const addSerialColumn = () => {
    const colgroup = table.querySelector('[data-role="table-colgroup"]');
    const headerRow = table.querySelector('[data-role="table-header-row"]');
    const tbody = table.querySelector('[data-role="table-body"]');
    if (!colgroup || !headerRow || !tbody) throw new Error("Serial columns require colgroup, header, and body sections.");

    const col = document.createElement("col");
    col.className = "serial-column";
    col.style.width = "4rem";
    colgroup.prepend(col);

    const header = document.createElement("th");
    header.className = "serial-column";
    header.scope = "col";
    header.textContent = "No.";
    headerRow.prepend(header);

    Array.from(tbody.rows).filter((row) => !row.dataset.basePlaceholder).forEach((row) => {
        const cell = document.createElement("td");
        cell.className = "serial-cell";
        row.prepend(cell);
    });
    table.querySelector('[data-role="table-footer-row"]')?.prepend(
        Object.assign(document.createElement("td"), { className: "serial-column" })
    );
    return "Added the serial column structure to the table sections.";
};

const showSerialValues = () => {
    const tbody = requireElement('[data-role="table-body"]', "table body");
    const rows = Array.from(tbody.rows).filter((row) => !row.dataset.basePlaceholder);
    if (!table.querySelector(".serial-column")) throw new Error("Run set-serial first.");
    rows.forEach((row, index) => {
        const cell = row.querySelector(".serial-cell");
        if (cell) cell.textContent = String(index + 1);
    });
    return `Displayed serial numbers for ${rows.length} rows.`;
};

const addActionColumn = (title, className) => {
    const colgroup = table.querySelector('[data-role="table-colgroup"]');
    const headerRow = table.querySelector('[data-role="table-header-row"]');
    const tbody = table.querySelector('[data-role="table-body"]');
    if (!colgroup || !headerRow || !tbody) throw new Error(`${title} actions require colgroup, header, and body sections.`);

    const col = document.createElement("col");
    col.className = className;
    col.style.width = "6rem";
    colgroup.append(col);

    const header = document.createElement("th");
    header.className = className;
    header.scope = "col";
    header.textContent = title;
    headerRow.append(header);

    Array.from(tbody.rows).filter((row) => !row.dataset.basePlaceholder).forEach((row) => {
        const cell = document.createElement("td");
        const button = document.createElement("button");
        button.className = "btn btn-outline-secondary btn-sm";
        button.type = "button";
        button.textContent = title;
        cell.append(button);
        row.append(cell);
    });
    table.querySelector('[data-role="table-footer-row"]')?.append(document.createElement("td"));
    return `Added the ${title.toLowerCase()} column to the table.`;
};

const buildColgroup = () => {
    const colgroup = requireElement('[data-role="table-colgroup"]', "colgroup");
    for (const column of prepared.columns) {
        const col = document.createElement("col");
        col.dataset.field = column.columnName;
        col.style.width = column.type === "number" || column.type === "integer" ? "9rem" : "15rem";
        colgroup.append(col);
    }
    return `Added widths for ${prepared.columns.length} Raka fields.`;
};

const buildHeader = (clickable = false) => {
    const row = requireElement('[data-role="table-header-row"]', "header row");
    row.replaceChildren();
    prepared.columns.forEach((column, index) => {
        const cell = document.createElement("th");
        cell.scope = "col";
        if (clickable) {
            const button = document.createElement("button");
            button.className = "table-sort-button";
            button.type = "button";
            button.textContent = column.label;
            button.addEventListener("click", () => sortBody(index));
            cell.append(button);
        } else {
            cell.textContent = column.label;
        }
        row.append(cell);
    });
    return clickable
        ? `Added sortable header cells for ${prepared.columns.length} fields.`
        : `Added header cells for ${prepared.columns.length} fields.`;
};

const buildBody = () => {
    const tbody = requireElement('[data-role="table-body"]', "table body");
    tbody.replaceChildren();
    for (const record of prepared.rows) {
        const row = document.createElement("tr");
        row.dataset.sortValues = JSON.stringify(prepared.columns.map((column) => record[column.columnName] ?? ""));
        for (const column of prepared.columns) {
            const cell = document.createElement("td");
            const value = record[column.columnName];
            cell.textContent = value === undefined || value === null ? "" : String(value);
            if (column.type === "number" || column.type === "integer") cell.classList.add("text-end");
            row.append(cell);
        }
        tbody.append(row);
    }
    return `Added ${prepared.rows.length} supplied rows.`;
};

const buildFooter = () => {
    const row = requireElement('[data-role="table-footer-row"]', "footer row");
    row.replaceChildren();
    const numericIndex = prepared.columns.findIndex((column) =>
        column.type === "number" || column.type === "integer"
    );
    const numericTotal = numericIndex < 0
        ? null
        : prepared.rows.reduce((total, record) => {
            const value = Number(record[prepared.columns[numericIndex].columnName]);
            return Number.isFinite(value) ? total + value : total;
        }, 0);

    prepared.columns.forEach((column, index) => {
        const cell = document.createElement("td");
        if (index === 0) cell.textContent = `${prepared.rows.length} records`;
        if (index === numericIndex && numericTotal !== null) {
            cell.textContent = new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 }).format(numericTotal);
            cell.classList.add("text-end");
        }
        row.append(cell);
    });
    return numericTotal === null
        ? `Added footer for ${prepared.rows.length} records.`
        : `Added footer for ${prepared.rows.length} records and its numeric total.`;
};

const instructionActions = {
    buildColgroup,
    buildHeader: () => buildHeader(false),
    buildHeaderClickable: () => buildHeader(true),
    buildBody,
    buildFooter,
    "options-search": addSearchToolbar,
    "search-show-label": addSearchLabel,
    "search-show-helper": addSearchHelper,
    "search-show-input": addSearchInput,
    "options-search-showLabel": addSearchLabel,
    "options-search-showHelper": addSearchHelper,
    "options-search-showInput": addSearchInput,
    "set-serial": addSerialColumn,
    "serial-show-serial": showSerialValues,
    "options-show-button": () => addActionColumn("Options", "options-column"),
    "options-show-edit-button": () => addActionColumn("Edit", "edit-column")
};

const createNode = (className, tagName, text) => {
    const element = document.createElement(tagName);
    if (className) element.className = className;
    if (text) element.textContent = text;
    return element;
};

const completeButton = (button, complete) => {
    button.disabled = true;
    button.classList.toggle("btn-success", complete);
    button.classList.toggle("btn-outline-primary", !complete);
    button.querySelector("strong").textContent = complete
        ? `✓ ${button.dataset.title}`
        : button.dataset.title;
};

const runBase = () => {
    if (!selectedDefinition.baseSpec) {
        setStatus(`Definition ${selectedDefinition.path} has no baseFromSpec; no table base can be created.`, true);
        return;
    }
    try {
        renderBase();
        baseReady = true;
        completeButton(baseButton, true);
        baseButton.setAttribute("aria-label", "Base completed");
        restartButton.disabled = false;
        baseStepDetail.textContent = selectedDefinition.definition.baseFromSpec;
        if (instructionSteps.length > 0) {
            const nextAction = instructionActions[instructionSteps[0].key];
            if (nextAction) {
                stepButtons[0].disabled = false;
                setStatus(`Created #table from ${selectedDefinition.definition.baseFromSpec}. Run Instruction 01.`);
                stepDetails.textContent = "Base created. The numbered instructions now follow the selected definition.";
            } else {
                setStatus(`Base created, but Poka has no handler for ${instructionSteps[0].key}.`, true);
            }
        } else {
            setStatus(`Created #table from ${selectedDefinition.definition.baseFromSpec}. No instructions are declared.`);
            stepDetails.textContent = "The selected definition contains a base but declares no instruction steps.";
        }
    } catch (error) {
        setStatus(`Unable to create the declared base: ${error.message}`, true);
    }
};

const restartFromBase = () => {
    tableTarget.replaceChildren();
    table = null;
    wrapper = null;
    baseReady = false;
    nextStep = 0;
    sortDirection = 1;
    lastSortedColumn = -1;
    completeButton(baseButton, false);
    baseButton.removeAttribute("aria-label");
    baseButton.disabled = !selectedDefinition?.baseSpec;
    stepButtons.forEach((button) => {
        completeButton(button, false);
        button.disabled = true;
    });
    restartButton.disabled = true;
    baseNotice.hidden = false;
    baseNotice.textContent = "The selected base has not been mounted yet. Click Base to create #table.";
    stepDetails.textContent = "Walkthrough reset. Click Base to recreate the selected table shell.";
    setStatus("Walkthrough reset. Run Base to start again.");
};

const runInstruction = (index) => {
    if (!baseReady || index !== nextStep) {
        setStatus("Run Base first, then follow the enabled instruction in order.", true);
        return;
    }
    const instruction = instructionSteps[index];
    const action = instructionActions[instruction.key];
    if (!action) {
        setStatus(`Poka has no handler for instruction "${instruction.key}".`, true);
        return;
    }
    try {
        const result = action();
        completeButton(stepButtons[index], true);
        nextStep += 1;
        const nextStepDefinition = instructionSteps[nextStep];
        if (nextStepDefinition) {
            if (!instructionActions[nextStepDefinition.key]) {
                stepDetails.textContent = `Clicked ${instruction.key}: ${result}`;
                setStatus(`Poka has no handler for the next instruction "${nextStepDefinition.key}".`, true);
                return;
            }
            stepButtons[nextStep].disabled = false;
            stepDetails.textContent =
                `Clicked ${instruction.key}: ${result} Next: Instruction ${String(nextStep + 1).padStart(2, "0")}.`;
            setStatus(`Instruction ${nextStep} of ${instructionSteps.length} complete.`);
        } else {
            stepDetails.textContent = `Clicked ${instruction.key}: ${result} All declared instructions are complete.`;
            setStatus(`Table built from ${selectedDefinition.path}.`);
        }
    } catch (error) {
        setStatus(`Unable to run instruction "${instruction.key}": ${error.message}`, true);
    }
};

const createInstructionButtons = () => {
    instructionSteps = Array.isArray(selectedDefinition.definition["instructions-type"])
        ? selectedDefinition.definition["instructions-type"]
        : (selectedDefinition.definition.instructions ?? []).map((key) => ({ type: "single", key }));

    stepButtons = instructionSteps.map((instruction, index) => {
        const titleText = `Instruction ${String(index + 1).padStart(2, "0")}`;
        const button = createNode("btn btn-outline-primary step-button", "button");
        button.type = "button";
        button.disabled = true;
        button.dataset.title = titleText;
        button.dataset.instruction = instruction.key;
        const number = createNode("step-index", "span", String(index + 1).padStart(2, "0"));
        const content = createNode("", "span");
        const title = createNode("", "strong", titleText);
        const details = createNode("", "small", instruction.key
            ? `${instruction.key} · ${instruction.type || "single"}`
            : `Missing instruction key · ${instruction.type || "single"}`);
        if (!instruction.key || !instructionActions[instruction.key]) {
            details.append(document.createTextNode(" · no visual handler available"));
        }
        content.append(title, details);
        button.append(number, content);
        button.addEventListener("click", () => runInstruction(index));
        return button;
    });
    stepList.replaceChildren(...stepButtons);
};

const readSource = () => {
    const sourceText = sessionStorage.getItem(sourceKey);
    const selectionText = sessionStorage.getItem(selectionKey);
    if (!sourceText) throw new Error("No Raka source packet was found. Return to Raka and send the inputs first.");
    if (!selectionText) throw new Error("No definition was selected. Return to Definitions and choose a table subkey.");
    const packet = JSON.parse(sourceText);
    const selection = JSON.parse(selectionText);
    if (packet?.version !== 1 || !packet.raka || !Array.isArray(packet.rows)) {
        throw new Error("The Raka source packet is incomplete.");
    }
    if (selection?.version !== 1 || typeof selection.path !== "string" || !selection.path.startsWith("table.")) {
        throw new Error("The selected definition path is incomplete.");
    }
    if (!Array.isArray(packet.raka.schema?.fields) || packet.raka.schema.fields.length === 0 ||
        packet.raka.schema.fields.some((field) => !field || typeof field.name !== "string" || !field.name.trim())) {
        throw new Error("Raka must contain named fields in a non-empty schema.fields array.");
    }
    if (packet.rows.some((row) => !row || typeof row !== "object" || Array.isArray(row))) {
        throw new Error("The Raka source packet contains an invalid row.");
    }
    return { packet, selection };
};

const start = async () => {
    try {
        const [{ definitions, spec }, { packet, selection }] = await Promise.all([
            loadDeclarativeSources(),
            Promise.resolve(readSource())
        ]);
        const definitionKey = selection.path.slice("table.".length);
        const definition = definitions.table?.[definitionKey];
        if (!definition) throw new Error(`Definition "${selection.path}" is not present in the CDN catalog.`);
        const steps = Array.isArray(definition["instructions-type"])
            ? definition["instructions-type"]
            : (definition.instructions ?? []).map((key) => ({ type: "single", key }));
        const baseSpec = definition.baseFromSpec ? spec[definition.baseFromSpec] : null;
        if (definition.baseFromSpec && !baseSpec) {
            throw new Error(`Base spec "${definition.baseFromSpec}" is not present in the CDN spec.`);
        }

        const columns = columnsFromRaka(packet.raka);
        if (columns.length === 0) throw new Error("Raka has no visible fields after excluding its primary key.");
        prepared = { columns, rows: normalizeRows(packet.rows, columns) };
        selectedDefinition = {
            path: selection.path,
            definition,
            baseSpec
        };
        instructionSteps = steps;

        definitionPath.textContent = selectedDefinition.path;
        baseName.textContent = definition.baseFromSpec || "No baseFromSpec";
        definitionInstructions.textContent = steps.length
            ? steps.map(({ key, type }) => `${key} (${type || "single"})`).join(" · ")
            : "No instruction steps declared.";
        sourceState.textContent = "Raka + CDN definition received";
        sourceState.classList.replace("text-bg-secondary", "text-bg-success");

        baseButton.dataset.title = "Base";
        restartButton.addEventListener("click", restartFromBase);
        if (baseSpec) {
            baseButton.disabled = false;
            baseButton.querySelector("small").textContent = definition.baseFromSpec;
            baseButton.addEventListener("click", runBase);
            restartButton.disabled = true;
            baseStepDetail.textContent = definition.baseFromSpec;
            baseNotice.textContent = "The selected base has not been mounted yet. Click Base to create #table.";
        } else {
            baseButton.disabled = true;
            baseButton.querySelector("strong").textContent = "Base · not declared";
            baseButton.querySelector("small").textContent = "No baseFromSpec in this definition.";
            baseNotice.textContent = `${selection.path} has no baseFromSpec, so Poka cannot mount a table shell for its instructions.`;
            stepDetails.textContent = "This definition declares instructions but no base. Choose a definition with a base to build a visible table.";
        }

        createInstructionButtons();
        if (baseSpec && steps.length) {
            stepDetails.textContent = `${steps.length} declared instructions are ready. Click Base to begin.`;
        }
        const unsupported = steps.find(({ key }) => !instructionActions[key]);
        if (unsupported) {
            setStatus(`Loaded ${selection.path}, but instruction "${unsupported.key}" has no visual handler.`, true);
        } else if (baseSpec) {
            setStatus(`Loaded ${steps.length} declared instructions. Run Base to start.`);
        } else {
            setStatus(`Loaded ${selection.path}; it does not declare a baseFromSpec.`, true);
        }
    } catch (error) {
        baseButton.disabled = true;
        setStatus(`Unable to start Poka: ${error.message}`, true);
        stepDetails.textContent = "Return to Raka and Definitions, then send a valid source and table definition.";
        console.error(error);
    }
};

start();
