import { StyleSheet, 
Text, 
View,
TouchableOpacity,
FlatList,
TextInput,
Alert
 } from 'react-native';

import BottomSheet, {BottomSheetScrollView, BottomSheetView} from "@gorhom/bottom-sheet";

import SlotDropdown from '../../../components/SlotDropdown';
import CattleCard from '../../../components/CattleCard';

import { useCallback, useState, useRef, useMemo, useLayoutEffect, useEffect } from "react";
import { useFocusEffect } from '@react-navigation/native';
import { cattleApi } from '../../../api/cattles';
import { dietPlanApi } from '../../../api/dietPlan';
import DateTimePicker from "@react-native-community/datetimepicker";
import { cattleFeedApi } from '../../../api/cattleFeed';
import getIndex from '../../../utils/feedConsttMapping';
import { Picker } from "@react-native-picker/picker";
import { Checkbox } from "react-native-paper";

import AppText from "../../../components/AppText";


import { cattleMilkApi } from '../../../api/cattleMilk';
import { useTranslation } from "react-i18next";

const FEED_FORM_SCHEMA = (t) => [
  {
    nutrient: t('fibre'),
    fields: [
      { key: "Grass", label: t('grass_g') },
      { key: "Hay", label: t('maize_fodder_g') },
      { key: "Straw", label: t('sorghum_fodder_g') },
      { key: "Silage", label: t('silage_g') },
    ],
  },
  {
    nutrient: t('energy_concentrates'),
    fields: [
      { key: "Grains", label: t('grains_g') },
      { key: "Maize", label: t('maize_g') },
      { key: "Sorghum", label: t('sorghum_g') },
    ],
  },
  {
    nutrient: t('protein'),
    fields: [
      { key: "Soybean", label: t('soybean_g') },
      { key: "Groundnut Cake", label: t('groundnut_cake_g') },
      { key: "Rice Bran", label: t('rice_bran_g') },
      { key: "Molasses", label: t('molasses_g') },
    ],
  },
  {
    nutrient: t('other_essentials'),
    fields: [
      { key: "Water", label: t('water_g') },
      { key: "Minerals Concentrate", label: t('minerals_concentrate_g') },
    ],
  },
  {
    nutrient: t('cattle_feed'),
    fields: [
      { key: "Cattle Feed", label: t('cattle_feed_g') },
    ],
  },
];

