import { StyleSheet, View, Image, TouchableOpacity, ScrollView, Alert, ImageBackground, FlatList, ActivityIndicator } from "react-native";
import { useEffect, useState } from "react";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";

import AppText from "../../../components/AppText";
import { useTranslation } from "react-i18next";
import { ratingApi } from "../../../api/ratingApi";

const FALLBACK_IMAGE = require("../../../assets/profile_placeholder.jpg");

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

export default function DoctorDetailsScreen({ route, navigation }) {
  const { t } = useTranslation();
  const { doctor } = route.params;
  const [str, setStr] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loadingReviews, setLoadingReviews] = useState(true);
  const [hasMoreReviews, setHasMoreReviews] = useState(true);
  const [loadingMoreReviews, setLoadingMoreReviews] = useState(false);
  const [reviewsOffset, setReviewsOffset] = useState(0);
  const LIMIT = 10;

  const func = () => {
    let str = [];
    if (doctor.is_vp) str.push(t('vet_practitioner'))
    if (doctor.is_vd) str.push(t('vet_dr'))
    if (doctor.is_ait) str.push(t('ai_tech'))
    setStr(str);
  };

  const fetchReviews = async (isLoadMore = false) => {
    try {
      if (isLoadMore) setLoadingMoreReviews(true);
      else setLoadingReviews(true);
      
      const currentOffset = isLoadMore ? reviewsOffset : 0;
      const res = await ratingApi.getDoctorReviews(doctor.id, LIMIT, currentOffset);
      
      if (isLoadMore) {
        setReviews(prev => [...prev, ...res.data]);
      } else {
        setReviews(res.data);
      }
      setHasMoreReviews(res.hasMore);
      setReviewsOffset(currentOffset + LIMIT);
    } catch (err) {
      console.error("Error fetching reviews:", err);
    } finally {
      setLoadingReviews(false);
      setLoadingMoreReviews(false);
    }
  };

  const handleLoadMoreReviews = () => {
    if (!loadingMoreReviews && hasMoreReviews) {
      fetchReviews(true);
    }
  };

  useEffect(() => { func(); fetchReviews(); }, []);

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

  const formatDate = (dateStr) => {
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

  return (
    <ScrollView contentContainerStyle={styles.container}>
      
      {/* Header */}
      <View style={[styles.header, {flexDirection: "column"}]}>
        <View style={styles.header}>
          <View style={styles.imageWrapper}>
            <ImageBackground
              source={FALLBACK_IMAGE}
              style={styles.image}
              resizeMode="contain"
              imageStyle={{ borderRadius: 10 }}
            >
              <Image
                source={{ uri: doctor.profile_photo }}
                style={styles.image}
                resizeMode="cover"
              />
            </ImageBackground>
          </View>
          <View style={{flexDirection: "column", flex: 1}}>
              <View style={{flexDirection: "row", alignItems: "center", flexWrap: "wrap"}}>
                <AppText style={styles.name}>{doctor.full_name}</AppText>
                {doctor.reviewed ? (
                  <View style={styles.verifiedBadge}>
                    <Icon name="shield-check" size={16} color="#FFFFFF" />
                    <AppText style={styles.verifiedText}>{t('verified', 'Verified')}</AppText>
                  </View>
                ) : (
                  <View style={[styles.verifiedBadge, { backgroundColor: "#F87171" }]}>
                    <Icon name="shield-alert-outline" size={16} color="#FFFFFF" />
                    <AppText style={styles.verifiedText}>{t('unverified', 'Unverified')}</AppText>
                  </View>
                )}
              </View>
            <AppText style={{color: "#2563EB", lineHeight: 15}}>{(str === "") ? t('vet_dr') : str}</AppText>
            <View style={styles.ratingRow}>
              <Icon name="star" size={16} color="#F59E0B" /> 
              <AppText style={styles.ratingText}>{doctor.rating}</AppText>
              <AppText style={styles.ratingCount}>({doctor.rating_count || 0} {t('reviews', 'reviews')})</AppText>
            </View>
          </View>
        </View>
      </View>

      {/* Info Cards */}
      <View style={styles.infoCard}>
        <InfoRow icon="briefcase" label={t('speciality')} value={doctor.specifications ? doctor.specifications.map(s => t(specTranslationKeys[s] || s)).join(" | ") : t('n_a')} />
        <InfoRow icon="map-marker" label={t('address_label')} value={doctor.address} />
        <InfoRow icon="check-circle" label={t('completed_appointments')} value={doctor.completed_appointments_count || 0} />
      </View>

      {/* Fees Schedule / Rate Card */}
      {doctor.fees_schedule && Object.keys(doctor.fees_schedule).length > 0 && (
        <View style={styles.infoCard}>
          <View style={styles.infoRow}>
            <Icon name="currency-inr" size={20} color="#2563EB" />
            <View style={{ marginLeft: 10, flex: 1 }}>
              <AppText style={styles.infoLabel}>{t('service_rates', 'Service Rates')}</AppText>
            </View>
          </View>
          {Object.entries(doctor.fees_schedule).map(([service, fee], idx) => (
            <View key={idx} style={{flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, paddingHorizontal: 10, borderBottomWidth: idx < Object.keys(doctor.fees_schedule).length - 1 ? 1 : 0, borderColor: '#f3f4f6'}}>
              <AppText style={{color: '#374151', fontSize: 14}}>{getServiceLabel(service)}</AppText>
              <AppText style={{fontWeight: 'bold', color: '#059669', fontSize: 14}}>₹{fee}</AppText>
            </View>
          ))}
        </View>
      )}

      {/* Reviews Section */}
      <View style={styles.reviewsSection}>
        <View style={styles.reviewsHeader}>
          <Icon name="comment-text-multiple" size={20} color="#2563EB" />
          <AppText style={styles.reviewsTitle}>{t('ratings_reviews', 'Ratings & Reviews')}</AppText>
        </View>

        {loadingReviews ? (
          <ActivityIndicator size="small" color="#2563EB" style={{ marginVertical: 16 }} />
        ) : reviews.length === 0 ? (
          <View style={styles.noReviewsContainer}>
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
                      <AppText style={styles.reviewAvatarText}>
                        {review.owner_name ? review.owner_name.charAt(0).toUpperCase() : "?"}
                      </AppText>
                    </View>
                    <View style={{marginLeft: 10, flex: 1}}>
                      <AppText style={styles.reviewOwnerName}>{review.owner_name || t('anonymous', 'Anonymous')}</AppText>
                      <AppText style={styles.reviewDate}>{formatDate(review.created_at)}</AppText>
                    </View>
                  </View>
                  <View style={styles.reviewServiceBadge}>
                    <AppText style={styles.reviewServiceText}>{getServiceLabel(review.service_event)}</AppText>
                  </View>
                </View>
                <View style={{flexDirection: "row", marginTop: 8}}>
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
                onPress={handleLoadMoreReviews}
                disabled={loadingMoreReviews}
              >
                {loadingMoreReviews ? (
                  <ActivityIndicator size="small" color="#2563EB" />
                ) : (
                  <AppText style={styles.loadMoreText}>{t('load_more', 'Load More')}</AppText>
                )}
              </TouchableOpacity>
            )}
          </>
        )}
      </View>

      {/* CTA */}
      <TouchableOpacity
        activeOpacity={0.8}
        style={styles.button}
        onPress={() => {
          navigation.navigate("BookAppointment", { doctor });
        }}
      >
        <AppText style={styles.buttonText}>{t('schedule_appt')}</AppText>
      </TouchableOpacity>

    </ScrollView>
  );
}

