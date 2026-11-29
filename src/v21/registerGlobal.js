import meta from "./meta.js";

/** Registers the active Table class on globalThis.ks.jsonToDom.table. */
export const registerGlobal = (Table) => {
    if (typeof globalThis === "undefined" || !Table) return;

    globalThis.ks ??= {};
    globalThis.ks.jsonToDom ??= {};
    globalThis.ks.jsonToDom.table ??= {};
    globalThis.ks.jsonToDom.table.class = { meta, Table };
};

export default registerGlobal;
