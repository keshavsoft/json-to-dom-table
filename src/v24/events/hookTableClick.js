export function hookTableClick(table, handlers = {}) {
    if (!table || typeof table.addEventListener !== "function") return null;

    table.addEventListener("click", (event) => {
        const localTarget = event.target;

        console.log("aaaaaaaaaaaa : ", localTarget);

    });

    return table;
}

export default hookTableClick;