import initialRaka from "../data/raka.json" with { type: "json" };
import initialRows from "../data/rows.json" with { type: "json" };
import { columnsFromRaka, normalizeRows } from "../../../dist/v24/min.js?v=24.1.1";

const rakaEditorHost = document.getElementById("rakaEditor");
const rowsEditorHost = document.getElementById("rowsEditor");
const prepareButton = document.getElementById("prepareButton");
const resetButton = document.getElementById("resetButton");
const builtTable = document.getElementById("builtTable");
const status = document.getElementById("status");
const inputSummary = document.getElementById("inputSummary");
const stepDetails = document.getElementById("stepDetails");

const stepButtons = [
    document.getElementById("colgroupStep"),
    document.getElementById("headerStep"),
    document.getElementById("bodyStep"),
    document.getElementById("footerStep")
];
const sectionBadges = [
    document.getElementById("colgroupBadge"),
    document.getElementById("headerBadge"),
    document.getElementById("bodyBadge"),
    document.getElementById("footerBadge")
];

let rakaEditor;
let rowsEditor;
let prepared = null;
let nextStep = 0;

const setStatus = (message, isError = false) => {
    status.textContent = message;
    status.classList.toggle("text-danger", isError);
    status.classList.toggle("text-secondary", !isError);
};

const loadMonaco = () => new Promise((resolve, reject) => {
    window.require(["vs/editor/editor.main"], () => resolve(window.monaco), reject);
});

const primaryKeyNames = (raka) => {
    const primaryKey = raka?.schema?.primaryKey;
    return Array.isArray(primaryKey) ? primaryKey : primaryKey ? [primaryKey] : [];
};

const readInputs = () => {
    const raka = JSON.parse(rakaEditor.getValue());
    const rows = JSON.parse(rowsEditor.getValue());
    if (!raka || typeof raka !== "object" || Array.isArray(raka) ||
        !Array.isArray(raka.schema?.fields) || raka.schema.fields.length === 0) {
        throw new Error("Raka must contain a non-empty schema.fields array.");
    }
    if (raka.schema.fields.some((field) => !field || typeof field.name !== "string" || !field.name.trim())) {
        throw new Error('Every Raka field must have a non-empty "name".');
    }
    if (!Array.isArray(rows) || rows.some((row) => !row || typeof row !== "object" || Array.isArray(row))) {
        throw new Error("The data input must be an array of row objects.");
    }

    const columns = columnsFromRaka(raka);
    if (columns.length === 0) {
        throw new Error("Raka has no visible fields after excluding its primary key.");
    }
    return { raka, rows, columns, normalizedRows: normalizeRows(rows, columns) };
};

const setStepButton = (index, enabled, completed = false) => {
    const button = stepButtons[index];
    button.disabled = !enabled;
    button.classList.toggle("btn-success", completed);
    button.classList.toggle("btn-outline-primary", !completed);
};

const clearTableSections = () => {
    builtTable.querySelectorAll("colgroup, thead, tbody, tfoot").forEach((section) => section.remove());
    sectionBadges.forEach((badge) => badge.classList.remove("active"));
    stepButtons.forEach((_, index) => setStepButton(index, false));
    nextStep = 0;
};

const resetPipelineForInputChange = () => {
    if (!prepared) return;
    prepared = null;
    clearTableSections();
    resetButton.disabled = true;
    inputSummary.textContent = "Inputs changed; prepare them again before continuing.";
    stepDetails.textContent = "The old DOM stages were cleared because their source JSON changed.";
    setStatus("Inputs changed. Prepare them to start a fresh build.");
};

const prepareInputs = () => {
    clearTableSections();
    try {
        prepared = readInputs();
        const primaryKeys = primaryKeyNames(prepared.raka);
        inputSummary.textContent =
            `${prepared.raka.name || "Unnamed resource"} · ${prepared.columns.length} visible fields · ${prepared.rows.length} supplied rows · primary key ${primaryKeys.join(", ") || "not specified"}`;
        stepDetails.textContent =
            `Prepared Raka and ${prepared.rows.length} rows. The primary key remains in each record but is not a displayed column.`;
        setStepButton(0, true);
        resetButton.disabled = false;
        setStatus("Inputs are valid. Start with buildColgroup.");
    } catch (error) {
        prepared = null;
        resetButton.disabled = true;
        inputSummary.textContent = "Inputs need attention.";
        stepDetails.textContent = "Fix the JSON or schema issue, then prepare the inputs again.";
        setStatus(`Unable to prepare inputs: ${error.message}`, true);
    }
};

const addColgroup = () => {
    const colgroup = document.createElement("colgroup");
    for (const column of prepared.columns) {
        const col = document.createElement("col");
        col.dataset.field = column.columnName;
        col.style.width = column.type === "number" || column.type === "integer" ? "9rem" : "15rem";
        colgroup.append(col);
    }
    builtTable.append(colgroup);
    return `Added a colgroup with ${prepared.columns.length} widths derived from Raka fields.`;
};