export default function FeedMilkHomeScreen({navigation}) {
  const { t } = useTranslation();
  const [currentMode, selectCurrentMode] = useState("FEED");
  const [currentSlot, setCurrentSlot] = useState("MORNING");
  const [isSlotOpen, setIsSlotOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState([]);

  const [cattleFeeds, setCattleFeeds] = useState({});
  const [showDatePicker, setShowDatePicker] = useState(false);

  const [triggerSubmit, setTriggerSubmit] = useState(false);

  const [uploadingLogs, setUploadingLogs] = useState(false);

  const [date, setDate] = useState(new Date());

  const [dietPlans, setDietPlans] = useState(null);

  const [cattleTagIds, setCattleTagIds] = useState([]);
  const [selectedTagId, setSelectedTagId] = useState(null);
  const [selectedFeedTagIds, setSelectedFeedTagIds] = useState(() => new Set([]));
  const [selectedMilkTagIds, setSelectedMilkTagIds] = useState(() => new Set([]));

  const [selectionFeedMode, setSelectionFeedMode] = useState(false);
  const [selectionMilkMode, setSelectionMilkMode] = useState(false);

  const [applyForAll, setApplyForAll] = useState(false);

  const [feedMasterTagId, setFeedMasterTagId] = useState(null);
  const [milkMasterTagId, setMilkMasterTagId] = useState(null);

  const [cattleMilkData, setCattleMilkData] = useState({});

  const bottomSheetRef = useRef(null);
    const snapPoints = useMemo(() => ["90%"], []);

    const [sheetMode, setSheetMode] = useState(null);
    // "DIET" | "MANUAL" | null

    useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <TouchableOpacity onPress={() => setTriggerSubmit(true)} style={{ marginRight: 12 }}>
          <AppText style={{ color: "white", fontSize: 16 }}>{t('submit')}</AppText>
        </TouchableOpacity>
      ),
    });
  }, [navigation]);  // Remove submitFeedData from deps


    const fetchDietPlans = async () => {
      try {
        const plans = await dietPlanApi.getAll();
        setDietPlans(plans);
      } catch (error) {
        Alert.alert(t('err_fetch_diet_plans'), error.message || t('err_server'));
      }
    };

    const openDietSheet = async (tag_id) => {
      if (!bottomSheetRef.current) return;
      try {
        await fetchDietPlans();
        // setSheetMode("DIET");
        setSelectedTagId(tag_id);
        bottomSheetRef.current?.snapToIndex(0);
      } catch (error) {
        Alert.alert(t('err_fetch_the_diet_plans'), error.message || t('err_server'));
      }
    };

    const onDateChange = (_, selectedDate) => {
      setShowDatePicker(false);

      if (!selectedDate) return;
      setDate(selectedDate);
    };

    const openManualSheet = (tag_id) => {
      if (!bottomSheetRef.current) return;
      setSelectedTagId(tag_id);
      // setSheetMode("MANUAL");
      bottomSheetRef.current?.snapToIndex(0);
    };

  const fetchCattles = async () => {
    setLoading(true);
    try {
        const result = await cattleApi.getMyCattles();
        setData(result.cattles);
        setLoading(false);

        const cattles = result.cattles;

        setCattleFeeds({});

        for (const cattle of cattles) {
          const data = await cattleFeedApi.getFeedLogs(cattle.tag_id, {
            feed_slot: currentSlot,
            date: formatDate(date)
          });

          const temp = {};    
          for (const obj of data) { 
            temp[obj.name] = obj.quantity_g;
          }

          const ti = cattle.tag_id;
          const newt = cattleTagIds;
          newt.push(ti);

          setCattleFeeds((prev) => ({
            ...prev,
            [ti]: temp
          }));

          const milkData = await cattleMilkApi.getMilkLogs(ti, {
            date: formatDate(date),
            time_of_day: currentSlot
          });

          setCattleMilkData((prev) => ({
            ...prev,
            [ti]: milkData.quantity_ml 
          }));

          setCattleTagIds(newt);
        }
        // Alert.alert(String(data));
    } catch (error) {
        setLoading(false);
        return Alert.alert(t('err_fetch_cattles'), error.error || error.message || t('err_server'));
    }    
  };

  useEffect(() => {
    if (!triggerSubmit) return;

    const performFeedSubmit = async () => {
      if (!date || !currentSlot) {
        Alert.alert(t('incomplete_data'));
        setTriggerSubmit(false);
        return;
      }

      // Alert.alert("Debugg", JSON.stringify(cattleFeeds));
      if (Object.keys(cattleFeeds).length === 0) {
        Alert.alert(t('no_feed_data_selected'));
        setTriggerSubmit(false);
        return;
      }

      const objToSubmit = {
        date: formatDate(date),
        time_of_day: currentSlot,
        feed_data: [],
      };
      for (const [tag, feeds] of Object.entries(cattleFeeds)) {
        const values = {};
        for (const [name, qty] of Object.entries(feeds)) {
          const idx = getIndex(name);
          if (!idx) {
            throw new Error(`${t('unknown_feed_cat')} ${name}`);
          }
          values[idx] = qty;
        }
        if (Object.keys(values).length > 0) {
          objToSubmit.feed_data.push({
            tag_id: tag,
            values,
          });
        }
      }
      if (objToSubmit.feed_data.length === 0) {
        Alert.alert(t('nothing_to_submit'));
        setTriggerSubmit(false);
        return;
      }

      setUploadingLogs(true);
      try {
        await cattleFeedApi.submitFeedLogs(objToSubmit);
        Alert.alert(t('success_label'), t('feed_logs_uploaded'));
      } catch (error) {
        // Alert.alert("Error", error.message || "Could not reach the server");
      } finally {
        setUploadingLogs(false);
        setTriggerSubmit(false);
        setCattleFeeds({});
        setFeedMasterTagId(null);
        setSelectedFeedTagIds(() => new Set([]));
        setApplyForAll(false);
      }
    };

    const performMilkSubmit = async () => {
      try {
        const objToSend = {};

        objToSend["date"] = formatDate(date);
        objToSend["time_of_day"] = currentSlot;

        objToSend["milk_data"] = cattleMilkData;

        // Alert.alert("Debugg", JSON.stringify(objToSend));


        if (Object.keys(objToSend.milk_data).length === 0) {
          return Alert.alert(t('note_label'), t('no_data_to_submit'));
        }

        await cattleMilkApi.submitMilk(objToSend);


        // Alert.alert("Successful!", "Cattle Milk Data Uploaded successfully!");
      } catch (error) {
        Alert.alert(t('err_upload_milk_data'), error.message || error.error || t('err_server'));
      } finally {
        setUploadingLogs(false);
        setTriggerSubmit(false);
        setCattleMilkData({});
        setMilkMasterTagId(null);
        setSelectedMilkTagIds(() => new Set([]));
        setApplyForAll(false);
      } 
    };

    if (currentMode === "FEED") performFeedSubmit();
    else performMilkSubmit();
  }, [triggerSubmit, cattleFeeds, date, currentSlot]);  // Include relevant deps here

  useEffect(() => {

    if (currentMode === "FEED") {
      if (!feedMasterTagId) {
        setCattleFeeds({});
        setFeedMasterTagId(null);
        setSelectedFeedTagIds(() => new Set([]));
        setApplyForAll(false);
        return;
      }

      if (applyForAll) setSelectedFeedTagIds(() => new Set(cattleTagIds));
      else setSelectedFeedTagIds(() => {
        if (feedMasterTagId) return new Set([feedMasterTagId]);
        else return new Set([]);
      })
    } else {
      if (!milkMasterTagId) {
        setCattleMilkData({});
        setMilkMasterTagId(null);
        setSelectedMilkTagIds(() => new Set([]));
        setApplyForAll(false);
        return;
      }

      if (applyForAll) setSelectedMilkTagIds(() => new Set(cattleTagIds));
      else setSelectedMilkTagIds(() => {
        if (milkMasterTagId) return new Set([milkMasterTagId]);
        else return new Set([]);
      });
    } 
    
  }, 
  [applyForAll]);

  useEffect(() => {
    if (!feedMasterTagId || !cattleFeeds[feedMasterTagId]) {
      setCattleFeeds({});
      return;
    } 

    if (selectedFeedTagIds.size === 0) {
      setSelectionFeedMode(false);
      return;
    }

    const feed = cattleFeeds[feedMasterTagId];
    const temp = {};

    for (const ti of selectedFeedTagIds) {
      temp[ti] = feed;
    }

    setCattleFeeds(temp);
  }, 
  [selectedFeedTagIds, feedMasterTagId, cattleFeeds[feedMasterTagId]]);

  useEffect(() => {
    // Alert.alert("Heyy", String(selectedMilkTagIds.size));
    if (!milkMasterTagId || !cattleMilkData[milkMasterTagId]) {
      // Alert.alert("Im here", milkMasterTagId);
      setCattleMilkData({});
      return;
    } 

    if (selectedMilkTagIds.size === 0) {
      setSelectionMilkMode(false);
      return;
    }

    const milk_data = cattleMilkData[milkMasterTagId];
    const temp = {};

    for (const ti of selectedMilkTagIds) {
      temp[ti] = milk_data;
    }

    setCattleMilkData(temp);
  }, 
  [selectedMilkTagIds, milkMasterTagId, cattleMilkData[milkMasterTagId]]);

  const formatDate = (d) => {
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    return `${yyyy}-${mm}-${dd}`;
  };

  const feedSetterFunction = (diet_plan, tag_id) => {
    const nutrients = diet_plan.nutrients || {};
    const temp = {};

    // if (Object.keys(nutrients).length !== 0) {
      for (const [, categories] of Object.entries(nutrients)) {
        for (const [category, qty] of Object.entries(categories)) {
          temp[category] = qty;
        }
      }
    // }
    

    setCattleFeeds((prev) => ({
      ...prev,
      [tag_id]: temp
    }));
  };

 
  useFocusEffect(useCallback(() => {
    if (date && currentSlot) fetchCattles();
  }, 
  [date, currentSlot]));

  if (loading) {
    return (
        <AppText>{t('loading_cattles')}</AppText>
    );
  }
  else if (uploadingLogs) {
    return (
        <AppText>{t('uploading_cattle_feed_logs')}</AppText>
    );
  }
  else {
    return (
        <View style={styles.container}>
        <View style={styles.topToggleBar}>
            {["FEED", "MILK"].map((mode) => (
            <TouchableOpacity
                key={mode}
                onPress={() => selectCurrentMode(mode)}
                style={[
                styles.buttonStyle,
                currentMode === mode && styles.isActive,
                ]}
            >
                <AppText style={styles.buttonTextStyle}>{t(mode.toLowerCase() + '_mode')}</AppText>
            </TouchableOpacity>
            ))}
        </View>

        {showDatePicker && (
          <DateTimePicker 
          value={new Date()}
          onChange={onDateChange}
          mode={'date'}
          maximumDate={new Date()}/>
        )}

        {/* 🔑 ANCHOR ZONE */}
        <View style={{ flexDirection: "row", justifyContent: "space-between", 
        marginBottom: 10,
          alignItems: "center", 
          gap: 12 }}>
          <TouchableOpacity style={{
            borderColor: "black",
            borderWidth: 1,
            borderRadius: 5,
            padding: 10
          }} onPress={() => setShowDatePicker(true)}>
            <AppText>{date.toDateString()}</AppText>
          </TouchableOpacity>

          <Picker
            selectedValue={currentSlot}
            onValueChange={setCurrentSlot}
            style={{ width: 140, color: "black" , backgroundColor: "#e5e7e8"}}
          >
            <Picker.Item label={t('morning_uppercase')} value="MORNING" />
            <Picker.Item label={t('evening_uppercase')} value="EVENING" />
          </Picker>
        </View>

        {(selectionFeedMode || selectionMilkMode) && (
          <View style={{flexDirection: "row", alignItems: "center"}}> 
            <Checkbox 
            status={applyForAll ? 'checked' : 'unchecked'}
            onPress={() => {
              // applyForAllFunction();
              const b = applyForAll;
              setApplyForAll(!b);
            }}/>
            <AppText>{t('apply_for_all_cattles')}</AppText>
          </View>
          )}

        <FlatList
            pointerEvents={isSlotOpen ? "none" : "auto"}
            data={data}
            renderItem={({ item }) => (
            <CattleCard
                tag_id={item.tag_id}
                in_milk={item.in_milk}
                breed={item.breed}
                type={item.type}
                name={item.name}
                photo={item.photo}
                dietHandler={openDietSheet}
                manualHandler={openManualSheet}
                dietPlans={dietPlans}
                fetchDietPlans={fetchDietPlans}

                feedData={cattleFeeds[item.tag_id]}
                feedSetter={feedSetterFunction}

                selectionFeedMode={selectionFeedMode}
                setSelectionFeedMode={setSelectionFeedMode}

                selectedFeedTagIds={selectedFeedTagIds}
                setSelectedFeedTagIds={setSelectedFeedTagIds}

                feedMasterTagId={feedMasterTagId}
                setFeedMasterTagId={setFeedMasterTagId}

                cattleMilkData={cattleMilkData}
                setCattleMilkData={setCattleMilkData}

                selectedMilkTagIds={selectedMilkTagIds}
                setSelectedMilkTagIds={setSelectedMilkTagIds}

                milkMasterTagId={milkMasterTagId}
                setMilkMasterTagId={setMilkMasterTagId}

                currentMode={currentMode}

                selectionMilkMode={selectionMilkMode}
                setSelectionMilkMode={setSelectionMilkMode}
            />
            )}
            keyExtractor={(item, index) => item.id + index}
        />

        <BottomSheet
            ref={bottomSheetRef}
            snapPoints={snapPoints}
            index={-1}
            enablePanDownToClose={true}
            onClose={() => setSheetMode(null)}
            style={{borderColor: "black", borderWidth: 1, borderRadius: 12}}
            >
            {/* <BottomSheetView style={{ flex: 1, padding: 16 }}>
                <AppText style={styles.sheetTitle}>Selected Values Appear Here:</AppText> */}

                <BottomSheetScrollView
                style={{ flex: 1, padding: 10 }}
                contentContainerStyle={{ paddingBottom: 40 }}
                keyboardShouldPersistTaps="handled">
                  {FEED_FORM_SCHEMA(t).map(group => (
                    <View key={group.nutrient} style={styles.groupBlock}>
                      <AppText style={styles.groupTitle}>{group.nutrient}</AppText>

                      {group.fields.map(field => (
                        <View key={field.key} style={styles.inputRow}>
                          <AppText style={styles.label}>{field.label}</AppText>

                          <TextInput
                            keyboardType="numeric"
                            placeholder="0"
                            placeholderColor={"black"}
                            textColor="black"
                            value={
                              cattleFeeds[selectedTagId]?.[field.key]?.toString() ?? "0"
                            }
                            onChangeText={(text) => {
                              const value = Number(text) || 0;

                              setCattleFeeds(prev => ({
                                ...prev,
                                [selectedTagId]: {
                                  ...(prev[selectedTagId] ?? {}),
                                  [field.key]: value,
                                },
                              }));
                            }}
                            style={styles.input}
                          />
                        </View>
                      ))}
                    </View>
                  ))}
                </BottomSheetScrollView>

            {/* </BottomSheetView> */}
        </BottomSheet>


        </View>

    );
  }
  
}

