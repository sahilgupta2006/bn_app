const jwt = require("jsonwebtoken");
const crypto = require("crypto");

// Generate a random secret for document viewing tokens that changes every time the server starts.
// This is perfect because these tokens only need to last 60 seconds.
const DOC_JWT_SECRET = crypto.randomBytes(32).toString('hex');

const generateDocToken = (docPath) => {
    return jwt.sign({ docPath }, DOC_JWT_SECRET, { expiresIn: '5m' });
};

const docAuth = (req, res, next) => {
    const token = req.query.t;
    if (!token) {
        return res.status(401).json({ error: "Missing document token" });
    }

    try {
        const decoded = jwt.verify(token, DOC_JWT_SECRET);
        
        // Ensure the token was issued specifically for this document
        if (decoded.docPath !== req.path) {
            return res.status(403).json({ error: "Token does not match document" });
        }
        
        next();
    } catch (err) {
        return res.status(401).json({ error: "Invalid or expired document token" });
    }
};

module.exports = { generateDocToken, docAuth };
