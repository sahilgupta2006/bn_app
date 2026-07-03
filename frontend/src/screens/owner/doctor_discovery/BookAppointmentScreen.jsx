import { useEffect, useState } from "react";
import {
  StyleSheet,
  TouchableOpacity,
  View,
  TextInput,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Image,
  ScrollView, // only used if you later decide to switch back
} from "react-native";
import { Alert } from "react-native";
import { ImageBackground } from "react-native";
import AppText from "../../../components/AppText";
import { ownerApi } from "../../../api/owners";
import { cattleApi } from "../../../api/cattles";
import { appointmentApi } from "../../../api/appointmentApi";
import { useTranslation } from "react-i18next";

import MaterialIcons from "react-native-vector-icons/MaterialIcons";
const FALLBACK_IMAGE = require("../../../assets/photo_not_loaded_placeholder.jpg");

const CattleCard = ({ cattle, onPress, isSelected }) => {
  const { t } = useTranslation();
  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={onPress}
      style={[
        styles.cardWrapper,
        {
          marginLeft: 10,
          position: "relative",
          borderWidth: 2,
          borderColor: isSelected ? "#2563EB" : "transparent",
          backgroundColor: isSelected ? "#EFF6FF" : "#FFFFFF",
        },
      ]}
    >
      <View style={{ position: "absolute", top: 8, right: 8 }}>
        <MaterialIcons
          name={isSelected ? "check-box" : "check-box-outline-blank"}
          size={24}
          color={isSelected ? "#2563EB" : "#9CA3AF"}
        />
      </View>
      <View style={styles.imageWrapper}>
        <ImageBackground
          source={FALLBACK_IMAGE}
          style={styles.image}
          resizeMode="contain"
          imageStyle={{ borderRadius: 10 }}
        >
          <Image
            source={{ uri: cattle.photo }}
            style={styles.image}
            resizeMode="cover"
          />
        </ImageBackground>
      </View>
      <AppText numberOfLines={1} style={styles.cardName}>
        {cattle.name || t('unnamed')}
      </AppText>
      <AppText style={styles.cardSub}>{cattle.type}</AppText>
      <AppText style={styles.cardSub}>{cattle.breed}</AppText>
      <AppText style={styles.cardSub}>Tag ID: {cattle.tag_id}</AppText>
    </TouchableOpacity>
  );
};