const addHeader = () => {
    const thead = document.createElement("thead");
    const row = document.createElement("tr");
    for (const column of prepared.columns) {
        const cell = document.createElement("th");
        cell.scope = "col";
        cell.textContent = column.label;
        row.append(cell);
    }
    thead.append(row);
    builtTable.append(thead);
    return `Added the header using Raka titles or labels for ${prepared.columns.length} fields.`;
};

const addBody = () => {
    const tbody = document.createElement("tbody");
    for (const record of prepared.normalizedRows) {
        const row = document.createElement("tr");
        for (const column of prepared.columns) {
            const cell = document.createElement("td");
            const value = record[column.columnName];
            cell.textContent = value === undefined || value === null ? "" : String(value);
            if (column.type === "number" || column.type === "integer") {
                cell.classList.add("text-end");
            }
            row.append(cell);
        }
        tbody.append(row);
    }
    builtTable.append(tbody);
    return `Added ${prepared.normalizedRows.length} body rows from the supplied JSON data.`;
};

const addFooter = () => {
    const tfoot = document.createElement("tfoot");
    const row = document.createElement("tr");
    const numericIndex = prepared.columns.findIndex((column) =>
        column.type === "number" || column.type === "integer"
    );
    const numericTotal = numericIndex < 0
        ? null
        : prepared.normalizedRows.reduce((total, record) => {
            const value = Number(record[prepared.columns[numericIndex].columnName]);
            return Number.isFinite(value) ? total + value : total;
        }, 0);

    prepared.columns.forEach((column, index) => {
        const cell = document.createElement("td");
        if (index === 0) {
            cell.textContent = numericIndex > 0
                ? `${prepared.normalizedRows.length} records`
                : numericIndex === 0
                    ? `${prepared.normalizedRows.length} records · total`
                    : `${prepared.normalizedRows.length} records`;
        }
        if (index === numericIndex && numericTotal !== null) {
            cell.textContent = new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 }).format(numericTotal);
            cell.classList.add("text-end");
        }
        row.append(cell);
    });
    tfoot.append(row);
    builtTable.append(tfoot);
    return numericTotal === null
        ? `Added a footer with the record count (${prepared.normalizedRows.length}).`
        : `Added a footer with the record count and numeric total (${numericTotal}).`;
};

const stageActions = [addColgroup, addHeader, addBody, addFooter];
const stageNames = ["colgroup", "header", "body", "footer"];

stepButtons.forEach((button, index) => {
    button.addEventListener("click", () => {
        if (!prepared || index !== nextStep) {
            setStatus("Complete the enabled builder step in order.", true);
            return;
        }

        try {
            const detail = stageActions[index]();
            sectionBadges[index].classList.add("active");
            setStepButton(index, false, true);
            nextStep += 1;
            if (nextStep < stepButtons.length) {
                setStepButton(nextStep, true);
                stepDetails.textContent = `${detail} Next: build${stageNames[nextStep][0].toUpperCase()}${stageNames[nextStep].slice(1)}.`;
                setStatus(`${stageNames[index]} added.`);
            } else {
                stepDetails.textContent = `${detail} All four instructions are complete; the HTML table is assembled.`;
                setStatus("Table assembly complete.");
            }
        } catch (error) {
            setStatus(`Unable to add ${stageNames[index]}: ${error.message}`, true);
        }
    });
});

prepareButton.addEventListener("click", prepareInputs);
resetButton.addEventListener("click", () => {
    if (!prepared) return;
    clearTableSections();
    setStepButton(0, true);
    stepDetails.textContent = "The table shell is clear. Start again with buildColgroup.";
    setStatus("Steps reset. Prepared inputs are unchanged.");
});

const start = async () => {
    try {
        const monaco = await loadMonaco();
        monaco.languages.json.jsonDefaults.setDiagnosticsOptions({
            validate: true,
            allowComments: false,
            enableSchemaRequest: false
        });
        const editorOptions = {
            language: "json",
            theme: "vs",
            automaticLayout: true,
            minimap: { enabled: false },
            scrollBeyondLastLine: false,
            formatOnPaste: true,
            formatOnType: true,
            tabSize: 2
        };
        rakaEditor = monaco.editor.create(rakaEditorHost, {
            ...editorOptions,
            value: JSON.stringify(initialRaka, null, 2)
        });
        rowsEditor = monaco.editor.create(rowsEditorHost, {
            ...editorOptions,
            value: JSON.stringify(initialRows, null, 2)
        });
        rakaEditor.onDidChangeModelContent(resetPipelineForInputChange);
        rowsEditor.onDidChangeModelContent(resetPipelineForInputChange);
        prepareButton.disabled = false;
        inputSummary.textContent = "Two inputs are ready: Raka schema and supplied rows.";
        stepDetails.textContent = "Prepare the inputs, then click the four builder instructions in order.";
        setStatus("Ready to prepare Raka and data.");
    } catch (error) {
        setStatus(`Unable to initialize the V3 workspace: ${error.message}`, true);
        inputSummary.textContent = "Monaco could not start.";
        console.error(error);
    }
};

start();