const styles = StyleSheet.create({
  container: {
    padding: 10,
    flex: 1,
  },

  topToggleBar: {
    flexDirection: "row",
    borderRadius: 12,
    backgroundColor: "#E5E7EB", 
    overflow: "hidden",        // 🔥 THIS is critical
    borderColor: "black",
    borderWidth: 1,
    marginBottom: 10
  },

  buttonStyle: {
    flex: 1,
    paddingVertical: 10,
    alignItems: "center",
    justifyContent: "center",
  },

  buttonTextStyle: {
    fontSize: 14,
    fontWeight: "600",
    color: "#374151",
  },

  isActive: {
    backgroundColor: "#FFFFFF",
  },

  dropdownAnchor: {
    position: "relative",   // 🔥 creates a local coordinate system
    height: 40,             // height of the collapsed dropdown button
    marginBottom: 8,
    overflow: "visible"
  },

  dropdownWrapper: {
    position: "absolute",
    right: 0,
    top: 0,
    zIndex: 1000,           // iOS
    elevation: 10,          // Android
  },

  sheetTitle: {
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 12,
  },

  groupBlock: {
    marginBottom: 20,
  },

  groupTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#111827",
    marginBottom: 8,
  },

  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },

  label: {
    flex: 1,
    fontSize: 13,
    color: "#374151",
  },

  input: {
    width: 90,
    paddingVertical: 6,
    paddingHorizontal: 8,
    borderWidth: 1,
    borderColor: "#D1D5DB",
    borderRadius: 6,
    textAlign: "right",
    backgroundColor: "#FFFFFF",
  },
});