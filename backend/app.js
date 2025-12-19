
require("dotenv").config();
const express = require('express');
const app = express();
const port = process.env.PORT || 3000;
app.use(express.json());

require("./routes/auth")(app);
require("./routes/owners")(app);
require("./routes/doctors")(app);
require("./routes/licenses")(app);
require("./routes/cattles")(app);
require("./routes/qualifications")(app);

app.get("/", (req, res) => {
    console.log("someone");
});

app.listen(port, '0.0.0.0', () => {
    console.log(`Server listening at http://localhost:${port}`);
});
