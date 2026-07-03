import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  ActivityIndicator,
  RefreshControl,
  Alert,
  Image,
} from "react-native";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { doctorApi } from "../../../api/doctors";
import { useAuth } from "../../../context/AuthContext";

import AppText from "../../../components/AppText";

import Icon from "react-native-vector-icons/MaterialCommunityIcons";

import { launchImageLibrary } from "react-native-image-picker";
import { updateProfile } from "@react-native-firebase/auth";
import { uploadApi } from "../../../api/uploadApi";
import { ratingApi } from "../../../api/ratingApi";
import { useTranslation } from "react-i18next";

/* ---------------- HELPERS ---------------- */
const formatDob = (dob) => (dob ? dob.split("T")[0] : "—");

const specTranslationKeys = {
  "General Veterinary Practice": "spec_gen_vet",
  "Field & On-Site Veterinary Treatment": "spec_field",
  "Artificial Insemination (AI)": "spec_ai",
  "Pregnancy Diagnosis (PD)": "spec_pd",
  "Estrus / Heat Detection": "spec_estrus",
  "Surgery": "spec_surgery",
  "Infertility Treatment": "spec_infert",
  "Semen Thawing": "spec_semen",
  "Mastitis Diagnosis & Treatment": "spec_mastitis",
  "Cattle Feed & Nutrition Planning": "spec_nutrition",
  "Fracture & Orthopaedic Care": "spec_ortho",
  "Livestock Health Certification": "spec_cert",
  "Livestock Insurance Claim Audit": "spec_insur"
};

const getInitials = (name = "") =>
  name
    .trim()
    .split(/\s+/)
    .map(w => w[0]?.toUpperCase())
    .slice(0, 2)
    .join("");

const calculateCompletion = (doctor) => {
  const fields = [
    doctor.profile_photo,
    doctor.full_name,
    doctor.email,
    doctor.dob,
    doctor.sex,
    doctor.language_pref,
    doctor.aadhar,
    doctor.facebook_id,
    doctor.instagram_id,
    doctor.location,
  ];

  return Math.round(
    (fields.filter(v => v !== null && v !== undefined && v !== "").length /
      fields.length) *
    100
  );
};
/* ---------------------------------------- */

