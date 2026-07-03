import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { useTranslation } from "react-i18next";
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
    const { t } = useTranslation();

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
                <Stack.Screen options={{title: t('nav_home'), 
                    headerTintColor: "white"}} 
                    name={"OwnerHome"} component={OwnerHomeScreen} />

                <Stack.Screen options={{headerShown: false}} name={"CattleMgmtStack"} component={CattleMgmtStack}/>
                <Stack.Screen
                    name="FeedMilk"
                    component={FeedMilkHomeScreen}
                    options={{ title: t('nav_feed_milk'), headerTintColor:"white"}}
                    />
                <Stack.Screen
                    name="DietPlans"
                    component={DietPlansScreen}
                    options={{ title: t('nav_my_diet_plans'), headerTintColor:"white"}}
                    />

                <Stack.Screen
                    name="DoctorDiscovery"
                    component={DoctorDiscoveryStack}
                    options={{ headerShown: false }}
                    />

                <Stack.Screen
                    name="Analytics"
                    component={AnalyticsHomeScreen}
                    options={{ title: t('analytics'), headerTintColor: "white"}}
                    />
                
                <Stack.Screen
                    name="OwnerNotifications"
                    component={ViewNotificationList}
                    options={{ title: t('notifications'), headerTintColor: "white" }}
                />

                <Stack.Screen
                    name="ViewAppointmentRequest"
                    component={ViewAppointmentRequest}
                    options={{ title: t('appointment_request'), headerTintColor: "white" }}
                />

                <Stack.Screen
                    name="OwnerAppointmentsHistory"
                    component={OwnerAppointmentsHistory}
                    options={{ title: t('family_health'), headerTintColor: "white" }}
                />

                <Stack.Screen
                    name="CattleAnalyticsScreen"
                    component={CattleAnalyticsScreen}
                    options={{ title: t('nav_cattle_details'), headerTintColor: "white" }}
                />
            </Stack.Navigator>
            <LanguageModal />
        </>
    );
}