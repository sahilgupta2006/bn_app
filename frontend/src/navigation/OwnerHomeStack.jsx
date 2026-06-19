import { createNativeStackNavigator } from "@react-navigation/native-stack";
import CattleMgmtStack from "./CattleMgmtStack";
import OwnerHomeScreen from "../screens/owner/OwnerHomeScreen";
import FeedMilkHomeScreen from "../screens/owner/feed_milk/FeedMilkHomeScreen";
import DietPlansScreen from "../screens/owner/feed_milk/DietPlansScreen";
import OwnerAppointmentsHistory from "../screens/owner/appointments/OwnerAppointmentsHistory";

import FindDoctorsScreen from "../screens/owner/doctor_discovery/FindDoctorsScreen";
import DoctorDiscoveryStack from "./DoctorDiscoveryStack";
import AnalyticsHomeScreen from "../screens/owner/analytics/AnalyticsHomeScreen";
import ViewNotificationList from "../screens/doctor/notifications/ViewNotificationList";
import ViewAppointmentRequest from "../screens/doctor/appointment_handling/ViewAppointmentRequest";
import CattleAnalyticsScreen from "../screens/doctor/appointment_handling/CattleAnalyticsScreen";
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
                    name="DietPlans"
                    component={DietPlansScreen}
                    options={{ title: "My Diet Plans", headerTintColor:"white"}}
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
                
                <Stack.Screen
                    name="OwnerNotifications"
                    component={ViewNotificationList}
                    options={{ title: "Notifications", headerTintColor: "white" }}
                />

                <Stack.Screen
                    name="ViewAppointmentRequest"
                    component={ViewAppointmentRequest}
                    options={{ title: "Appointment Request", headerTintColor: "white" }}
                />

                <Stack.Screen
                    name="OwnerAppointmentsHistory"
                    component={OwnerAppointmentsHistory}
                    options={{ title: "Family Health", headerTintColor: "white" }}
                />

                <Stack.Screen
                    name="CattleAnalyticsScreen"
                    component={CattleAnalyticsScreen}
                    options={{ title: "Cattle Details", headerTintColor: "white" }}
                />
            </Stack.Navigator>
            <LanguageModal />
        </>
    );
}