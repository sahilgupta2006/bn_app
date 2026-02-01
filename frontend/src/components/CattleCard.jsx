import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  Image,
  Alert,
  Linking,
  ActivityIndicator
} from "react-native";

import { useCallback, useState } from "react";
import { FlatList, TextInput } from "react-native-gesture-handler";

import hashColorFromId from "../utils/hashColorFromId";
import { Checkbox } from "react-native-paper";
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { colors } from '../theme/colors';
import { theme } from '../theme/theme';
import FadeInView from './animations/FadeInView';

export default function CattleCard({
  tag_id,
  breed,
  type,
  sex,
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
        Alert.alert("Error fetching diet plans", error.error || error.message || "UNKNOWN_ERROR");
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
      });
    }
    
  }, [feedMasterTagId, tag_id, setSelectedFeedTagIds, setFeedMasterTagId, milkMasterTagId, setMilkMasterTagId, setSelectedMilkTagIds]);

  const addItem = useCallback(({ item, currentMode }) => {
    if (currentMode === "FEED") {
      setSelectedFeedTagIds((prev) => {
        const newSet = new Set(prev);
        newSet.add(item);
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
    <FadeInView style={{flexDirection: "column", marginBottom: 10}}>
      {((currentMode === "FEED" && selectionFeedMode) || (currentMode === "MILK" && selectionMilkMode)) && (
        <View style={{flexDirection: 'row', alignItems: 'center', marginBottom: 4}}>
           <Checkbox
            status={(selectedFeedTagIds.has(tag_id) || selectedMilkTagIds.has(tag_id)) ? 'checked' : 'unchecked'}
            onPress={() => {
              if (currentMode === "FEED") {
                if (selectedFeedTagIds.has(tag_id)) {
                  removeItem({ item: tag_id, currentMode: currentMode });
                } else {
                  addItem({ item: tag_id, currentMode: currentMode });
                }
              } else {
                if (selectedMilkTagIds.has(tag_id)) {
                  removeItem({ item: tag_id, currentMode: currentMode });
                } else {
                  addItem({ item: tag_id, currentMode: currentMode });
                }
              }
            }}
            color={colors.primary}
          />
          <Text style={{color: colors.textPrimary, fontWeight: 'bold'}}>Select #{tag_id}</Text>
        </View>
      )}

      <View style={[styles.container, color && {backgroundColor: color}, {borderRadius: theme.roundness}]}>
      {/* TOP ROW: IMAGE + DETAILS */}
      <View style={{ flexDirection: "row" }}>
        {/* IMAGE */}
        <Image
          source={
            (!photo || imgError)
              ? require("../assets/photo_not_loaded_placeholder.jpg")
              : {uri: photo} 
          }
          onError={() => {setImgError(true)}}
          defaultSource={require("../assets/photo_not_loaded_placeholder.jpg")}
          style={styles.photo}
          resizeMode="cover"
        />

        {/* TEXT CONTENT */}
        <View style={{ flex: 1, marginLeft: 16 }}>
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: 'center'
            }}
          >
            <Text style={[styles.titleText, theme.fonts.titleMedium, {color: colors.textPrimary}]}>#{tag_id}</Text>

            {in_milk && (
              <View style={styles.inMilkMarkerStyle}>
                <Icon name="water" size={14} color={colors.primary} style={{marginRight: 4}} />
                <Text style={{ fontSize: 12, color: colors.primary, fontWeight: 'bold' }}>In Milk</Text>
              </View>
            )}
          </View>

          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
              marginTop: 6
            }}
          >
            <View style={{flexDirection: 'row', alignItems: 'center'}}>
               <Icon name="cow" size={16} color={colors.gray} style={{marginRight: 6}} />
               <Text style={[theme.fonts.bodyMedium, {color: colors.gray}]}>
                 {type} • {breed} • {sex}
               </Text>
            </View>

            {currentMode === "FEED" && (<TouchableOpacity
              style={styles.chevronStyle}
              onPress={handleDropDown}
            >
              <Icon name={expandedMode ? "chevron-up" : "chevron-down"} size={20} color={colors.textPrimary} />
            </TouchableOpacity>)}
            
          </View>
        </View>
      </View>

      {currentMode === "MILK" && <View 
          style={{flexDirection: "row", alignItems: "center", marginTop: 12}}>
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
            }}
            color={colors.secondary}
            />
            <Text style={{color: colors.textPrimary, marginLeft: 8}}>Apply this value to others...</Text>
            </View>
            }

      {currentMode === "MILK" && (
        <TextInput 
          value={cattleMilkData[tag_id] ? String(cattleMilkData[tag_id]) : ''}
          keyboardType="numeric"
          placeholder="Milk extracted (in ml)"
          placeholderTextColor={colors.gray}
          style={[styles.input, {fontFamily: theme.fonts.bodyMedium.fontFamily}]}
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
        <View style={{ marginTop: 16, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 12 }}>
          <View 
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              gap: 10
            }}
          >
            <TouchableOpacity
              style={[styles.actionBtn, styles.primaryBtn]}
              onPress={async () => {
                handleDietPlanButtonClick();
              }}
            >
              <Icon name={!showDietPlans ? "silverware-fork-knife" : "arrow-left"} size={16} color={colors.primary} style={{marginRight: 6}} />
              <Text style={styles.primaryText}>{!showDietPlans ? "Apply Diet Plan" : "Go Back"}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.actionBtn, styles.secondaryBtn]}
              onPress={() => manualHandler(tag_id)}
            >
              <Icon name="pencil" size={16} color={colors.textPrimary} style={{marginRight: 6}} />
              <Text style={styles.secondaryText}>Fill Manually</Text>
            </TouchableOpacity>

            {showDietPlans && (
              <TouchableOpacity
              style={[styles.actionBtn, {backgroundColor: colors.error + '20'}]}
              onPress={() => setColor(colors.white)}
            >
              <Icon name="close" size={16} color={colors.error} />
            </TouchableOpacity>
            )}
          </View>
          
          {loading && <ActivityIndicator size="small" color={colors.primary} style={{marginTop: 10}} />}
          
          <View 
          style={{flexDirection: "row", alignItems: "center", marginTop: 12}}>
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
              
            }}
            color={colors.secondary}
            />)}

            <Text style={{color: colors.textPrimary, marginLeft: 8}}>Apply this plan to others...</Text>
          </View>
          
          <View style={{marginTop: 10}}>
            {(showDietPlans) && (
              (dietPlans && dietPlans.length > 0) ?
                (
                  <FlatList
                  data={dietPlans}
                  horizontal={true}
                  showsHorizontalScrollIndicator={false}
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
                      <Text style={{color: colors.white, fontWeight: 'bold'}}>{item.name}</Text>
                    </TouchableOpacity>
                  )}
                  />
                ) : (
                  <Text style={{color: colors.gray, fontStyle: 'italic'}}>You don't have any diet plans!</Text>
                )
            )
            }
            
          </View>
        </View>
      )}
    </View>
    </FadeInView>
  );
}

const styles = StyleSheet.create({
  dietPlanButtonStyle: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    marginRight: 8,
    elevation: 2,
  },
  container: {
    padding: 16,
    backgroundColor: colors.surface,
    borderRadius: 12,
    elevation: 2,
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },

  photo: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: colors.border,
    borderWidth: 1,
    borderColor: colors.border,
  },

  titleText: {
    fontSize: 18,
    fontWeight: "bold",
  },

  chevronStyle: {
    padding: 4,
  },

  inMilkMarkerStyle: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary + '15',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },

  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
  },

  primaryBtn: {
    backgroundColor: colors.primary + '15',
  },

  secondaryBtn: {
    backgroundColor: colors.surfaceVariant,
  },

  primaryText: {
    color: colors.primary,
    fontWeight: "600",
    fontSize: 13,
  },

  secondaryText: {
    color: colors.textPrimary,
    fontWeight: "600",
    fontSize: 13,
  },
  
  input: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    padding: 10,
    marginTop: 12,
    color: colors.textPrimary,
  }
});