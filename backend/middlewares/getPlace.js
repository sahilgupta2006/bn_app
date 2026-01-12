const { Client } = require("@googlemaps/google-maps-services-js");

const client = new Client({});

const MAPS_API_KEY = process.env.MAPS_API_KEY;

async function getPlaceName(req, res, next) {
    try {
        // If address already provided, skip
        if (req.body.address && req.body.address.trim() !== "") {
            return next();
        }

        const { location } = req.body;

        if (
            !location ||
            typeof location.lat !== "number" ||
            typeof location.lng !== "number"
        ) {
            return res.status(400).json({
                error: "LOCATION_REQUIRED",
            });
        }

        const response = await client.reverseGeocode({
            params: {
                latlng: {
                    lat: location.lat,
                    lng: location.lng,
                },
                key: MAPS_API_KEY,
            },
            timeout: 1000,
        });

        if (
            response.data.status !== "OK" ||
            response.data.results.length === 0
        ) {
            return res.status(400).json({
                error: "INVALID_LOCATION",
            });
        }

        const addressComponents =
            response.data.results[0].address_components;

        const locality = addressComponents.find(c =>
            c.types.includes("locality")
        );

        req.body.address = locality
            ? locality.long_name
            : "UNKNOWN";

        next();
    } catch (error) {
        console.error("Geocoding error:", error.message);
        return res.status(500).json({
            error: "GEOCODING_FAILED",
        });
    }
}

module.exports = getPlaceName;
