import { useEffect, useState } from "react";
import { View, StyleSheet, ActivityIndicator, TouchableOpacity, ScrollView, Alert } from "react-native";
import AppText from "../../../components/AppText";
import { appointmentApi } from "../../../api/appointmentApi";

import CattlePlaceholder from "../../../components/placeholders/CattlePlaceholder";

import { Image } from "react-native";
import { useTranslation } from "react-i18next";

export default function ViewAppointmentRequest({ route, navigation }) {
    const { appointment_id } = route.params;
    const { t } = useTranslation();

    const [loading, setLoading] = useState(true);
    const [data, setData] = useState(null);

    const fetchData = async () => {
        try {
            const res = await appointmentApi.getAppointmentById(appointment_id, "doctor");
            const row = res.rows?.[0];
            // Alert.alert("test", JSON.stringify(row));
            setData(row);
        } catch (err) {
            console.log("Fetch error:", err);
        } finally {
            setLoading(false);
        }
    };

    const updateStatus = async (status) => {
        try {
            await appointmentApi.updateAppointmentStatus(appointment_id, {
                status,
                role: "doctor"
            });

            setData((prev) => ({
                ...prev,
                status
            }));
        } catch (err) {
            console.log("Update error:", err);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    if (loading) {
        return (
            <View style={styles.center}>
                <ActivityIndicator size="large" />
            </View>
        );
    }

    if (!data) {
        return (
            <View style={styles.center}>
                <AppText>{t('no_data_found')}</AppText>
            </View>
        );
    }

    const types = Array.isArray(data.appointment_types)
        ? data.appointment_types
        : [];

    const cattles = Array.isArray(data.cattles)
        ? data.cattles
        : [];

    return (
        <ScrollView style={styles.container}>

            {/* HEADER */}
            <View style={styles.headerCard}>
                <AppText style={styles.title}>{t('appointment_request')}</AppText>
                <AppText style={styles.status}>{data.status}</AppText>
            </View>

            {/* META INFO */}
            <View style={styles.card}>
                <AppText style={styles.label}>{t('appointment_id')}</AppText>
                <AppText>{data.id}</AppText>

                <AppText style={styles.label}>{t('created_at')}</AppText>
                <AppText>{new Date(data.created_at).toLocaleString()}</AppText>

                <AppText style={styles.label}>{t('last_updated')}</AppText>
                <AppText>{new Date(data.updated_at).toLocaleString()}</AppText>
            </View>

            {/* OWNER INFO */}
            <View style={styles.card}>
                <AppText style={styles.sectionTitle}>{t('owner_label')}</AppText>

                <View style={styles.ownerRow}>
                    <View style={styles.ownerPhotoWrapper}>
                        
                        <AppText style={styles.initials}>{(data.owner?.full_name.split(" ")[0][0] || "")+(data.owner?.full_name.split(" ")[1][0] || "")}</AppText>
                        <Image
                            source={{ uri: data.owner?.profile_photo }}
                            style={styles.ownerImage}
                        />
                    </View>

                    <View style={{ flex: 1 }}>
                        <AppText style={styles.ownerName}>
                            {data.owner?.full_name}
                        </AppText>

                        <AppText style={styles.ownerSub}>
                            {data.owner?.address}
                        </AppText>

                        {data.email && (
                            <AppText style={styles.ownerSub}>
                                {data.owner?.email}
                            </AppText>
                        )}
                    </View>
                </View>
            </View>

            {/* DESCRIPTION */}
            {data.description_text && (
                <View style={styles.card}>
                    <AppText style={styles.sectionTitle}>{t('description')}</AppText>
                    <AppText>{data.description_text}</AppText>
                </View>
            )}

            {/* APPOINTMENT TYPES */}
            <View style={styles.card}>
                <AppText style={styles.sectionTitle}>{t('appointment_types')}</AppText>
                {types.length === 0 ? (
                    <AppText>{t('no_types_available')}</AppText>
                ) : (
                    types.map((tItem, i) => (
                        <AppText key={i}>• {tItem}</AppText>
                    ))
                )}
            </View>

            {/* CATTLES */}
            <View style={styles.card}>
                <AppText style={styles.sectionTitle}>{t('cattles')}</AppText>

                {cattles.length === 0 ? (
                    <AppText>{t('no_cattle_data')}</AppText>
                ) : (
                    cattles.map((c, i) => (
                        <TouchableOpacity key={i} style={styles.cattleCard}
                        onPress={() => {
                            navigation.navigate("CattleAnalyticsScreen", {
                                cattle: c
                            })
                        }}>

                            <View style={styles.cattleRow}>
                                <View style={styles.ownerPhotoWrapper}>
                                    <CattlePlaceholder style={{position: "absolute", zIndex: 1}} />
                                    <Image
                                        source={{ uri: c.photo }}
                                        style={styles.ownerImage}
                                    />
                                </View>

                                <View style={{ flex: 1 }}>
                                    <AppText style={styles.cattleTitle}>
                                        {c.name} ({c.type})
                                    </AppText>

                                    <AppText>{c.breed}</AppText>

                                    <AppText>{t('dob_prefix')}{c.dob}</AppText>
                                </View>
                            </View>

                        </TouchableOpacity>
                    ))
                )}
            </View>

            {/* ACTIONS */}
            {data.status === "PENDING" && (
                <View style={styles.actions}>
                    <TouchableOpacity
                        style={[styles.btn, styles.accept]}
                        onPress={() => updateStatus("ACCEPTED")}
                    >
                        <AppText style={styles.btnText}>{t('accept')}</AppText>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={[styles.btn, styles.reject]}
                        onPress={() => updateStatus("REJECTED")}
                    >
                        <AppText style={styles.btnText}>{t('reject')}</AppText>
                    </TouchableOpacity>
                </View>
            )}

        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        padding: 16,
        backgroundColor: "#F5F6FA"
    },
    center: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center"
    },
    headerCard: {
        backgroundColor: "#2563EB",
        padding: 16,
        borderRadius: 12,
        marginBottom: 16
    },
    title: {
        fontSize: 18,
        fontWeight: "bold",
        color: "white"
    },
    status: {
        marginTop: 4,
        color: "#E0E7FF",
        fontWeight: "600"
    },
    card: {
        backgroundColor: "white",
        padding: 14,
        borderRadius: 12,
        marginBottom: 14
    },
    sectionTitle: {
        fontWeight: "bold",
        marginBottom: 8
    },
    label: {
        fontSize: 12,
        color: "#666",
        marginTop: 6
    },
    cattleCard: {
        backgroundColor: "#F9FAFB",
        padding: 10,
        borderRadius: 8,
        marginBottom: 8
    },
    cattleTitle: {
        fontWeight: "600",
        marginBottom: 4
    },
    actions: {
        flexDirection: "row",
        marginTop: 10,
        marginBottom: 30
    },
    btn: {
        flex: 1,
        padding: 14,
        borderRadius: 10,
        alignItems: "center"
    },
    accept: {
        backgroundColor: "green",
        marginRight: 10
    },
    reject: {
        backgroundColor: "red"
    },
    btnText: {
        color: "white",
        fontWeight: "bold"
    },
    ownerRow: {
    flexDirection: "row",
    alignItems: "center"
},
ownerImage: {
    width: "100%",
    height: "100%",
    // borderRadius: 18,
    position: "absolute",
    zIndex: 2,
    // backgroundColor: "white"
    // marginRight: 12
},
ownerName: {
    fontWeight: "bold",
    fontSize: 16
},
ownerSub: {
    color: "#666",
    fontSize: 12
},

cattleRow: {
    flexDirection: "row",
    alignItems: "center"
},
cattleImage: {
    width: 50,
    height: 50,
    borderRadius: 8,
    marginRight: 10
},
ownerPhotoWrapper: {
    width: 100,
    height: 100,
    borderRadius: 18,
    backgroundColor: "#E2E8F0",
    overflow: "hidden",
    // marginBottom: 24,
    marginRight: 12,
    justifyContent: "center",
    alignItems :"center"
    // zIndex: 2,
    // position: "absolute"
},
initials: {
    zIndex: 1,
    alignItems: "center",
    justifyContent: "center",
    fontWeight :"bold",
    fontSize: 28
}
});