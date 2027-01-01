import { Table, columnsFromRaka, normalizeRows } from "../../../../dist/v24/min.js?v=24.1.1";

const channelId = new URLSearchParams(window.location.search).get("channel");
const channel = channelId ? new BroadcastChannel(channelId) : null;
const status = document.getElementById("status");
const details = document.getElementById("stepDetails");
const columnList = document.getElementById("columnList");
const columnCount = document.getElementById("columnCount");
const tableContainer = document.getElementById("tableContainer");
const schemaStep = document.getElementById("schemaStep");
const normalizeStep = document.getElementById("normalizeStep");
const renderStep = document.getElementById("renderStep");
const resetButton = document.getElementById("resetButton");

let payload = null;
let columns = null;
let normalizedRows = null;
let table = null;

const setStatus = (message, isError = false) => {
    status.textContent = message;
    status.classList.toggle("text-danger", isError);
};

const setStepButton = (button, enabled, completed = false) => {
    button.disabled = !enabled;
    button.classList.toggle("btn-success", completed);
    button.classList.toggle("btn-outline-primary", !completed);
};

const resetFlow = () => {
    columns = null;
    normalizedRows = null;
    table = null;
    columnList.replaceChildren();
    columnCount.textContent = "Not read";
    tableContainer.replaceChildren();
    document.getElementById("actionStatus").textContent = "";
    setStepButton(schemaStep, Boolean(payload));
    setStepButton(normalizeStep, false);
    setStepButton(renderStep, false);
    resetButton.disabled = !payload;
    details.textContent = payload
        ? "Raka inputs received. Start by reading the resource schema."
        : "Send the resource and records from Raka to begin.";
    setStatus(payload ? "Ready to inspect the Raka schema." : "Waiting for Raka…");
};

const readRaka = () => {
    try {
        columns = columnsFromRaka(payload.raka);
        if (columns.length === 0) {
            throw new Error("The Raka resource did not produce any visible columns.");
        }
        columnList.replaceChildren(...columns.map((column) => {
            const chip = document.createElement("span");
            chip.className = "field-chip";
            chip.textContent = `${column.label} · ${column.columnName}`;
            return chip;
        }));
        columnCount.textContent = `${columns.length} visible columns`;
        setStepButton(schemaStep, false, true);
        setStepButton(normalizeStep, true);
        details.textContent = `Found ${columns.length} columns. The resource primary key is kept for row actions and omitted from the visible columns.`;
        setStatus("Raka schema read.");
    } catch (error) {
        setStatus(`Unable to read Raka schema: ${error.message}`, true);
        console.error(error);
    }
};

const normalizeData = () => {
    try {
        normalizedRows = normalizeRows(payload.rows, columns);
        if (!Array.isArray(normalizedRows)) {
            throw new Error("The V24 normalizer did not return a row array.");
        }
        const filledValues = payload.rows.reduce((total, row) =>
            total + columns.filter((column) => row[column.columnName] === undefined || row[column.columnName] === null).length
        , 0);
        setStepButton(normalizeStep, false, true);
        setStepButton(renderStep, true);
        details.textContent = `${normalizedRows.length} records normalized; ${filledValues} missing cell value(s) filled with empty strings.`;
        setStatus("Records normalized.");
    } catch (error) {
        setStatus(`Unable to normalize records: ${error.message}`, true);
        console.error(error);
    }
};

const renderTable = () => {
    try {
        table = new Table({
            data: normalizedRows,
            raka: payload.raka,
            options: {
                options: {
                    showEditButton: true,
                    showDeleteButton: true
                }
            },
            actions: {
                onEdit: ({ record }) => {
                    document.getElementById("actionStatus").textContent =
                        `Edit action selected ${record?.voucherNumber ?? "a row"}.`;
                }
            }
        });
        const result = table.render({
            targetContainerId: "tableContainer",
            type: "simple"
        });
        if (result === null) {
            throw new Error("The table renderer did not mount into its target.");
        }
        setStepButton(renderStep, false, true);
        details.textContent = "V24 rendered the table. Use the row actions to exercise its delegated table events.";
        setStatus(`${normalizedRows.length} records rendered.`);
    } catch (error) {
        setStatus(`Unable to render table: ${error.message}`, true);
        console.error(error);
    }
};

schemaStep.addEventListener("click", readRaka);
normalizeStep.addEventListener("click", normalizeData);
renderStep.addEventListener("click", renderTable);
resetButton.addEventListener("click", resetFlow);

if (!channel) {
    setStatus("Open this page using Send to Poka from the Raka studio.", true);
} else {
    channel.addEventListener("message", (event) => {
        const message = event.data;
        if (message?.type !== "json-to-dom-table-render") return;
        if (!message.raka?.schema?.fields || !Array.isArray(message.rows)) {
            setStatus("Raka sent invalid table input.", true);
            return;
        }
        payload = { raka: message.raka, rows: message.rows };
        document.getElementById("resourceLabel").textContent =
            `Resource: ${payload.raka.name || "unnamed"} · ${payload.rows.length} records`;
        resetFlow();
    });
    channel.postMessage({ type: "poka-ready" });
}
