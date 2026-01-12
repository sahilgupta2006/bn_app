export default function getIndex(name) {
    const mappings = {
        "Grass": 1,
        "Hay": 2,
        "Straw": 3,
        "Silage": 4,

        "Grains": 5,
        "Maize": 6,
        "Sorghum": 7,

        "Soybean": 8,
        "Groundnut Cake": 9,
        "Rice Bran": 10,
        "Molasses": 11,

        "Water": 12,
        "Minerals Concentrate": 13,
        
        "Cattle Feed": 14
    };

    return mappings[name];
};