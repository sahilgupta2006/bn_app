import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  Image,
  Alert,
  Linking
} from "react-native";

import { useCallback, useState } from "react";
import { FlatList, TextInput } from "react-native-gesture-handler";
import { useTranslation } from "react-i18next";

import hashColorFromId from "../utils/hashColorFromId";
import { Checkbox } from "react-native-paper";

import AppText from "./AppText";

export default function CattleCard({
  tag_id,
  name,
  breed,
  type,
  in_milk,
  photo, // <-- URL string
  dietHandler,
  manualHandler,
  fetchDietPlans,
  dietPlans,

  feedData,
  feedSetter,

  selectionFeedMode,
  setSelectionFeedMode,

  selectedFeedTagIds,
  setSelectedFeedTagIds,

  selectedMilkTagIds,
  setSelectedMilkTagIds,

  feedMasterTagId,
  setFeedMasterTagId,

  milkMasterTagId,
  setMilkMasterTagId,

  cattleMilkData,
  setCattleMilkData,

  currentMode,

  selectionMilkMode,
  setSelectionMilkMode
}) {
  const { t } = useTranslation();
  const [expandedMode, setExpandedMode] = useState(false);
  const [showDietPlans, setShowDietPlans] = useState(false);

  const [imgError, setImgError] = useState(false);

  const [loading, setLoading] = useState(false);
  const [color, setColor] = useState(null);

  const handleDietPlanButtonClick = async () => {
    const b = showDietPlans;

    if (!b) {
      try {
        setLoading(true);
        await fetchDietPlans();
        setShowDietPlans(!b);
        setLoading(false);
      } catch (error) {
        setLoading(false);
        Alert.alert("Error fetching diet plans", error.error || error.message || "Could not reach the server");
      }
    } else {
      setShowDietPlans(!b);
    }
  };

  const handleDropDown = () => {
    if (currentMode === "FEED") setExpandedMode((prev) => !prev);
  };

  const removeItem = useCallback(({ item, currentMode }) => {
    if (currentMode === "FEED") {
      setSelectedFeedTagIds((prev) => {
        // Create a new Set from the old one (Immutable update)
        const newSet = new Set(prev);
        
        if (feedMasterTagId === tag_id && prev.size > 1) {
          Alert.alert("Not Allowed!", "This cattle's feed data is being used for filling other cattles' info!");
          return prev;
        }

        newSet.delete(item);
        
        if (newSet.size === 0) {
          setFeedMasterTagId(null);
        }

        return newSet;
      });
    } else {
      setSelectedMilkTagIds((prev) => {
        const newSet = new Set(prev);

        if (milkMasterTagId === tag_id && prev.size > 1) {
          Alert.alert("Not Allowed!", "This cattle's milk data is being used for filling other cattles' info!");
          return prev; 
        }

        newSet.delete(item);

        if (newSet.size === 0) {
          setMilkMasterTagId(null);
        }

        return newSet;
      })
    }
    
  }, [feedMasterTagId, tag_id, setSelectedFeedTagIds, setFeedMasterTagId, milkMasterTagId, setMilkMasterTagId, setSelectedMilkTagIds,
    setMilkMasterTagId
  ]); // Dependencies

  const addItem = useCallback(({ item, currentMode }) => {
    if (currentMode === "FEED") {
      setSelectedFeedTagIds((prev) => {
        const newSet = new Set(prev);
        newSet.add(item);
        // Linking.openSettings();
        return newSet;
      });
    } else {
      setSelectedMilkTagIds((prev) => {
        const newSet = new Set(prev);
        newSet.add(item);
        return newSet;
      });
    }
    
  }, [setSelectedFeedTagIds, setSelectedMilkTagIds]);


  return (
    <View style={{flexDirection: "column"}}>
      {((currentMode === "FEED" && selectionFeedMode) || (currentMode === "MILK" && selectionMilkMode)) && (
        <Checkbox
        status={(selectedFeedTagIds.has(tag_id) || selectedMilkTagIds.has(tag_id)) ? 'checked' : 'unchecked'}
        onPress={() => {
          // Alert.alert("", currentMode);
          if (currentMode === "FEED") {
            if (selectedFeedTagIds.has(tag_id)) {
              removeItem({ item: tag_id, currentMode: currentMode });
            } else {
              addItem({ item: tag_id, currentMode: currentMode });
            }
          } else {
            // Alert.alert("", currentMode);
            if (selectedMilkTagIds.has(tag_id)) {
              removeItem({ item: tag_id, currentMode: currentMode });
            } else {
              addItem({ item: tag_id, currentMode: currentMode });
            }
          }
        }}
        />
        )}

      <View style={[styles.container, color && {backgroundColor: color}]}>
      {/* TOP ROW: IMAGE + DETAILS */}
      <View style={{ flexDirection: "row" }}>
        {/* IMAGE */}
        <Image
          source={
            (!photo || imgError)
              ? require("../assets/photo_not_loaded_placeholder.jpg")
              : {uri: photo} 
          }
          // source
          onError={() => {setImgError(true)}}
          defaultSource={require("../assets/photo_not_loaded_placeholder.jpg")}
          style={styles.photo}
          resizeMode="cover"
        />

        {/* TEXT CONTENT */}
        <View style={{ flex: 1, marginLeft: 10 }}>
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
            }}
          >
            <AppText style={styles.titleText}>{name} [TAG: {tag_id}]</AppText>

            {in_milk && (
              <View style={styles.inMilkMarkerStyle}>
                <AppText style={{ fontSize: 12 }}>{t('in_milk')}</AppText>
              </View>
            )}
          </View>

          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <AppText >
              {type} · {breed}
            </AppText>

            {currentMode === "FEED" && (<TouchableOpacity
              style={styles.chevronStyle}
              onPress={handleDropDown}
            >
              <AppText>{expandedMode ? "▴" : "▾"}</AppText>
            </TouchableOpacity>)}
            
          </View>
        </View>
      </View>

      {currentMode === "MILK" && <View 
          style={{flexDirection: "row", alignItems: "center"}}>
            <Checkbox 
            status={(selectionMilkMode && milkMasterTagId === tag_id) ? "checked" : "unchecked"}
            onPress={() => {
              if (milkMasterTagId) {
                if (milkMasterTagId !== tag_id) Alert.alert("Message!", `Already a cattle selected (tag id: ${milkMasterTagId}) for applying milk (ml) values of other cattles. Unselect that cattle to proceed!`);
                else {
                  setMilkMasterTagId(null);
                  setSelectionMilkMode(false);
                  setSelectedMilkTagIds(() => new Set([]));
                }
              } else {
                setSelectionMilkMode(true);
                setMilkMasterTagId(tag_id);
                setSelectedMilkTagIds(() => new Set([tag_id]));
              }
            }}/>
            <AppText>{t('apply_for')}</AppText>
            </View>
            }

      {currentMode === "MILK" && (
        <TextInput 
          value={cattleMilkData[tag_id]}
          keyboardType="numeric"
          placeholder={t('ph_milk_extracted')}
          placeholderTextColor={"gray"}
          style={{color: "black"}}
          onChangeText={(v) => {
            const n = Number(v) || 0; 

            setCattleMilkData((prev) => ({
              ...prev,
              [tag_id]: n
            }));
          }}
        />)}

      {/* EXPANDED ACTIONS */}
      {(currentMode === "FEED" && expandedMode) && (
        <View style={{ marginTop: 10 }}>
          <View 
            style={{
              flexDirection: "row",
              justifyContent: "space-evenly",
            }}
          >
            <TouchableOpacity
              style={[styles.actionBtn, styles.primaryBtn]}
              onPress={async () => {
                handleDietPlanButtonClick();
              }}
            >
              <AppText style={styles.primaryText}>{!showDietPlans ? t('apply_diet_plan') : t('go_back')}</AppText>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.actionBtn, styles.secondaryBtn]}
              onPress={() => manualHandler(tag_id)}
            >
              <AppText style={styles.secondaryText}>{t('fill_manually')}</AppText>
            </TouchableOpacity>

            {showDietPlans && (
              <TouchableOpacity
              style={[styles.actionBtn, styles.secondaryBtn]}
              onPress={() => setColor("#FFFFFF")}
            >
              <AppText style={styles.secondaryText}>X</AppText>
            </TouchableOpacity>
            )}
          </View>
          <AppText></AppText>
          {loading && <AppText>{t('fetching_diet_plans')}</AppText>}
          <View 
          style={{flexDirection: "row", alignItems: "center"}}>
            {currentMode === "FEED" && (<Checkbox 
            status={(selectionFeedMode && feedMasterTagId === tag_id) || (selectionMilkMode && milkMasterTagId === tag_id) ? "checked" : "unchecked"}
            onPress={() => {
              if (currentMode === "FEED") {
                if (feedMasterTagId) {
                  if (feedMasterTagId !== tag_id) Alert.alert("Message!", `Already a cattle selected (tag id: ${feedMasterTagId}) for applying feed values of other cattles. Unselect that cattle to proceed!`);
                  else {
                    setFeedMasterTagId(null);
                    setSelectionFeedMode(false);
                    setSelectedFeedTagIds(() => new Set([]));
                  }
                } else {
                  setSelectionFeedMode(true);
                  setFeedMasterTagId(tag_id);
                  setSelectedFeedTagIds(() => new Set([tag_id]));
                }
              } else {
                if (milkMasterTagId) {
                  if (milkMasterTagId !== tag_id) Alert.alert("Message!", `Already a cattle selected (tag id: ${milkMasterTagId}) for applying milk (ml) values of other cattles. Unselect that cattle to proceed!`);
                  else {
                    setMilkMasterTagId(null);
                    setSelectionMilkMode(false);
                    setSelectedMilkTagIds(() => new Set([]));
                  }
                } else {
                  setSelectionMilkMode(true);
                  setMilkMasterTagId(tag_id);
                  setSelectedMilkTagIds(() => new Set([tag_id]));
                }
              }
              
            }}/>)}

            <AppText>{t('apply_for')}</AppText>
          </View>
          
          <View>
            {(showDietPlans) && (
              (dietPlans && dietPlans.length > 0) ?
                (
                  <FlatList
                  data={dietPlans}
                  horizontal={true}
                  keyExtractor={(item) => item.diet_plan_id}
                  renderItem={({item, idx}) => (
                    <TouchableOpacity style={[
                      styles.dietPlanButtonStyle,
                      {
                        backgroundColor: hashColorFromId(item.diet_plan_id)
                      }
                    ]}
                    onPress={() => {
                      feedSetter(item, tag_id)
                      setColor(hashColorFromId(item.diet_plan_id))
                    }}
                    onLongPress={() => dietHandler(tag_id)}
                    >
                      <AppText>{item.name}</AppText>
                    </TouchableOpacity>
                  )}
                  />
                ) : (
                  <AppText>{t('no_diet_plans')}</AppText>
                )
            )
            }
            
          </View>
        </View>
      )}
    </View>
    </View>
  );
}

const styles = StyleSheet.create({
  dietPlanButtonStyle: {
    padding: 5,
    borderColor: "black",
    borderWidth: 1,
    borderRadius: 5,
    marginRight: 5
  },
  container: {
    padding: 10,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 10,
    marginBottom: 10,
    backgroundColor: "#FFFFFF",
  },

  photo: {
    width: 60,
    height: 60,
    borderRadius: 8,
    backgroundColor: "#E5E7EB",
  },

  titleText: {
    fontSize: 15,
    fontWeight: "bold",
  },

  chevronStyle: {
    borderColor: "#E7E5EB",
    borderWidth: 1,
    borderRadius: 5,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },

  inMilkMarkerStyle: {
    backgroundColor: "#E0F2FE",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 5,
  },

  actionBtn: {
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 6,
  },

  primaryBtn: {
    backgroundColor: "#DBEAFE",
  },

  secondaryBtn: {
    backgroundColor: "#F3F4F6",
  },

  primaryText: {
    color: "#1D4ED8",
    fontWeight: "600",
    fontSize: 13,
  },

  secondaryText: {
    color: "#374151",
    fontWeight: "600",
    fontSize: 13,
  },
});