export default function BookAppointmentScreen({ route, navigation }) {
  const { t } = useTranslation();
  const { doctor } = route.params;

  const [selectedCattles, setSelectedCattles] = useState([]);
  const [selectedCategories, setSelectedCategories] = useState([]);
  const [cattleList, setCattleList] = useState([]);
  const [owner, setOwner] = useState({});
  const [loading, setLoading] = useState(true);

  const [descr, setDescr] = useState("");

  const [modalVisible, setModalVisible] = useState(false);

  const [cattleTagIds, setCattleTagIds] = useState([]);

  const toggleCattle = (id) => {
    setSelectedCattles((prev) =>
      prev.includes(id)
        ? prev.filter((item) => item !== id)
        : [...prev, id]
    );
  };

  const toggleCategory = (category) => {
    setSelectedCategories((prev) =>
      prev.includes(category)
        ? prev.filter((item) => item !== category)
        : [...prev, category]
    );
  };

  const SECTIONS = [
    "CATTLE_SELECTION",
    "APPOINTMENT_TYPE",
    "DESCRIPTION",
  ];

  const fetchData = async () => {
    try {
      setLoading(true);
      const ownerData = await ownerApi.getMe();
      const cattlesData = await cattleApi.getMyCattles();
      setOwner(ownerData);
      setCattleList(cattlesData["cattles"] || []);
    } catch (error) {
      Alert.alert("Error", t('couldnt_fetch_data'));
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleShowCattleStat = (cattle_id) => {
    setSelectedCattle((prev) => (prev === cattle_id ? null : cattle_id));
  };

  const mapping = {
    "GENERAL MEDICAL CHECKUP": "GEN_MED",
    "VACCINATION": "VACCINATION",
    "PREGNANCY": "PREGNANCY",
    "-": "TBD",
  };

  const decide = (section) => {
    switch (section) {
      case "CATTLE_SELECTION":
        if (loading) {
          return (
            <View style={styles.center}>
              <AppText>{t('loading_cattle')}</AppText>
            </View>
          );
        }

        if (cattleList.length === 0) {
          return (
            <View style={styles.center}>
              <AppText>{t('dont_own_cattle')}</AppText>
            </View>
          );
        }

        return (
          <View>
            <AppText style={[styles.sectionTitle, {marginBottom: 0}]}>
              {t('my_cattles_select')}
            </AppText>
            <AppText>{t('select_cattles_request')}</AppText>

            <FlatList
              data={cattleList}
              keyExtractor={(item) => item.id.toString()}
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingVertical: 8 }}
              renderItem={({ item }) => (
                <CattleCard
                  cattle={item}
                  onPress={() => toggleCattle(item.id)}
                  isSelected={selectedCattles.includes(item.id)}
                />
              )}
            />
          </View>
        );

      case "APPOINTMENT_TYPE":
        return (
          <View style={{ marginTop: 20 }}>
            <AppText style={styles.sectionTitle}>
              {t('choose_appt_type')}
            </AppText>

            <View style={styles.buttonContainer}>
              {[t('gen_med_checkup'), t('vaccination'), t('pregnancy')].map(
                (item) => {
                  const selected = selectedCategories.includes(item);

                  return (
                    <TouchableOpacity
                      key={item}
                      style={styles.checkboxRow}
                      onPress={() => toggleCategory(item)}
                      activeOpacity={0.8}
                    >
                      <MaterialIcons
                        name={selected ? "check-box" : "check-box-outline-blank"}
                        size={24}
                        color={selected ? "#2563EB" : "#9CA3AF"}
                      />

                      <AppText style={{ marginLeft: 10 }}>
                        {item}
                      </AppText>
                    </TouchableOpacity>
                  );
                }
              )}
            </View>
          </View>
        );

      case "DESCRIPTION":
        return (
          <View style={{ marginTop: 20, marginBottom: 40 }}>
            <AppText style={styles.sectionTitle}>
              {t('describe_problem')}
            </AppText>

            <TextInput
              multiline
              numberOfLines={5}
              placeholderTextColor="gray"
              placeholder={t('describe_issue_ph')}
              style={styles.input}
              value={descr}
              onChangeText={(v) => setDescr(v)}
            />

            <TouchableOpacity
                activeOpacity={0.8}
                style={styles.button}
                onPress={async () => {
                    try {
                        if (selectedCattles.length === 0) {
                          return Alert.alert(t('select_one_cattle', 'Please select at least one cattle'));
                        }

                        if (selectedCategories.length === 0) {
                          return Alert.alert(t('select_one_appt', 'Please select at least one appointment type'));
                        }
                        await appointmentApi.requestAppointment(
                          doctor.id,
                          selectedCattles,
                          selectedCategories.map((cat) => mapping[cat]),
                          descr
                        );

                        Alert.alert(
                          t('success', 'Success'),
                          t('appointment_requested_success', 'Appointment requested successfully!'),
                          [
                            {
                              text: t('ok', 'OK'),
                              onPress: () => navigation.navigate("OwnerHome")
                            }
                          ]
                        );
                    }
                     catch (error) {
                        Alert.alert(t('err_req_appt', 'Failed to request appointment'), error.error || error.message || t('err_server', 'Could not reach server'));
                     }
                }}
            >
                <AppText style={styles.buttonText}>{t('schedule_appt')}</AppText>
            </TouchableOpacity>
          </View>
        );

      default:
        return null;
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      keyboardVerticalOffset={Platform.select({
            ios: 100,          // ← increase this (try 80–140 depending on your header/nav bar height)
            android: 0,
        })}
    >
      <FlatList
        data={SECTIONS}
        keyExtractor={(item) => item}
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
        renderItem={({ item }) => decide(item)}
        ListHeaderComponent={
          loading ? (
            <View style={styles.center}>
              <AppText>{t('loading_simple')}</AppText>
            </View>
          ) : null
        }
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    paddingBottom: 400, // ← extra space so input isn't hidden by keyboard
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 40,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 12,
  },
  cardWrapper: {
    width: 120,
    alignItems: "flex-start",
    padding: 10,
    borderRadius: 12,
    minHeight: 220, // helps prevent clipping on longer text
  },
  imageWrapper: {
    width: 100,
    height: 100,
    borderRadius: 10,
    overflow: "hidden",
    marginBottom: 8,
    backgroundColor: "#EEE",
  },
  image: {
    width: "100%",
    height: "100%",
  },
  cardName: {
    fontWeight: "600",
    fontSize: 15,
    marginBottom: 0,
    lineHeight: 20
  },
  cardSub: {
    fontSize: 13,
    color: "#444",
    marginBottom: 0,
    lineHeight: 20
  },
  buttonContainer: {
    elevation: 2,
  },
  buttonStyle: {
    backgroundColor: "black",
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    marginBottom: 8,
    alignItems: "center",
  },
  buttonSelected: {
    backgroundColor: "#e5e7e8",
  },
  input: {
    color: "black",
    height: 120,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 12,
    padding: 12,
    marginTop: 6,
    textAlignVertical: "top",
    backgroundColor: "#FFFFFF",
    fontSize: 15,
    marginBottom: 10
  },
  button: {
    backgroundColor: "#2563EB",
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center"
  },
  buttonText: {
    color: "white"
  },
  // Optional future button
  // bookButton: {
  //   backgroundColor: "#3461eb",
  //   padding: 16,
  //   borderRadius: 12,
  //   alignItems: "center",
  //   marginTop: 24,
  // },
  checkboxRow: {
  flexDirection: "row",
  alignItems: "center",
  paddingVertical: 12,
}
});