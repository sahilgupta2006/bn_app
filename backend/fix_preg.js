const db = require("./db");

async function fixPregLogs() {
    try {
        console.log("Dropping NOT NULL on bull_id...");
        await db.query(`ALTER TABLE preg_logs ALTER COLUMN bull_id DROP NOT NULL;`);
        console.log("Fix complete!");
    } catch (err) {
        console.error("Error fixing preg_logs:", err);
    } finally {
        process.exit();
    }
}

fixPregLogs();