export default function DoctorProfileScreen() {
  const { t } = useTranslation();
  const navigation = useNavigation();
  const { logout } = useAuth();

  const [loading, setLoading] = useState(true);
  const [doctor, setDoctor] = useState(null);
  const [imageError, setImageError] = useState(false);
  const [photoModalVisible, setPhotoModalVisible] = useState(false);
  const [modalPhoto, setModalPhoto] = useState(null);

  const [refreshing, setRefreshing] = useState(false);
  const [reviews, setReviews] = useState([]);
  const [hasMoreReviews, setHasMoreReviews] = useState(true);
  const [loadingMoreReviews, setLoadingMoreReviews] = useState(false);
  const [reviewsOffset, setReviewsOffset] = useState(0);
  const LIMIT = 10;

  const DOCTOR_ROLE_LABELS = {
    is_vd: "role_vd",
    is_ait: "role_ait",
    is_vp: "role_vp",
  };

  const onRefresh = async () => {
    try {
      setRefreshing(true);
      await fetchDoctor();
    } finally {
      setRefreshing(false);
    }
  };


  const selectImageFromLibrary = async () => {
    const options = {
      mediaType: 'photo',
      quality: 0.7,
      maxWidth: 1024,
      maxHeight: 1024
    };

    const response = await launchImageLibrary(options);

    if (response.error) {
      Alert.alert("Error while picking image", response.error);
    } else if (!response.didCancel) {
      const meta = response.assets?.[0];
      if (meta && meta.fileSize > 5 * 1024 * 1024) {
        Alert.alert("File Too Large", "Even after compression, this image is too large (over 5MB). Please select a smaller photo.");
        return;
      }
      setModalPhoto(meta);
    }
  };

  const updateProfilePhoto = async () => {
    if (!modalPhoto.uri) {
      return Alert.alert("Invalid Update Photo");
    }

    try {
      const uploadRes = await uploadApi.uploadProfilePhoto(modalPhoto);
      Alert.alert("UPLOAD RESULT", uploadRes.photo_url);


      const result = await doctorApi.updateMe({
        profile_photo: uploadRes.photo_url
      });

      Alert.alert("Profile photo updated successfully", "", ["OK", () => { setPhotoModalVisible(false) }]);
    } catch (error) {
      const msg =
        error?.response?.data?.error ||   // backend error
        error?.message ||                 // axios message
        "Something went wrong";

      Alert.alert("Error updating the photo", msg);
      // Alert.alert("Error updating the photo", error?.message || "Something went wrong");
    }
  }

  const fetchDoctor = async () => {
    try {
      setLoading(true);
      const data = await doctorApi.getMe();
      setDoctor(data);
      setImageError(false);
      // Fetch reviews for this doctor
      try {
        const reviewsData = await ratingApi.getDoctorReviews(data.id, LIMIT, 0);
        setReviews(reviewsData.data || []);
        setHasMoreReviews(reviewsData.hasMore);
        setReviewsOffset(LIMIT);
      } catch (e) {
        console.error("Error fetching reviews:", e);
      }
    } catch {
      Alert.alert("Error", "Failed to load doctor profile");
    } finally {
      setLoading(false);
    }
  };

  const renderStars = (rating) => {
    const stars = [];
    for (let i = 1; i <= 5; i++) {
      stars.push(
        <Icon
          key={i}
          name={i <= rating ? "star" : "star-outline"}
          size={14}
          color="#F59E0B"
        />
      );
    }
    return stars;
  };

  const formatReviewDate = (dateStr) => {
    return new Date(dateStr).toLocaleDateString(undefined, {
      year: 'numeric', month: 'short', day: 'numeric'
    });
  };

  const getServiceLabel = (event) => {
    switch (event) {
      case 'VACCINATION': return t('vaccination', 'Vaccination');
      case 'ARTIFICIAL_INSEMINATION': return t('artificial_insemination', 'AI');
      case 'MED_CONSULT': return t('med_consult', 'Consultation');
      default: return event;
    }
  };

  const loadMoreReviews = async () => {
    if (!loadingMoreReviews && hasMoreReviews && doctor) {
      try {
        setLoadingMoreReviews(true);
        const reviewsData = await ratingApi.getDoctorReviews(doctor.id, LIMIT, reviewsOffset);
        setReviews(prev => [...prev, ...reviewsData.data]);
        setHasMoreReviews(reviewsData.hasMore);
        setReviewsOffset(reviewsOffset + LIMIT);
      } catch (e) {
        console.error("Error fetching more reviews:", e);
      } finally {
        setLoadingMoreReviews(false);
      }
    }
  };

  useFocusEffect(useCallback(() => {
    fetchDoctor();
  }, []));

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (!doctor) {
    return (
      <View style={styles.center}>
        <AppText>{t('unable_load_profile')}</AppText>
      </View>
    );
  }

  const completion = calculateCompletion(doctor);
  const initials = getInitials(doctor.full_name);

  const doctorRoles = Object.entries(DOCTOR_ROLE_LABELS)
    .filter(([key]) => doctor[key])
    .map(([, key]) => t(key));

  return (
    <ScrollView style={styles.container}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          colors={["#2196F3"]}     // Android spinner color
          tintColor="#2196F3"      // iOS spinner color
        />}>

      {/* ================= MODAL ================= */}
      <Modal
        visible={photoModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setPhotoModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>

            <View style={styles.modalPhotoWrapper}>
              {modalPhoto && modalPhoto.uri ? (
                <Image
                  source={{ uri: modalPhoto.uri }}
                  style={styles.modalPhoto}
                  resizeMode="cover"
                />
              ) : (
                doctor.profile_photo && !imageError ?
                  (<Image
                    source={{ uri: doctor.profile_photo }}
                    style={styles.modalPhoto}
                    resizeMode="cover"
                  ></Image>)
                  : (<View style={styles.modalPhotoFallback}>
                    <AppText style={styles.modalInitials}>{initials}</AppText>
                  </View>)
              )}
            </View>


            <TouchableOpacity
              style={styles.modalPrimaryBtn}
              onPress={modalPhoto ? updateProfilePhoto : selectImageFromLibrary}
            >
              <AppText style={styles.modalPrimaryText}>
                {modalPhoto ? t('update_with_this_photo') : t('choose_photo')}
              </AppText>
            </TouchableOpacity>


            <TouchableOpacity
              style={styles.modalSecondaryBtn}
              onPress={() => {
                setModalPhoto(null);
                setPhotoModalVisible(false);
              }}
            >
              <AppText style={styles.modalSecondaryText}>{t('cancel')}</AppText>
            </TouchableOpacity>

          </View>
        </View>
      </Modal>
      {/* ======================================== */}

      {/* ---------------- HEADER ---------------- */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => setPhotoModalVisible(true)}>
          <View style={styles.avatarWrapper}>
            {doctor.profile_photo && !imageError ? (
              <Image
                source={{ uri: doctor.profile_photo }}
                style={styles.avatarImage}
                onError={() => setImageError(true)}
              />
            ) : (
              <AppText style={styles.avatarInitials}>{initials}</AppText>
            )}
          </View>
        </TouchableOpacity>

          <View style={{flexDirection: "row", alignItems: "center"}}>
            <AppText style={styles.userName}>{doctor.full_name}</AppText>
            {doctor.reviewed ? (
              <View style={styles.verifiedBadge}>
                <Icon name="shield-check" size={14} color="#FFFFFF" />
                <AppText style={styles.verifiedBadgeText}>{t('verified', 'Verified')}</AppText>
              </View>
            ) : (
              <View style={[styles.verifiedBadge, { backgroundColor: "#F87171" }]}>
                <Icon name="shield-alert-outline" size={14} color="#FFFFFF" />
                <AppText style={styles.verifiedBadgeText}>{t('unverified', 'Unverified')}</AppText>
              </View>
            )}
          </View>
        <AppText style={styles.userSub}>{doctor.mobile_numbers?.map(p => p.number).join(" | ") || t('no_phone')}</AppText>
        <AppText style={styles.userSub}>{doctor.email || t('no_email')}</AppText>

        {/* Rating Summary */}
        <View style={styles.ratingBanner}>
          <View style={{alignItems: "center"}}>
            <AppText style={styles.ratingBigNumber}>{Number(doctor.rating || 0).toFixed(1)}</AppText>
            <View style={{flexDirection: "row", marginTop: 2}}>
              {renderStars(Math.round(Number(doctor.rating || 0)))}
            </View>
            <AppText style={styles.ratingSubtext}>{doctor.rating_count || 0} {t('reviews', 'reviews')}</AppText>
          </View>
        </View>

        <View style={styles.completionWrapper}>
          <View style={styles.completionHeader}>
            <AppText style={styles.completionText}>{t('profile_completion')}</AppText>
            <AppText style={styles.completionPercent}>{completion}%</AppText>
          </View>
          <View style={styles.progressBarBg}>
            <View
              style={[styles.progressBarFill, { width: `${completion}%` }]}
            />
          </View>
        </View>

        <TouchableOpacity
          style={styles.editButton}
          onPress={() => navigation.navigate("EditDoctorProfile")}
        >
          <AppText style={styles.editButtonText}>{t('edit_your_profile')}</AppText>
        </TouchableOpacity>
      </View>

      {/* ---------------- ROLES ---------------- */}
      <View style={styles.infoSection}>
        <AppText style={styles.sectionTitle}>{t('your_roles_title')}</AppText>
        {doctorRoles.length === 0 ? (
          <InfoRow label={t('your_roles')} value={t('no_roles')} />
        ) : (
          doctorRoles.map(role => (
            <View key={role} style={styles.roleRow}>
              <AppText style={styles.roleText}>{role}</AppText>
            </View>
          ))
        )}
      </View>

      <View style={styles.infoSection}>
        <AppText style={styles.sectionTitle}>{t('your_specifications')}</AppText>
        <AppText style={styles.roleRow}>
          {doctor.specifications?.map(s => t(specTranslationKeys[s] || s)).join(" | ") || t('no_specifications')}
        </AppText>
      </View>

      {/* ---------------- DETAILS ---------------- */}
      <View style={styles.infoSection}>
        <AppText style={styles.sectionTitle}>{t('doctor_details')}</AppText>

        <InfoRow label={t('dob_label')} value={formatDob(doctor.dob)} />
        <InfoRow label={t('sex')} value={doctor.sex} />
        <InfoRow label={t('language_pref')} value={doctor.language_pref} />

        <InfoRow label={t('address_label')} value={doctor.address} />

        <InfoRow label={t('aadhar_number')} value={doctor.aadhar} />
        <InfoRow label={t('facebook_id_label')} value={doctor.facebook_id} />
        <InfoRow label={t('instagram_id_label')} value={doctor.instagram_id} />

        <InfoRow
          label={t('location_label')}
          value={doctor.location ? t('location_set') : t('not_set')}
        />
      </View>


      {/* ---------------- ACTIONS ---------------- */}
      <TouchableOpacity
        style={styles.card}
        onPress={() => navigation.navigate("DoctorQualificationsStack")}
      >
        <AppText style={styles.cardText}>{t('qualifications')}</AppText>
        <AppText style={styles.arrow}>›</AppText>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.card}
        onPress={() => navigation.navigate("DoctorLicensesStack")}
      >
        <AppText style={styles.cardText}>{t('licenses')}</AppText>
        <AppText style={styles.arrow}>›</AppText>
      </TouchableOpacity>

      {/* ---------------- REVIEWS ---------------- */}
      <View style={styles.infoSection}>
        <AppText style={styles.sectionTitle}>{t('ratings_reviews', 'RATINGS & REVIEWS')}</AppText>
        {reviews.length === 0 ? (
          <View style={styles.noReviewsBox}>
            <Icon name="comment-remove-outline" size={36} color="#D1D5DB" />
            <AppText style={styles.noReviewsText}>{t('no_reviews_yet', 'No reviews yet')}</AppText>
          </View>
        ) : (
          <>
            {reviews.map((review) => (
              <View key={review.id} style={styles.reviewCard}>
                <View style={styles.reviewTopRow}>
                  <View style={{flexDirection: "row", alignItems: "center", flex: 1}}>
                    <View style={styles.reviewAvatar}>
                      <AppText style={styles.reviewAvatarLetter}>
                        {review.owner_name ? review.owner_name.charAt(0).toUpperCase() : "?"}
                      </AppText>
                    </View>
                    <View style={{marginLeft: 10, flex: 1}}>
                      <AppText style={styles.reviewName}>{review.owner_name || t('anonymous', 'Anonymous')}</AppText>
                      <AppText style={styles.reviewDate}>{formatReviewDate(review.created_at)}</AppText>
                    </View>
                  </View>
                  <View style={styles.reviewServiceTag}>
                    <AppText style={styles.reviewServiceTagText}>{getServiceLabel(review.service_event)}</AppText>
                  </View>
                </View>
                <View style={{flexDirection: "row", marginTop: 6}}>
                  {renderStars(review.rating)}
                </View>
                {review.comment ? (
                  <AppText style={styles.reviewComment}>{review.comment}</AppText>
                ) : null}
              </View>
            ))}
            {hasMoreReviews && (
              <TouchableOpacity
                style={styles.loadMoreBtn}
                onPress={loadMoreReviews}
                disabled={loadingMoreReviews}
              >
                {loadingMoreReviews ? (
                  <ActivityIndicator size="small" color="#2196F3" />
                ) : (
                  <AppText style={styles.loadMoreText}>{t('load_more', 'Load More')}</AppText>
                )}
              </TouchableOpacity>
            )}
          </>
        )}
      </View>

      <TouchableOpacity style={styles.logoutButton} onPress={logout}>
        <AppText style={styles.logoutText}>{t('logout')}</AppText>
      </TouchableOpacity>
    </ScrollView>
  );
}

