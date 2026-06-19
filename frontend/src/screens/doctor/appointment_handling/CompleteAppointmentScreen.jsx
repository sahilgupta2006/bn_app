import React, { useState } from "react";
import { View, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert, ActivityIndicator } from "react-native";
import { useTranslation } from "react-i18next";
import AppText from "../../../components/AppText";
import { appointmentApi } from "../../../api/appointmentApi";

export default function CompleteAppointmentScreen({ route, navigation }) {
    const { appointment } = route.params;
    const { t } = useTranslation();

    const cattles = Array.isArray(appointment.cattles) ? appointment.cattles : [];
    
    // We will initialize a log form for each cattle in the appointment
    const initialLogs = cattles.reduce((acc, cattle) => {
        acc[cattle.id] = {
            cattle_id: cattle.id,
            log_type: "GEN_MED", // Default
            symptoms: "",
            diagnosis: "",
            treatment_type: "",
            vaccine_name: "",
            status: "INSEMINATED", // For pregnancy
        };
        return acc;
    }, {});

    const [logs, setLogs] = useState(initialLogs);
    const [submitting, setSubmitting] = useState(false);

    const updateLog = (cattleId, field, value) => {
        setLogs(prev => ({
            ...prev,
            [cattleId]: { ...prev[cattleId], [field]: value }
        }));
    };

    const handleSubmit = async () => {
        // Validation: For each cattle, check if required fields based on log_type are filled
        for (const cattle of cattles) {
            const log = logs[cattle.id];
            if (log.log_type === 'GEN_MED') {
                if (!log.symptoms.trim() || !log.diagnosis.trim() || !log.treatment_type.trim()) {
                    Alert.alert("Error", `Please fill all General Medicine fields for ${cattle.name}`);
                    return;
                }
            } else if (log.log_type === 'VACCINATION') {
                if (!log.vaccine_name.trim()) {
                    Alert.alert("Error", `Please provide a vaccine name for ${cattle.name}`);
                    return;
                }
            }
        }

        const logsArray = Object.values(logs);

        try {
            setSubmitting(true);
            await appointmentApi.completeAppointment(appointment.id, logsArray);
            Alert.alert("Success", "Appointment marked as completed successfully!");
            // Go back to the appointments screen (pop 2 screens if needed, or just pop)
            navigation.pop(2); 
        } catch (error) {
            console.error(error);
            Alert.alert("Error", error.error || error.message || "Failed to complete appointment.");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <ScrollView style={styles.container}>
            <View style={styles.header}>
                <AppText style={styles.title}>{t('complete_appointment', 'Complete Appointment')}</AppText>
                <AppText style={styles.subtitle}>{t('fill_reports', 'Fill out the medical logs for each cattle to complete the appointment.')}</AppText>
            </View>

            {cattles.map((cattle) => {
                const currentLog = logs[cattle.id];

                return (
                    <View key={cattle.id} style={styles.card}>
                        <AppText style={styles.cattleName}>{cattle.name} ({cattle.type})</AppText>
                        
                        <AppText style={styles.label}>{t('log_type', 'Log Type')}</AppText>
                        <View style={styles.tabsRow}>
                            {['GEN_MED', 'VACCINATION', 'PREGNANCY'].map(type => (
                                <TouchableOpacity 
                                    key={type} 
                                    style={[styles.tab, currentLog.log_type === type && styles.activeTab]}
                                    onPress={() => updateLog(cattle.id, 'log_type', type)}
                                >
                                    <AppText style={[styles.tabText, currentLog.log_type === type && styles.activeTabText]}>
                                        {type}
                                    </AppText>
                                </TouchableOpacity>
                            ))}
                        </View>

                        {currentLog.log_type === 'GEN_MED' && (
                            <View>
                                <AppText style={styles.label}>{t('treatment_type', 'Treatment Type')}</AppText>
                                <TextInput 
                                    style={styles.input} 
                                    placeholder={t('treatment_type_placeholder', 'e.g. Fever, Injury, Routine Check')}
                                    value={currentLog.treatment_type}
                                    onChangeText={(val) => updateLog(cattle.id, 'treatment_type', val)}
                                />

                                <AppText style={styles.label}>{t('symptoms', 'Symptoms')}</AppText>
                                <TextInput 
                                    style={[styles.input, styles.textArea]} 
                                    multiline 
                                    placeholder={t('symptoms_placeholder', 'Describe the symptoms...')}
                                    value={currentLog.symptoms}
                                    onChangeText={(val) => updateLog(cattle.id, 'symptoms', val)}
                                />

                                <AppText style={styles.label}>{t('diagnosis', 'Diagnosis & Prescription')}</AppText>
                                <TextInput 
                                    style={[styles.input, styles.textArea]} 
                                    multiline 
                                    placeholder={t('diagnosis_placeholder', 'Enter diagnosis and prescribed medicines...')}
                                    value={currentLog.diagnosis}
                                    onChangeText={(val) => updateLog(cattle.id, 'diagnosis', val)}
                                />
                            </View>
                        )}

                        {currentLog.log_type === 'VACCINATION' && (
                            <View>
                                <AppText style={styles.label}>{t('vaccine_name', 'Vaccine Name')}</AppText>
                                <TextInput 
                                    style={styles.input} 
                                    placeholder={t('vaccine_name_placeholder', 'e.g. FMD Vaccine')}
                                    value={currentLog.vaccine_name}
                                    onChangeText={(val) => updateLog(cattle.id, 'vaccine_name', val)}
                                />
                                <AppText style={styles.note}>{t('vaccination_cert_skip', 'Note: Certificate upload is skipped for now.')}</AppText>
                            </View>
                        )}

                        {currentLog.log_type === 'PREGNANCY' && (
                            <View>
                                <AppText style={styles.label}>{t('pregnancy_status', 'Pregnancy Status')}</AppText>
                                <View style={styles.tabsRow}>
                                    {['INSEMINATED', 'CONFIRMED', 'CALVED', 'FAILED'].map(status => (
                                        <TouchableOpacity 
                                            key={status} 
                                            style={[styles.tab, currentLog.status === status && styles.activeTab]}
                                            onPress={() => updateLog(cattle.id, 'status', status)}
                                        >
                                            <AppText style={[styles.tabText, currentLog.status === status && styles.activeTabText]}>
                                                {status}
                                            </AppText>
                                        </TouchableOpacity>
                                    ))}
                                </View>
                            </View>
                        )}

                    </View>
                );
            })}

            <TouchableOpacity 
                style={[styles.submitBtn, submitting && { opacity: 0.7 }]} 
                onPress={handleSubmit} 
                disabled={submitting}
            >
                {submitting ? (
                    <ActivityIndicator color="white" />
                ) : (
                    <AppText style={styles.submitBtnText}>{t('submit_and_complete', 'Submit & Complete Appointment')}</AppText>
                )}
            </TouchableOpacity>
            
            {/* Bottom Padding */}
            <View style={{height: 50}} />
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        padding: 16,
        backgroundColor: "#F5F6FA"
    },
    header: {
        marginBottom: 20
    },
    title: {
        fontSize: 22,
        fontWeight: "bold",
        color: "#111827"
    },
    subtitle: {
        fontSize: 14,
        color: "#6B7280",
        marginTop: 4
    },
    card: {
        backgroundColor: "white",
        padding: 16,
        borderRadius: 12,
        marginBottom: 16,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 2,
        elevation: 2
    },
    cattleName: {
        fontSize: 18,
        fontWeight: "bold",
        color: "#2563EB",
        marginBottom: 12,
        borderBottomWidth: 1,
        borderBottomColor: "#E5E7EB",
        paddingBottom: 8
    },
    label: {
        fontSize: 14,
        fontWeight: "600",
        color: "#374151",
        marginTop: 10,
        marginBottom: 6
    },
    input: {
        borderWidth: 1,
        borderColor: "#D1D5DB",
        borderRadius: 8,
        padding: 12,
        fontSize: 16,
        backgroundColor: "#F9FAFB"
    },
    textArea: {
        height: 100,
        textAlignVertical: "top"
    },
    tabsRow: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: 8,
        marginBottom: 10
    },
    tab: {
        paddingVertical: 8,
        paddingHorizontal: 12,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: "#D1D5DB",
        backgroundColor: "white"
    },
    activeTab: {
        backgroundColor: "#E0E7FF",
        borderColor: "#6366F1"
    },
    tabText: {
        fontSize: 12,
        fontWeight: "600",
        color: "#4B5563"
    },
    activeTabText: {
        color: "#4338CA"
    },
    note: {
        fontSize: 12,
        color: "#9CA3AF",
        marginTop: 6,
        fontStyle: "italic"
    },
    submitBtn: {
        backgroundColor: "#059669",
        padding: 16,
        borderRadius: 12,
        alignItems: "center",
        marginTop: 10
    },
    submitBtnText: {
        color: "white",
        fontWeight: "bold",
        fontSize: 16
    }
});
