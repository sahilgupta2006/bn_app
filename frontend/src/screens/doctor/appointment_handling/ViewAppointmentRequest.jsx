import { useEffect, useState } from "react";
import { View, StyleSheet, ActivityIndicator, TouchableOpacity, ScrollView, Alert, TextInput, KeyboardAvoidingView, Platform } from "react-native";
import DateTimePicker from '@react-native-community/datetimepicker';
import AppText from "../../../components/AppText";
import { appointmentApi } from "../../../api/appointmentApi";

import CattlePlaceholder from "../../../components/placeholders/CattlePlaceholder";

import { Image } from "react-native";
import FontAwesome from "react-native-vector-icons/FontAwesome";
import { ratingApi } from "../../../api/ratingApi";
import { useTranslation } from "react-i18next";

export default function ViewAppointmentRequest({ route, navigation }) {
    const { appointment_id, role = "doctor" } = route.params;
    const { t } = useTranslation();

    const [loading, setLoading] = useState(true);
    const [data, setData] = useState(null);

    const [proposalDate, setProposalDate] = useState(new Date());
    const [proposalFees, setProposalFees] = useState("");
    const [showDatePicker, setShowDatePicker] = useState(false);
    const [showTimePicker, setShowTimePicker] = useState(false);
    const [isProposing, setIsProposing] = useState(false);

    const [rating, setRating] = useState(0);
    const [comment, setComment] = useState("");
    const [hasRated, setHasRated] = useState(false);

    const fetchData = async () => {
        try {
            const res = await appointmentApi.getAppointmentById(appointment_id, role);
            const row = res.rows?.[0];
            setData(row);

            if (role === "owner" && row && row.status === "COMPLETED") {
                try {
                    const existingRating = await ratingApi.getDoctorRating(row.doctor_id, appointment_id);
                    if (existingRating) {
                        setHasRated(true);
                        setRating(existingRating.rating);
                        setComment(existingRating.comment || "");
                    }
                } catch (ratingErr) {
                    console.log("Could not fetch existing rating:", ratingErr);
                }
            }
        } catch (err) {
            console.log("Fetch error:", err);
        } finally {
            setLoading(false);
        }
    };

    const updateStatus = async (status) => {
        try {
            if (status === "ACCEPTED") {
                await appointmentApi.acceptAppointment(appointment_id);
            } else if (status === "REJECTED") {
                await appointmentApi.rejectAppointment(appointment_id);
            }

            setData((prev) => ({
                ...prev,
                status
            }));
        } catch (err) {
            console.log("Update error:", err);
            Alert.alert("Error", err.error || err.message || "Failed to update appointment status");
        }
    };

    const handlePropose = async () => {
        const fees = parseInt(proposalFees, 10);
        if (isNaN(fees) || fees < 0) {
            Alert.alert("Error", "Please enter a valid fee amount");
            return;
        }
        try {
            await appointmentApi.proposeAppointment(appointment_id, proposalDate.toISOString(), fees, role);
            Alert.alert("Success", "Proposal submitted!");
            setIsProposing(false);
            fetchData();
        } catch (err) {
            Alert.alert("Error", err.error || err.message || "Failed to submit proposal");
        }
    };

    const handleConfirm = async () => {
        try {
            await appointmentApi.confirmAppointment(appointment_id, role);
            Alert.alert("Success", "Confirmed proposal!");
            fetchData();
        } catch (err) {
            Alert.alert("Error", err.error || err.message || "Failed to confirm");
        }
    };

    const handleComplete = async () => {
        try {
            await appointmentApi.completeAppointment(appointment_id);
            Alert.alert("Success", "Appointment marked as completed!");
            fetchData();
        } catch (err) {
            Alert.alert("Error", err.error || err.message || "Failed to complete appointment");
        }
    };

    const handleRate = async () => {
        if (!data || rating === 0) return;
        try {
            await ratingApi.submitDoctorRating(data.doctor_id, rating, comment, appointment_id);
            setHasRated(true);
            Alert.alert("Success", "Rating submitted successfully!");
        } catch (error) {
            console.error("Rating error:", error);
            Alert.alert("Error", "Could not submit rating. Please try again.");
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
        <KeyboardAvoidingView 
            style={{ flex: 1 }} 
            behavior={Platform.OS === "ios" ? "padding" : "height"}
        >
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

            {/* PARTY INFO */}
            <View style={styles.card}>
                <AppText style={styles.sectionTitle}>
                    {role === 'doctor' ? t('owner_label') : t('doctor_label') || "Doctor"}
                </AppText>

                <View style={styles.ownerRow}>
                    <View style={styles.ownerPhotoWrapper}>
                        {(() => {
                            const p = role === 'doctor' ? data.owner : data.doctor;
                            if (p && p.full_name) {
                                const parts = p.full_name.split(" ");
                                const initials = (parts[0]?.[0] || "") + (parts[1]?.[0] || "");
                                return <AppText style={styles.initials}>{initials}</AppText>;
                            }
                            return null;
                        })()}
                        <Image
                            source={{ uri: role === 'doctor' ? data.owner?.profile_photo : data.doctor?.profile_photo }}
                            style={styles.ownerImage}
                        />
                    </View>

                    <View style={{ flex: 1 }}>
                        <AppText style={styles.ownerName}>
                            {role === 'doctor' ? data.owner?.full_name : data.doctor?.full_name}
                        </AppText>

                        <AppText style={styles.ownerSub}>
                            {role === 'doctor' ? data.owner?.address : data.doctor?.address}
                        </AppText>

                        {role === 'doctor' && data.owner?.email && (
                            <AppText style={styles.ownerSub}>
                                {data.owner.email}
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
            {data.status === "PENDING" && role === "doctor" && (
                <View style={[styles.card, styles.actions]}>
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

            {(data.status === "ACCEPTED" || data.status === "NEGOTIATING") && (
                <View style={styles.card}>
                    <AppText style={styles.sectionTitle}>{t('proposal_details', 'Proposal Details')}</AppText>
                    
                    {/* Doctor's Rate Card */}
                    {role === "owner" && data.doctor && data.doctor.fees_schedule && Object.keys(data.doctor.fees_schedule).length > 0 && (
                        <View style={{marginBottom: 15, backgroundColor: "#fefce8", padding: 12, borderRadius: 8, borderWidth: 1, borderColor: '#fbbf24'}}>
                            <AppText style={{fontWeight:'bold', fontSize: 14, marginBottom: 8, color: '#92400e'}}>{t('doctor_rate_card', "Doctor's Rate Card")}</AppText>
                            {Object.entries(data.doctor.fees_schedule).map(([service, fee], idx) => (
                                <View key={idx} style={{flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4, borderBottomWidth: idx < Object.keys(data.doctor.fees_schedule).length - 1 ? 1 : 0, borderColor: '#fde68a'}}>
                                    <AppText style={{color: '#78350f'}}>{service}</AppText>
                                    <AppText style={{fontWeight: 'bold', color: '#78350f'}}>₹{fee}</AppText>
                                </View>
                            ))}
                        </View>
                    )}

                    {data.proposed_time && (
                        <View style={{marginBottom: 10, backgroundColor: "#f9fafb", padding: 10, borderRadius: 8}}>
                            <AppText><AppText style={{fontWeight:'bold'}}>Time:</AppText> {new Date(data.proposed_time).toLocaleString()}</AppText>
                            <AppText><AppText style={{fontWeight:'bold'}}>Fees:</AppText> ₹{data.proposed_fees}</AppText>
                            <AppText><AppText style={{fontWeight:'bold'}}>Proposed By:</AppText> {data.proposed_by}</AppText>
                        </View>
                    )}

                    {data.status === "NEGOTIATING" && (
                        <View style={{marginBottom: 15, flexDirection: "row", justifyContent: "space-between", paddingHorizontal: 10}}>
                            <AppText><AppText style={{fontWeight:'bold'}}>Owner{'\n'}Confirmed:</AppText> {'\n'}{data.confirmed_by_owner ? 'Yes ✅' : 'No ❌'}</AppText>
                            <AppText><AppText style={{fontWeight:'bold'}}>Doctor{'\n'}Confirmed:</AppText> {'\n'}{data.confirmed_by_doctor ? 'Yes ✅' : 'No ❌'}</AppText>
                        </View>
                    )}

                    {(!data.proposed_time || data.status === "ACCEPTED" || (data.status === "NEGOTIATING" && ((role === "doctor" && !data.confirmed_by_doctor) || (role === "owner" && !data.confirmed_by_owner) || isProposing))) && (
                        <View>
                            {!isProposing && data.status === "NEGOTIATING" && (
                                <View style={styles.actions}>
                                    <TouchableOpacity style={[styles.btn, styles.accept]} onPress={handleConfirm}>
                                        <AppText style={styles.btnText}>{t('agree_to_proposal', 'Agree & Confirm')}</AppText>
                                    </TouchableOpacity>
                                    <TouchableOpacity style={[styles.btn, {backgroundColor:'gray'}]} onPress={() => setIsProposing(true)}>
                                        <AppText style={styles.btnText}>{t('propose_new', 'New Proposal')}</AppText>
                                    </TouchableOpacity>
                                </View>
                            )}

                            {(isProposing || data.status === "ACCEPTED") && (
                                <View>
                                    <AppText style={{fontWeight: 'bold', marginBottom: 5}}>{t('select_time_fees', 'Select Time and Fees')}</AppText>
                                    
                                    <TouchableOpacity style={styles.inputBox} onPress={() => setShowDatePicker(true)}>
                                        <AppText>{proposalDate.toLocaleString()}</AppText>
                                    </TouchableOpacity>
                                    
                                    <View style={{flexDirection: 'row', alignItems: 'center'}}>
                                        <AppText style={{fontSize: 18, fontWeight: 'bold', marginRight: 5}}>₹</AppText>
                                        <TextInput 
                                            style={[styles.inputBox, {flex: 1}]} 
                                            placeholder={t('enter_fees', 'Enter fees amount')}
                                            value={proposalFees}
                                            onChangeText={setProposalFees}
                                            keyboardType="numeric"
                                        />
                                    </View>
                                    
                                    <View style={[styles.actions, {marginTop: 15, marginBottom: 0}]}>
                                        <TouchableOpacity style={[styles.btn, styles.accept]} onPress={handlePropose}>
                                            <AppText style={styles.btnText}>{t('submit_proposal', 'Submit Proposal')}</AppText>
                                        </TouchableOpacity>
                                        {isProposing && data.status === "NEGOTIATING" && (
                                            <TouchableOpacity style={[styles.btn, styles.reject]} onPress={() => setIsProposing(false)}>
                                                <AppText style={styles.btnText}>{t('cancel', 'Cancel')}</AppText>
                                            </TouchableOpacity>
                                        )}
                                    </View>
                                </View>
                            )}
                        </View>
                    )}
                </View>
            )}

            {data.status === "CONFIRMED" && (
                <View style={styles.card}>
                    <AppText style={{fontWeight: 'bold', fontSize: 18, marginBottom: 10}}>{t('final_appointment', 'Final Appointment Details')}</AppText>
                    <View style={{backgroundColor: "#edf2ff", padding: 12, borderRadius: 8}}>
                        <AppText><AppText style={{fontWeight:'bold'}}>Time:</AppText> {new Date(data.final_time).toLocaleString()}</AppText>
                        <AppText><AppText style={{fontWeight:'bold'}}>Fees:</AppText> ₹{data.final_fees}</AppText>
                    </View>
                    
                    {role === "doctor" && (
                        <TouchableOpacity style={[styles.btn, {backgroundColor:"#059669", marginTop: 20}]} 
                            onPress={() => navigation.navigate("CompleteAppointmentScreen", { appointment: data })}>
                            <AppText style={styles.btnText}>{t('mark_completed', 'Mark Completed')}</AppText>
                        </TouchableOpacity>
                    )}
                </View>
            )}

            {data.status === "COMPLETED" && (
                <View>
                    <View style={[styles.card, {backgroundColor: '#d1fae5', padding: 20, alignItems: 'center'}]}>
                        <AppText style={{color: '#065f46', fontWeight: 'bold', fontSize: 16}}>{t('appointment_completed', '✓ Appointment Completed')}</AppText>
                    </View> 

                    {role === "owner" && !hasRated && (
                        <View style={styles.card}>
                            <AppText style={{fontWeight: 'bold', fontSize: 18, marginBottom: 15}}>{t('rate_doctor', 'Rate Doctor')}</AppText>
                            <View style={{flexDirection: 'row', justifyContent: 'center', marginBottom: 20}}>
                                {[1, 2, 3, 4, 5].map((star) => (
                                    <TouchableOpacity key={star} onPress={() => setRating(star)}>
                                        <FontAwesome 
                                            name={rating >= star ? "star" : "star-o"} 
                                            size={40} 
                                            color={rating >= star ? "#fbbf24" : "#d1d5db"} 
                                            style={{marginHorizontal: 8}}
                                        />
                                    </TouchableOpacity>
                                ))}
                            </View>
                            {rating > 0 && (
                                <View>
                                    <TextInput 
                                        style={[styles.inputBox, {minHeight: 80, textAlignVertical: 'top', marginBottom: 15}]}
                                        placeholder={t('leave_review_optional', 'Leave a review (optional)')}
                                        placeholderTextColor="#9ca3af"
                                        value={comment}
                                        onChangeText={setComment}
                                        multiline
                                    />
                                    <TouchableOpacity style={[styles.btn, styles.accept]} onPress={handleRate}>
                                        <AppText style={styles.btnText}>{t('submit_rating', 'Submit Rating')}</AppText>
                                    </TouchableOpacity>
                                </View>
                            )}
                        </View>
                    )}
                    {role === "owner" && hasRated && (
                        <View style={[styles.card, {backgroundColor: '#fef3c7', padding: 20, alignItems: 'center'}]}>
                            <FontAwesome name="star" size={32} color="#fbbf24" style={{marginBottom: 10}}/>
                            <AppText style={{color: '#92400e', fontWeight: 'bold', textAlign: 'center'}}>{t('thank_you_rating', 'Thank you for your feedback!')}</AppText>
                        </View> 
                    )}
                </View>
            )}

            {showDatePicker && (
                <DateTimePicker
                    value={proposalDate}
                    mode="date"
                    display="default"
                    onChange={(event, selectedDate) => {
                        setShowDatePicker(false);
                        if (selectedDate) {
                            setProposalDate(selectedDate);
                            setShowTimePicker(true);
                        }
                    }}
                />
            )}
            {showTimePicker && (
                <DateTimePicker
                    value={proposalDate}
                    mode="time"
                    display="default"
                    onChange={(event, selectedDate) => {
                        setShowTimePicker(false);
                        if (selectedDate) {
                            setProposalDate(selectedDate);
                        }
                    }}
                />
            )}
        </ScrollView>
        </KeyboardAvoidingView>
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
    inputBox: {
        borderWidth: 1,
        borderColor: "#ccc",
        borderRadius: 8,
        padding: 12,
        marginTop: 10,
        backgroundColor: "white",
        fontSize: 16,
        color: "#333"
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