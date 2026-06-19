
require("dotenv").config();
const express = require('express');
const multer = require("multer");
const cors = require('cors');
const rateLimit = require("express-rate-limit");
const firebaseAuth = require("./middlewares/firebaseAuth");

const app = express();

// Trust the first proxy (required for cloud deployment behind load balancers)
// Without this, the rate limiter would see all traffic coming from the cloud provider's internal IP.
app.set('trust proxy', 1);
const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// Set up rate limiters
const generalLimiter = rateLimit({
    windowMs: 1 * 60 * 1000, // 1 minute
    max: 300, // Limit each IP to 300 requests per `window` (here, per minute)
    message: { error: "Too many requests from this IP, please try again after a minute" },
    standardHeaders: true,
    legacyHeaders: false,
});

const authLimiter = rateLimit({
    windowMs: 1 * 60 * 1000, // 1 minute
    max: 20, // Limit each IP to 20 auth requests per minute
    message: { error: "Too many authentication attempts from this IP, please try again after a minute" },
    standardHeaders: true,
    legacyHeaders: false,
});

// Apply rate limiting
app.use(generalLimiter);
app.use("/api/auth", authLimiter);


require("./routes/auth")(app);
require("./routes/owners")(app);
require("./routes/doctors")(app);
require("./routes/licenses")(app);
require("./routes/cattles")(app);
require("./routes/qualifications")(app);
require("./routes/uploads")(app);
require("./routes/cattle_feed")(app);
require("./routes/cattle_milk")(app);
require("./routes/diet_plan")(app);
require("./routes/appointments")(app);
require("./routes/notifications")(app);
require("./routes/ratings")(app);
require("./routes/admin")(app);
app.get("/", (req, res) => {
    res.status(200).json({ status: "OK", service: "bn_app backend" });
});

app.listen(port, () => {
    console.log(`Server listening at http://localhost:${port}`);
});
