
require("dotenv").config();
const express = require('express');
const multer = require("multer");
const cors = require('cors');
const app = express();
const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

require("./routes/auth")(app);
require("./routes/owners")(app);
require("./routes/doctors")(app);
require("./routes/licenses")(app);
require("./routes/cattles")(app);
require("./routes/qualifications")(app);
require("./routes/uploads")(app);

app.get("/", (req, res) => {
    res.status(200).json({ status: "OK", service: "bn_app backend" });
});

app.listen(port, '0.0.0.0', () => {
    console.log(`Server listening at http://localhost:${port}`);
});
