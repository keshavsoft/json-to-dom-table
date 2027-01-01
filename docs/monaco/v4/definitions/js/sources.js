export const definitionsUrl =
    "https://cdn.jsdelivr.net/npm/declarative-definitions@1.13.3/src/v13/definitions.json";
export const specUrl =
    "https://cdn.jsdelivr.net/npm/declarative-spec@1.11.3/src/v11/spec.json";

const fetchJson = async (url, label) => {
    let response;
    try {
        response = await fetch(url);
    } catch (error) {
        throw new Error(`Could not fetch ${label}: ${error.message}`);
    }
    if (!response.ok) {
        throw new Error(`Could not fetch ${label}: HTTP ${response.status}.`);
    }
    try {
        return await response.json();
    } catch (error) {
        throw new Error(`Could not parse ${label}: ${error.message}`);
    }
};

export const loadDeclarativeSources = async () => {
    const [definitions, spec] = await Promise.all([
        fetchJson(definitionsUrl, "declarative definitions"),
        fetchJson(specUrl, "declarative base specs")
    ]);
    return { definitions, spec };
};
