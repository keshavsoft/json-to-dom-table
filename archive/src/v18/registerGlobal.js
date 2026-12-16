import meta from "./meta.js";

/**
 * Registers the `v17` table entry and active `build` alias on `globalThis.ks.jsonToDom.table`.
 */
export const registerGlobal = (Table) => {
    if (typeof globalThis === "undefined" || !Table) return;

    globalThis.ks ??= {};
    globalThis.ks.jsonToDom ??= {};
    globalThis.ks.jsonToDom.table ??= {};
    globalThis.ks.jsonToDom.table.class ??= { meta, Table };
};

export default registerGlobal;