/* ---------------- SMALL COMPONENT ---------------- */
const InfoRow = ({ label, value }) => (
  <View style={styles.infoRow}>
    <AppText style={styles.infoLabel}>{label}</AppText>
    <AppText style={styles.infoValue}>{value || "—"}</AppText>
  </View>
);

/* ---------------- STYLES ---------------- */
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F5F7FA" },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },

  header: { alignItems: "center", paddingVertical: 40, backgroundColor: "#FFF" },

  avatarWrapper: {
    width: 100, height: 100, borderRadius: 50,
    backgroundColor: "#E2E8F0",
    justifyContent: "center", alignItems: "center",
    overflow: "hidden", marginBottom: 15,
    borderWidth: 2,
    borderColor: "black"
  },

  avatarImage: { width: "100%", height: "100%" },
  avatarInitials: { fontSize: 32, fontWeight: "800" },

  userName: { fontSize: 22, fontWeight: "800" },
  userSub: { color: "#6C727A", marginTop: 0 },

  completionWrapper: { width: "100%", marginTop: 20, paddingHorizontal: 30 },
  completionHeader: { flexDirection: "row", justifyContent: "space-between" },
  completionText: { fontSize: 13, color: "#6C727A" },
  completionPercent: { fontWeight: "800", color: "#2196F3" },

  progressBarBg: {
    height: 8, backgroundColor: "#E2E8F0",
    borderRadius: 6, overflow: "hidden",
  },
  progressBarFill: { height: "100%", backgroundColor: "#2196F3" },

  editButton: {
    marginTop: 20, borderWidth: 1, borderColor: "#E2E8F0",
    borderRadius: 20, paddingHorizontal: 20, paddingVertical: 8,
  },

  infoSection: { marginTop: 20, paddingHorizontal: 20 },
  sectionTitle: { fontSize: 13, color: "#94A3B8", marginBottom: 10 },

  infoRow: { marginBottom: 14 },
  infoLabel: { fontSize: 12, color: "#6C727A" },
  infoValue: { fontSize: 15, marginTop: 2 },

  roleRow: {
    backgroundColor: "#FFF",
    padding: 14, borderRadius: 14, marginBottom: 8,
  },

  card: {
    backgroundColor: "#FFF", padding: 18,
    borderRadius: 16, margin: 20,
    flexDirection: "row", justifyContent: "space-between",
  },

  logoutButton: {
    margin: 20,
    marginTop: 40,
    backgroundColor: "#FFEBEB",
    paddingVertical: 18,
    borderRadius: 16,
    alignItems: "center",
  },

  logoutText: {
    color: "#FF5252",
    fontSize: 16,
    fontWeight: "700",
  },

  /* MODAL */
  modalBackdrop: {
    flex: 1, backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "center", alignItems: "center",
  },

  modalCard: {
    width: "85%", backgroundColor: "#FFF",
    borderRadius: 24, padding: 28, alignItems: "center",
  },

  modalPhotoWrapper: {
    width: "100%",
    height: 260,
    borderRadius: 18,
    backgroundColor: "#E2E8F0",
    overflow: "hidden",
    marginBottom: 24,
  },

  modalPhoto: {
    width: "100%",
    height: "100%",
  },

  modalPhotoFallback: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },

  modalInitials: {
    fontSize: 48,
    fontWeight: "800",
    color: "#1A1C1E",
  },


  modalPrimaryBtn: {
    width: "100%", backgroundColor: "#2196F3",
    paddingVertical: 16, borderRadius: 16,
    alignItems: "center", marginBottom: 12,
  },

  modalPrimaryText: { color: "#FFF", fontWeight: "700" },
  modalSecondaryText: { color: "#6C727A", fontWeight: "600" },

  /* VERIFIED BADGE */
  verifiedBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#10B981",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    marginLeft: 8,
  },
  verifiedBadgeText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "700",
    marginLeft: 3,
  },

  /* RATING BANNER */
  ratingBanner: {
    marginTop: 16,
    backgroundColor: "#FFFBEB",
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderWidth: 1,
    borderColor: "#FDE68A",
  },
  ratingBigNumber: {
    fontSize: 32,
    fontWeight: "800",
    color: "#F59E0B",
  },
  ratingSubtext: {
    fontSize: 12,
    color: "#92400E",
    marginTop: 4,
  },

  /* REVIEWS */
  noReviewsBox: {
    alignItems: "center",
    paddingVertical: 24,
    backgroundColor: "#FFF",
    borderRadius: 14,
  },
  noReviewsText: {
    color: "#9CA3AF",
    fontSize: 14,
    marginTop: 8,
  },
  reviewCard: {
    backgroundColor: "#FFF",
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#F3F4F6",
  },
  reviewTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  reviewAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#E5E7EB",
    justifyContent: "center",
    alignItems: "center",
  },
  reviewAvatarLetter: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#4B5563",
  },
  reviewName: {
    fontSize: 13,
    fontWeight: "600",
    color: "#1F2937",
  },
  reviewDate: {
    fontSize: 11,
    color: "#9CA3AF",
  },
  reviewServiceTag: {
    backgroundColor: "#EEF2FF",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  reviewServiceTagText: {
    fontSize: 10,
    fontWeight: "600",
    color: "#4F46E5",
  },
  reviewComment: {
    fontSize: 13,
    color: "#374151",
    marginTop: 8,
    lineHeight: 18,
  },
  loadMoreBtn: {
    alignItems: "center",
    paddingVertical: 12,
    marginTop: 8,
  },
  loadMoreText: {
    color: "#2196F3",
    fontWeight: "600",
    fontSize: 14,
  },
});
