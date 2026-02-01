import { createNativeStackNavigator } from "@react-navigation/native-stack";
import CattleMgmtStack from "./CattleMgmtStack";
import OwnerHomeScreen from "../screens/owner/OwnerHomeScreen";
import FeedMilkHomeScreen from "../screens/owner/feed_milk/FeedMilkHomeScreen";

import FindDoctorsScreen from "../screens/owner/doctor_discovery/FindDoctorsScreen";
import DoctorDiscoveryStack from "./DoctorDiscoveryStack";
import AnalyticsHomeScreen from "../screens/owner/analytics/AnalyticsHomeScreen";
import { colors } from "../theme/colors";

const Stack = createNativeStackNavigator();

export default function OwnerHomeStack() {
    return (
        <Stack.Navigator
            screenOptions={{
                headerStyle: { backgroundColor: colors.primary },
                headerTintColor: colors.white,
                headerTitleStyle: { fontWeight: "bold" },
            }}
        >
            <Stack.Screen options={{title: "Home"}} name={"OwnerHome"} component={OwnerHomeScreen} />
            <Stack.Screen options={{headerShown: false}} name={"CattleMgmtStack"} component={CattleMgmtStack}/>
            <Stack.Screen
                name="FeedMilk"
                component={FeedMilkHomeScreen}
                options={{ title: "Feed & Milk" }}
                />

            <Stack.Screen
                name="DoctorDiscovery"
                component={DoctorDiscoveryStack}
                options={{ headerShown: false }}
                />

            <Stack.Screen
                name="Analytics"
                component={AnalyticsHomeScreen}
                options={{ title: "Analytics" }}
                />
        </Stack.Navigator>
    );
};