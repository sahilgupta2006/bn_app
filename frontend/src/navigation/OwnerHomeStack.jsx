import { createNativeStackNavigator } from "@react-navigation/native-stack";
import CattleMgmtStack from "./CattleMgmtStack";
import OwnerHomeScreen from "../screens/owner/OwnerHomeScreen";
import FeedMilkHomeScreen from "../screens/owner/feed_milk/FeedMilkHomeScreen";

import FindDoctorsScreen from "../screens/owner/doctor_discovery/FindDoctorsScreen";
import DoctorDiscoveryStack from "./DoctorDiscoveryStack";
import AnalyticsHomeScreen from "../screens/owner/analytics/AnalyticsHomeScreen";
import useLanguageModal from "../hooks/useLanguageModal";

const Stack = createNativeStackNavigator();

export default function OwnerHomeStack() {
    const { LanguageModal, languageHeaderButton } = useLanguageModal();

    return (
        <>
            <Stack.Navigator screenOptions={
                {
                    headerStyle: {
                        backgroundColor: "green"
                    },
                    headerRight: () => languageHeaderButton,
                }
            }>
                <Stack.Screen options={{title: "Home", 
                    headerTintColor: "white"}} 
                    name={"OwnerHome"} component={OwnerHomeScreen} />

                <Stack.Screen options={{headerShown: false}} name={"CattleMgmtStack"} component={CattleMgmtStack}/>
                <Stack.Screen
                    name="FeedMilk"
                    component={FeedMilkHomeScreen}
                    options={{ title: "Feed & Milk", headerTintColor:"white"}}
                    />

                <Stack.Screen
                    name="DoctorDiscovery"
                    component={DoctorDiscoveryStack}
                    options={{ headerShown: false }}
                    />

                <Stack.Screen
                    name="Analytics"
                    component={AnalyticsHomeScreen}
                    options={{ title: "Analytics", headerTintColor: "white"}}
                    />
            </Stack.Navigator>
            <LanguageModal />
        </>
    );
}