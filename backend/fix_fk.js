const db = require("./db");

async function fixFK() {
    try {
        await db.query(`ALTER TABLE med_logs DROP CONSTRAINT IF EXISTS med_logs_appointment_id_fkey;`);
        await db.query(`ALTER TABLE med_logs ADD CONSTRAINT med_logs_appointment_id_fkey FOREIGN KEY (appointment_id) REFERENCES doctors_appointments(id) ON DELETE RESTRICT;`);
        
        await db.query(`ALTER TABLE preg_logs DROP CONSTRAINT IF EXISTS preg_logs_appointment_id_fkey;`);
        await db.query(`ALTER TABLE preg_logs ADD CONSTRAINT preg_logs_appointment_id_fkey FOREIGN KEY (appointment_id) REFERENCES doctors_appointments(id) ON DELETE RESTRICT;`);
        
        await db.query(`ALTER TABLE vaccination_logs DROP CONSTRAINT IF EXISTS vaccination_logs_appointment_id_fkey;`);
        await db.query(`ALTER TABLE vaccination_logs ADD CONSTRAINT vaccination_logs_appointment_id_fkey FOREIGN KEY (appointment_id) REFERENCES doctors_appointments(id) ON DELETE RESTRICT;`);
        
        console.log("Fix complete!");
    } catch (err) {
        console.error("Error fixing FK:", err);
    } finally {
        process.exit();
    }
}

fixFK();
