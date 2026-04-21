
import { useEffect, useState } from "react";
import { StyleSheet, TouchableOpacity, View, Text, Alert, FlatList, RefreshControl, ImageBackground } from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import FeedingMilkChart from "../../../components/FeedingMilkChart";
// import { FlatList, RefreshControl } from "react-native";
import apiClient from "../../../api/client";
import { cattleFeedApi } from "../../../api/cattleFeed";
import { cattleMilkApi } from "../../../api/cattleMilk";
// import { View } from "react-native-reanimated/lib/typescript/Animated";
import Image from "react-native-image-fallback";
import { cattleApi } from "../../../api/cattles";

import AppText from "../../../components/AppText";
import { useTranslation } from "react-i18next";

const FALLBACK_IMAGE = require("../../../assets/photo_not_loaded_placeholder.jpg")

const CattleCard = ({ cattle, color, onPress }) => {
  const { t } = useTranslation();
  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={onPress}
      style={[styles.cardWrapper, { backgroundColor: color, marginLeft: 10 }]}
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

      <AppText numberOfLines={1} style={{lineHeight: 20}}>
        {cattle.name || t('test_name')}
      </AppText>
      <AppText style={{lineHeight: 20}}>{t('tag_id_prefix')}{cattle.tag_id}</AppText>
      <AppText style={{lineHeight: 20}}>{cattle.type}</AppText>
      <AppText style={{lineHeight: 20}}>{cattle.breed}</AppText>

    </TouchableOpacity>
  );
};

export default function AnalyticsHomeScreen() {
    const { t } = useTranslation();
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

                    sum /= 1000.0;

                    milkValues[formattedDate][tslot] = sum;
                }
                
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
            Alert.alert(t('err_fetch_logs'), error.message || error.error || t('err_server'));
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
                    <>
                    <AppText style={{fontSize: 18, fontWeight: "bold"
                        ,marginBottom: 10
                    }}>{(selectedCattle === null) ? t('overall_summary') : t('summary_selected')}</AppText>
                    {(Object.keys(feedDataTotal).length === 7 && Object.keys(milkDataTotal).length === 7) ? (
                        <FeedingMilkChart x={7} date={date} setShowDatePicker={setShowDatePicker}
                        feed_data={feedDataTotal}
                        milk_data={milkDataTotal}
                    slot={slot} setSlot={setSlot}/>) : (
                        <View style={{justifyContent: "center", alignItems: "center"}}>
                            <AppText style={{fontSize: 14, fontWeight: "bold"}}>{t('preparing_chart')}</AppText>
                        </View>
                    )}
                    </>
                )
        
            case "CATTLE_LIST":
                if (cattleList.length === 0) {
                    return (
                        <AppText>{t('no_cattles_owned')}</AppText>
                    );
                } else {
                    return (
                        // <AppText>TODO: cattle list to individually show a cattles analytics</AppText>
                        <>
                            <AppText style={{fontSize: 18, fontWeight: "bold"}}>{t('my_cattles')}</AppText>
                            <FlatList 
                            data={cattleList}
                            keyExtractor={(item) => item.id}
                            // style={{height: 120}}
                            showsHorizontalScrollIndicator={false}
                            horizontal
                            renderItem={({item}) => (
                                <CattleCard cattle={item} color={(selectedCattle === item.id) ? "#3461eb" : "#ffffff"} onPress={() => handleShowCattleStat(item.id)}/>
                            )}
                            />
                        </>
                        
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
                refreshControl={(
                    <RefreshControl onRefresh={fetchData} refreshing={refreshing}/>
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
        padding: 10,
        backgroundColor: "#F7F8FA"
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
},

imageWrapper: {
  width: 100,
  height: 100,
  borderRadius: 10,
  overflow: "hidden",
  marginBottom: 6,
  backgroundColor: "#EEE", // 👈 helps placeholder feel intentional
},

image: {
  width: "100%",
  height: "100%",
},

});