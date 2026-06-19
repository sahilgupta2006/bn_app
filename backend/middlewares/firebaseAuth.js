
const admin = require("../firebase");

async function firebaseAuth(req, res, next) {
    console.log("new user tryna log in");
    const authHeader = req.headers.authorization;

    if (!authHeader) {
        return res.status(401).json({error: "No token"});
    }

    const token = authHeader.split(" ")[1];

    try {
        const decoded = await admin.auth().verifyIdToken(token);

        req.firebaseUid = decoded.uid;
        req.phoneNumber = decoded.phone_number;
        req.email = decoded.email;

        next();
    } catch (error) {
        console.error(error);
        res.status(401).json({ error: "Invalid token" });
    }
};

module.exports = firebaseAuth;