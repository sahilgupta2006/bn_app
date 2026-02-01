
require("dotenv").config();

// MOCK IMPLEMENTATION
console.log("[MOCK] Firebase Admin SDK initialized with mock data");

const mockAuth = {
    verifyIdToken: async (token) => {
        console.log("[MOCK] verifying token:", token);
        return { uid: "mock_user_id", phone_number: "+919999999999" };
    },
    getUser: async (uid) => {
         return { uid, phoneNumber: "+919999999999" };
    }
};

const admin = {
    initializeApp: () => {},
    credential: {
        cert: () => {}
    },
    auth: () => mockAuth,
    // Add other services if needed
};

module.exports = admin;
