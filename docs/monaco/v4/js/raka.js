import initialRaka from "../data/raka.json" with { type: "json" };
import initialRows from "../data/rows.json" with { type: "json" };

const handoffKey = "json-to-dom-table:v4:source-packet";
const selectionKey = "json-to-dom-table:v4:definition-selection";
const status = document.getElementById("status");
const sendButton = document.getElementById("sendButton");

const setStatus = (message, isError = false) => {
    status.textContent = message;
    status.classList.toggle("text-danger", isError);
    status.classList.toggle("text-secondary", !isError);
};

const loadMonaco = () => new Promise((resolve, reject) => {
    window.require(["vs/editor/editor.main"], () => resolve(window.monaco), reject);
});

const parseInputs = (rakaEditor, rowsEditor) => {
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
        throw new Error("Rows must be a JSON array of row objects.");
    }
    return { raka, rows };
};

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
        const rakaEditor = monaco.editor.create(document.getElementById("rakaEditor"), {
            ...editorOptions,
            value: JSON.stringify(initialRaka, null, 2)
        });
        const rowsEditor = monaco.editor.create(document.getElementById("rowsEditor"), {
            ...editorOptions,
            value: JSON.stringify(initialRows, null, 2)
        });

        sendButton.disabled = false;
        setStatus("Edit the source inputs, then send them to Poka.");
        sendButton.addEventListener("click", () => {
            try {
                const packet = parseInputs(rakaEditor, rowsEditor);
                sessionStorage.removeItem(selectionKey);
                sessionStorage.setItem(handoffKey, JSON.stringify({
                    version: 1,
                    raka: packet.raka,
                    rows: packet.rows
                }));
                setStatus("Source packet ready. Opening Definitions.");
                window.location.assign("./definitions/");
            } catch (error) {
                setStatus(`Unable to send inputs: ${error.message}`, true);
            }
        });
    } catch (error) {
        setStatus(`Unable to initialize Raka inputs: ${error.message}`, true);
        console.error(error);
    }
};

start();
