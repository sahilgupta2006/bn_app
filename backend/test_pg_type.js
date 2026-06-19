const db = require("./db");
async function test() {
    const client = await db.connect();
    const res = await client.query("SELECT 10::INTEGER as val");
    console.log("val type:", typeof res.rows[0].val, res.rows[0].val);
    const res2 = await client.query("SELECT 10::DECIMAL as val");
    console.log("decimal type:", typeof res2.rows[0].val, res2.rows[0].val);
    const res3 = await client.query("SELECT 10::BIGINT as val");
    console.log("bigint type:", typeof res3.rows[0].val, res3.rows[0].val);
    client.release();
    process.exit();
}
test();
