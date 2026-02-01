
import { useEffect, useState } from "react";
import { StyleSheet, TouchableOpacity, View, Text, Alert, FlatList, RefreshControl, ImageBackground, ActivityIndicator } from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import FeedingMilkChart from "../../../components/FeedingMilkChart";
// import { FlatList, RefreshControl } from "react-native";
import apiClient from "../../../api/client";
import { cattleFeedApi } from "../../../api/cattleFeed";
import { cattleMilkApi } from "../../../api/cattleMilk";
// import { View } from "react-native-reanimated/lib/typescript/Animated";
import Image from "react-native-image-fallback";
import { cattleApi } from "../../../api/cattles";

import { colors } from "../../../theme/colors";
import { theme } from "../../../theme/theme";
import FadeInView from "../../../components/animations/FadeInView";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";

const FALLBACK_IMAGE = require("../../../assets/photo_not_loaded_placeholder.jpg")

const CattleCard = ({ cattle, color, onPress, isSelected }) => {
  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={onPress}
      style={[
        styles.cardWrapper, 
        { 
            backgroundColor: color, 
            marginLeft: 10,
            borderColor: isSelected ? colors.primary : colors.border,
            borderWidth: isSelected ? 2 : 1
        }
      ]}
    >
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

      <Text numberOfLines={1} style={[styles.cardName, {color: isSelected ? colors.white : colors.textPrimary}]}>
        {cattle.name || "TEST_NAME"}
      </Text>
      <Text style={[styles.cardSub, {color: isSelected ? colors.surfaceVariant : colors.textSecondary}]}>Tag ID: {cattle.tag_id}</Text>
      <Text style={[styles.cardSub, {color: isSelected ? colors.surfaceVariant : colors.textSecondary}]}>{cattle.type}</Text>
      <Text style={[styles.cardSub, {color: isSelected ? colors.surfaceVariant : colors.textSecondary}]}>{cattle.breed}</Text>

    </TouchableOpacity>
  );
};

