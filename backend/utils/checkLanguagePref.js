const SUPPORTED_LANGUAGES = new Set([
    "en", // English
    "kn", // Kannada
    "tl", // Telugu
    "tm", // Tamil
    "od", // Odia
    "pj", // Punjabi
    "gj", // Gujarati
    "mh", // Marathi
    "hi", // Hindi
]);

function isValidLanguagePref(lang) {
    if (typeof lang !== "string") return false;

    return SUPPORTED_LANGUAGES.has(lang.toLowerCase());
}

module.exports = {
    isValidLanguagePref,
    SUPPORTED_LANGUAGES,
};
