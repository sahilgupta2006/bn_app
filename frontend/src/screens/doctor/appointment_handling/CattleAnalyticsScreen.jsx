import AppText from "../../../components/AppText";
import CattlePlaceholder from "../../../components/placeholders/CattlePlaceholder";
import { useTranslation } from "react-i18next";

import { StyleSheet, ScrollView, View, Image } from "react-native";

export default function CattleAnalyticsScreen({ route }) {
    const { cattle } = route.params;
    const { t } = useTranslation();

    const feedData = Array.isArray(cattle.feed_data_thirty_days)
        ? cattle.feed_data_thirty_days
        : [];

    const milkData = Array.isArray(cattle.milk_data_thirty_days)
        ? cattle.milk_data_thirty_days
        : [];

    // 🔥 merge feed + milk by date + slot
    const combined = {};

    feedData.forEach((entry) => {
        const key = `${entry.date}_${entry.slot}`;

        combined[key] = {
            date: entry.date,
            slot: entry.slot,
            feed: entry.data || [],
            milk: null
        };
    });

    milkData.forEach((entry) => {
        const key = `${entry.date}_${entry.slot}`;

        if (!combined[key]) {
            combined[key] = {
                date: entry.date,
                slot: entry.slot,
                feed: [],
                milk: entry.data?.quantity_ml || 0
            };
        } else {
            combined[key].milk = entry.data?.quantity_ml || 0;
        }
    });

    const entries = Object.values(combined).sort(
        (a, b) => new Date(b.date) - new Date(a.date)
    );

    return (
        <ScrollView style={styles.container}>

            {/* HEADER */}
            <View style={styles.header}>
                <View style={styles.photoWrapper}>
                    <CattlePlaceholder style={{ position: "absolute", zIndex: 1 }} />
                    <Image source={{ uri: cattle.photo }} style={styles.image} />
                </View>

                <View style={{ flex: 1 }}>
                    <AppText style={styles.title}>
                        {cattle.name} ({cattle.type})
                    </AppText>
                    <AppText>{cattle.breed}</AppText>
                    <AppText>{t('dob_prefix')}{cattle.dob}</AppText>
                </View>
            </View>

            {/* DATA CARDS */}
            {entries.length === 0 ? (
                <View style={styles.card}>
                    <AppText>{t('no_data_available')}</AppText>
                </View>
            ) : (
                entries.map((item, index) => (
                    <View key={index} style={styles.card}>

                        <AppText style={styles.date}>
                            {item.date} • {item.slot}
                        </AppText>

                        {/* FEED */}
                        <View style={{ marginTop: 6 }}>
                            <AppText style={styles.sectionTitle}>{t('feed')}</AppText>

                            {item.feed.length === 0 ? (
                                <AppText style={styles.noData}>{t('no_feed_data')}</AppText>
                            ) : (
                                item.feed.map((f, i) => (
                                    <AppText key={i}>
                                        • {f.name}: {(f.quantity_g / 1000).toFixed(2)} kg
                                    </AppText>
                                ))
                            )}
                        </View>

                        {/* MILK */}
                        <View style={{ marginTop: 8 }}>
                            <AppText style={styles.sectionTitle}>{t('milk')}</AppText>

                            {item.milk === null ? (
                                <AppText style={styles.noData}>{t('no_milk_data')}</AppText>
                            ) : (
                                <AppText>
                                    {(item.milk / 1000).toFixed(2)} L
                                </AppText>
                            )}
                        </View>

                    </View>
                ))
            )}

        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        padding: 12,
        backgroundColor: "#F5F6FA"
    },
    header: {
        flexDirection: "row",
        alignItems: "center",
        marginBottom: 16
    },
    photoWrapper: {
        width: 90,
        height: 90,
        borderRadius: 16,
        backgroundColor: "#E2E8F0",
        overflow: "hidden",
        marginRight: 12,
        justifyContent: "center",
        alignItems: "center"
    },
    image: {
        width: "100%",
        height: "100%",
        position: "absolute",
        zIndex: 2
    },
    title: {
        fontSize: 18,
        fontWeight: "bold"
    },
    card: {
        backgroundColor: "white",
        padding: 12,
        borderRadius: 10,
        marginBottom: 10
    },
    date: {
        fontWeight: "bold",
        marginBottom: 4
    },
    sectionTitle: {
        fontWeight: "600",
        fontSize: 13
    },
    noData: {
        color: "#666",
        fontSize: 12
    }
});