export default function AnalyticsHomeScreen() {
    const [date, setDate] = useState(new Date());
    const [showDatePicker, setShowDatePicker] = useState(false);
    const [slot, setSlot] = useState("MORNING");

    const [cattleList, setCattleList] = useState([]);

    // const [xPoints, setXPoints] = useState([]);
    const [feedDataTotal, setFeedDataTotal] = useState({});
    const [milkDataTotal, setMilkDataTotal] = useState({});

    const [cattleFeedData, setCattleFeedData] = useState({});
    const [cattleMilkData, setCattleMilkData] = useState({});

    const [selectedCattle, setSelectedCattle] = useState(null);

    const [refreshing, setRefreshing] = useState(false);

    const SECTIONS = [
        "TOTAL_ANALYTICS",
        "CATTLE_LIST"
    ];

    const onDateChange = (_, d) => {
        setShowDatePicker(false);

        if (!d) return;
        setDate(d);
    }

    const setDataForAll = () => {
        // const dates = [];

        // if (Object.keys(cattleFeedData).length === 0 || )
        const feedValues = {};
        const milkValues = {};

        const endDate = date;
        for (let i = 6; i >= 0; i--) {
            const currentDate = new Date(endDate);
            currentDate.setDate(endDate.getDate() - i);
            
            // Add the date to the array (customize format as needed)
            // Example format: "YYYY-MM-DD"
            const formattedDate = currentDate.toISOString().split('T')[0]; 
            feedValues[formattedDate] = {"MORNING": 0.0, "EVENING": 0.0};


            if (cattleFeedData[formattedDate]) {
            // else {
                const objs = Object.values(cattleFeedData[formattedDate]);

                for (const tslot of ["MORNING", "EVENING"]) {
                    let sum = 0;
                    for (const obj of objs) {
                        if (!obj[tslot]) sum += 0;
                        else {
                            const vals = Object.values(obj[tslot]);
                            for (const val of vals) {
                                sum += val;
                            }
                        }
                    }
                    sum /= 1000.0;

                    feedValues[formattedDate][tslot] = sum;
                }
                
            }
        }

        for (let i = 6; i >= 0; i--) {
            const currentDate = new Date(endDate);
            currentDate.setDate(endDate.getDate() - i);
            
            // Add the date to the array (customize format as needed)
            // Example format: "YYYY-MM-DD"
            const formattedDate = currentDate.toISOString().split('T')[0]; 
            milkValues[formattedDate] = {"MORNING": 0.0, "EVENING": 0.0};

            if (cattleMilkData[formattedDate]) {
            // else {
                const objs = Object.values(cattleMilkData[formattedDate]);

                for (const tslot of ["MORNING", "EVENING"]) {
                    let sum = 0;
                    for (const obj of objs) {
                        if (!obj[tslot]) sum += 0;
                        else {
                            sum += obj[tslot].quantity_ml;
                        }
                    }
                }

                sum /= 1000.0;

                milkValues[formattedDate][tslot] = sum;
            }
            
        }
        // setXPoints(dates);

        setFeedDataTotal(feedValues);
        setMilkDataTotal(milkValues);
    };

    useEffect(() => {
        if (selectedCattle === null) {
            setDataForAll();
        }
    }, [selectedCattle]);

    const fetchData = async () => {
        if (!date || !slot) return;
        setRefreshing(true);

        try {
            const cattlesData = await cattleApi.getMyCattles();
            // Alert.alert("test", JSON.stringify(cattlesData));
            setCattleList(cattlesData["cattles"]);

            const feedData = await cattleFeedApi.getWeeklyLogs(date.toISOString().split("T")[0]);
            const milkData = await cattleMilkApi.getWeeklyLogs(date.toISOString().split("T")[0]);

            setCattleFeedData(feedData);
            setCattleMilkData(milkData);

            // setDataForAll();

            setRefreshing(false);
        } catch (error) {
            setRefreshing(false);
            Alert.alert("Error fetching weekly logs!", error.message || error.error || "UNKNOWN_ERROR");
        }
    };

    const handleShowCattleStat = (cattle_id) => {

        if (selectedCattle === cattle_id) {
            setSelectedCattle(null);
        } else {
            setSelectedCattle(cattle_id);
                // setSelectedCattle(cattle_id);
            }
        }
        
    const showCattleStat = () => {
        const feedValues = {};
        const milkValues = {};
        const cattle_id = selectedCattle;
        if (date && slot) {
            const endDate = date;
            for (let i = 6 ; i >= 0 ; i--) {
                const currentDate = new Date(endDate);
                currentDate.setDate(endDate.getDate() - i);

                const formattedDate = currentDate.toISOString().split("T")[0];

                feedValues[formattedDate] = {"MORNING" :0.0, "EVENING": 0.0};
                milkValues[formattedDate] = {"MORNING": 0.0, "EVENING": 0.0};

                for (const tslot of ["MORNING", "EVENING"]) {
                    if (cattleFeedData[formattedDate] && 
                        cattleFeedData[formattedDate][cattle_id] &&
                        cattleFeedData[formattedDate][cattle_id][tslot]
                    ) {
                        let sum = 0;
                        for (const val of Object.values(cattleFeedData[formattedDate][cattle_id][tslot])) {
                            sum += val;
                        }

                        feedValues[formattedDate][tslot] = sum/1000.0;
                    }

                    if (cattleMilkData[formattedDate] &&
                        cattleMilkData[formattedDate][cattle_id] &&
                        cattleMilkData[formattedDate][cattle_id][tslot]
                    ) {
                        milkValues[formattedDate][tslot] = cattleMilkData[formattedDate][cattle_id][tslot]["quantity_ml"]/1000.0;
                    }
                }
            }

            setFeedDataTotal(feedValues);
            setMilkDataTotal(milkValues);
        }

    }
    useEffect(() => {
        fetchData();
    }, [date]);

    useEffect(() => {
        if (selectedCattle === null) {
            setDataForAll();
        } else {
            showCattleStat();
        }
    }, [selectedCattle, cattleFeedData, cattleMilkData])


    // useEffect(() => {})

    const decide = (item) => {
        switch (item) {
            case "TOTAL_ANALYTICS":
                return (
                    <FadeInView>
                        <Text style={[theme.fonts.headlineSmall, {color: colors.textPrimary, marginBottom: 10}]}>
                            {(selectedCattle === null) ? "Overall Summary of All Cattles: " : "Summary for selected cattle: "}
                        </Text>
                        {(Object.keys(feedDataTotal).length === 7 && Object.keys(milkDataTotal).length === 7) ? (
                            <FeedingMilkChart date={date} setShowDatePicker={setShowDatePicker}
                            feed_data={feedDataTotal}
                            milk_data={milkDataTotal}
                        slot={slot} setSlot={setSlot}/>) : (
                            <View style={{justifyContent: "center", alignItems: "center", padding: 20}}>
                                <ActivityIndicator size="large" color={colors.primary} />
                                <Text style={{fontSize: 14, fontWeight: "bold", color: colors.gray, marginTop: 10}}>Preparing Chart...</Text>
                            </View>
                        )}
                    </FadeInView>
                )
        
            case "CATTLE_LIST":
                if (cattleList.length === 0) {
                    return (
                        <FadeInView style={{marginTop: 20}}>
                             <Text style={{color: colors.gray, textAlign: 'center'}}>No Cattles Found! Maybe network error, refresh!</Text>
                        </FadeInView>
                    );
                } else {
                    return (
                        // <Text>TODO: cattle list to individually show a cattles analytics</Text>
                        <FadeInView style={{marginTop: 20}}>
                            <Text style={[theme.fonts.titleMedium, {color: colors.textPrimary, marginBottom: 10}]}>Your Cattles:</Text>
                            <FlatList 
                            data={cattleList}
                            keyExtractor={(item) => item.id}
                            // style={{height: 120}}
                            showsHorizontalScrollIndicator={false}
                            horizontal
                            contentContainerStyle={{paddingBottom: 10}}
                            renderItem={({item}) => (
                                <CattleCard 
                                    cattle={item} 
                                    color={(selectedCattle === item.id) ? colors.primary : colors.surface} 
                                    isSelected={selectedCattle === item.id}
                                    onPress={() => handleShowCattleStat(item.id)}
                                />
                            )}
                            />
                        </FadeInView>
                        
                    )
                }
                

            default:
                break;
        }
    };

    return (
        <View style={styles.container}>
            <FlatList 
                data={SECTIONS}
                contentContainerStyle={{paddingBottom: 20}}
                refreshControl={(
                    <RefreshControl onRefresh={fetchData} refreshing={refreshing} colors={[colors.primary]} />
                )}
                renderItem={({item}) => (decide(item))}
            />
            {showDatePicker && (<DateTimePicker 
                value={date}
                maximumDate={new Date()}
                mode={'date'}
                onChange={(e, d) => onDateChange(e,d)}
            />)}
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        padding: 16,
        backgroundColor: colors.background
    },
    datePickerRowStyle: {
        flexDirection: "row",
        justifyContent: "flex-end",
        marginBottom: 10
    },
    smallCard: {
        width: 90,
        alignItems: "center",
        padding: 10,
        borderRadius: 10
    },
    avatarStyle: {
        width: 50,
        height: 50,
        borderRadius: 25
    },
    cardWrapper: {
        //   width: 100,
        alignItems: "center",
        padding: 10,
        borderRadius: 12,
        elevation: 2,
        shadowColor: colors.shadow,
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.2,
        shadowRadius: 1.41,
    },

    imageWrapper: {
        width: 100,
        height: 100,
        borderRadius: 10,
        overflow: "hidden",
        marginBottom: 8,
        backgroundColor: colors.surfaceVariant, // 👈 helps placeholder feel intentional
    },

    image: {
        width: "100%",
        height: "100%",
    },

    cardName: {
        fontWeight: 'bold',
        fontSize: 14,
        marginBottom: 2
    },
    cardSub: {
        fontSize: 12,
    }

});
