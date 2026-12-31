function toLabel(name) {
    return String(name)
        .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
        .replace(/[_-]+/g, " ")
        .replace(/^./, (ch) => ch.toUpperCase());
}

/**
 * Converts a Frictionless `datapackage.json` resource (`raka`) into the
 * `{ columnName, label }` array expected by `json-renderers-build-table`.
 * Primary-key fields are excluded automatically.
 */
export function columnsFromRaka(raka) {
    const fields = raka?.schema?.fields;
    if (!Array.isArray(fields)) return [];

    const pkFields = new Set(
        Array.isArray(raka.schema.primaryKey)
            ? raka.schema.primaryKey
            : raka.schema.primaryKey
                ? [raka.schema.primaryKey]
                : []
    );

    return fields
        .filter((field) => field?.name && !pkFields.has(field.name))
        .map((field) => ({
            columnName: field.name,
            label: field.title || toLabel(field.name),
            type: field.type
        }));
}

/**
 * Ensures every configured column key exists on each row (defaulting
 * `undefined` / `null` to `""`) so upstream renderers never print `${rowValue}`.
 */
export function normalizeRows(rows = [], columns = []) {
    if (!Array.isArray(rows) || columns.length === 0) return Array.isArray(rows) ? rows : [];
    const keys = columns.map((col) => col?.columnName ?? col?.key).filter(Boolean);

    return rows.map((row) => {
        const copy = { ...row };
        for (const key of keys) {
            if (copy[key] === undefined || copy[key] === null) {
                copy[key] = "";
            }
        }
        return copy;
    });
}