/* ---------------- COMPONENT ---------------- */

const InfoRow = ({ icon, label, value }) => {
  return (
    <View style={styles.infoRow}>
      <Icon name={icon} size={20} color="#2563EB" />
      <View style={{ marginLeft: 10, flex: 1 }}>
        <AppText style={styles.infoLabel}>{label}</AppText>
        <AppText style={styles.infoValue}>{value}</AppText>
      </View>
    </View>
  );
};

/* ---------------- STYLES ---------------- */

const styles = StyleSheet.create({
  container: {
    padding: 16,
    backgroundColor: "#F7F8FA",
    flexGrow: 1
  },

  header: {
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
    flexDirection: "row",
    gap: 10
  },

  avatar: {
    width: 90,
    height: 90,
    borderRadius: 45,
    marginBottom: 10
  },

  name: {
    fontSize: 18,
    fontWeight: "700",
    color: "#111827"
  },

  verifiedBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#10B981",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    marginLeft: 8,
  },

  verifiedText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "700",
    marginLeft: 3,
  },

  ratingRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 0
  },

  ratingText: {
    marginLeft: 4,
    fontSize: 13,
    color: "#111827",
    fontWeight: "600",
  },

  ratingCount: {
    marginLeft: 4,
    fontSize: 12,
    color: "#6B7280",
  },

  infoCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 14,
    marginBottom: 20,
    elevation: 2
  },

  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12
  },

  infoLabel: {
    fontSize: 11,
    color: "#6B7280"
  },

  infoValue: {
    fontSize: 14,
    fontWeight: "500",
    color: "#111827"
  },

  button: {
    backgroundColor: "#2563EB",
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
    marginBottom: 20,
  },

  buttonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "600"
  },

  imageWrapper: {
    width: 100,
    height: 100,
    borderRadius: 10,
    overflow: "hidden",
    marginBottom: 6,
    backgroundColor: "#EEE",
  },

  image: {
    width: "100%",
    height: "100%",
  },

  /* Reviews */
  reviewsSection: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 14,
    marginBottom: 20,
    elevation: 2,
  },

  reviewsHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },

  reviewsTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#111827",
    marginLeft: 8,
  },

  noReviewsContainer: {
    alignItems: "center",
    paddingVertical: 20,
  },

  noReviewsText: {
    color: "#9CA3AF",
    fontSize: 14,
    marginTop: 8,
  },

  reviewCard: {
    backgroundColor: "#F9FAFB",
    borderRadius: 10,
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

  reviewAvatarText: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#4B5563",
  },

  reviewOwnerName: {
    fontSize: 13,
    fontWeight: "600",
    color: "#1F2937",
  },

  reviewDate: {
    fontSize: 11,
    color: "#9CA3AF",
  },

  reviewServiceBadge: {
    backgroundColor: "#EEF2FF",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },

  reviewServiceText: {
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
    color: "#2563EB",
    fontWeight: "600",
    fontSize: 14,
  },
});
