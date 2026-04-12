
import { View, FlatList, Alert, StyleSheet, TouchableOpacity } from "react-native";
import { notificationsApi } from "../../../api/notificationsApi";
import { ActivityIndicator } from "react-native-paper";
import { useEffect, useState } from "react";
import { RefreshControl } from "react-native-gesture-handler";
// import { FlatList } from "react-native-gesture-handler";

import AppText from "../../../components/AppText";
import { useAppContext } from "../../../context/AppContext";
import Toast from "react-native-toast-message";

const NotificationItem = ({ item, onPress, onReadPress, onDelete }) => {
    return (
        <TouchableOpacity 
         onPress={onPress} 
         style={[
            styles.card,
            { backgroundColor: item.read ? "#f5f5f5" : "#e8f0ff" }
        ]}>
            <View style={{ flex: 1 }}>
                <AppText style={styles.body}>{item.body}</AppText>
                <AppText style={styles.time}>
                    {new Date(item.createdAt).toLocaleString()}
                </AppText>
            </View>

            <View style={styles.actions}>
                {!item.read && (
                    <TouchableOpacity onPress={() => onReadPress(item)}>
                        <AppText style={styles.markRead}>Mark Read</AppText>
                    </TouchableOpacity>
                )}

                <TouchableOpacity onPress={() => onDelete(item)}>
                    <AppText style={styles.delete}>Delete</AppText>
                </TouchableOpacity>
            </View>
        </TouchableOpacity>
    );
};

export default function ViewNotificationList({ route, navigation }) {
    const [refreshing, setRefreshing] = useState(false);
    const [firstLoad, setFirstLoad] = useState(false);
    // const [notifications, setNotifications] = useState([]);

    const {notifications, unread, addNotification, removeNotification, updateNotification} = useAppContext();
    const user_type = route.params.user_type;

    const fetchNotifications = async () => {
        if (!user_type || (user_type !== "DOCTOR" && user_type !== "OWNER")) return;

        try {
            setRefreshing(true);
            const data = await notificationsApi.getNotifications(user_type);
            // Alert.alert("test", JSON.stringify(data));
            for (const d of data) {
                addNotification(d);
            }

        } catch (error) {
            Toast.show({type:'error', text1:"Error fetching notifications", text2:error.error || error.message, position: 'bottom'});
        } finally {
            setRefreshing(false);
        }
    };

    useEffect(() => {
        const func = async () => {
            if (!user_type || (user_type !== "DOCTOR" && user_type !== "OWNER")) return;

            try {
                setFirstLoad(true);
                const data = await notificationsApi.getNotifications(user_type);
                for (const d of data) {
                    addNotification(d);
                }
            } catch (error) {
                Toast.show({type:'error', text1:"Error fetching notifications", text2:error.error || error.message, position: 'bottom'});
            } finally {
                setFirstLoad(false);
            }
        };

        func(); 
    }, []);

    const handleMarkRead = async (item) => {
        try {
            await notificationsApi.patchNotification(
                user_type,
                item.id,
                { read: true }
            );

            updateNotification([{
                notification_id: item.id,
                read: !item.read
            }]);
        } catch (err) {
            Toast.show({type:'error', text1:'Error updating notification', text2: err.error || err.message, position: 'bottom'});
        }
    };

    const handleDelete = async (item) => {
        try {
            await notificationsApi.deleteNotification(
                user_type,
                item.id
            );

            removeNotification(item.id);
        } catch (err) {
            Toast.show({type:'error', text1:"Error deleting notification", text2: err.error || err.message, position: 'bottom'});
        }
    };

    return (
        <View style={styles.container}>
            {firstLoad ? (
                <ActivityIndicator color="#000" />
            ) : (
                <FlatList
                    data={Object.entries(notifications)
                        .map(([id, val]) => ({
                            id,
                            ...val
                        }))
                        .sort((a, b) => b.createdAt - a.createdAt)
                    }
                    keyExtractor={(item) => item.id}
                    refreshControl={
                        <RefreshControl
                            refreshing={refreshing}
                            onRefresh={fetchNotifications}
                        />
                    }
                    renderItem={({ item }) => (
                        <NotificationItem
                            item={item}
                            onReadPress={handleMarkRead}
                            onPress={() => {
                                navigation.navigate("ViewAppointmentRequest", {
                                    appointment_id: item.data.appointment_id
                                })
                            }}
                            onDelete={handleDelete}
                        />
                    )}
                    ListEmptyComponent={
                        <AppText style={styles.empty}>
                            No notifications
                        </AppText>
                    }
                />
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        padding: 10
    },

    card: {
        padding: 15,
        borderRadius: 10,
        marginBottom: 10,
        flexDirection: "row",
        elevation: 2
    },

    body: {
        fontSize: 14,
        marginBottom: 5
    },

    time: {
        fontSize: 12,
        color: "gray"
    },

    actions: {
        justifyContent: "space-between",
        marginLeft: 10
    },

    markRead: {
        color: "blue",
        marginBottom: 8
    },

    delete: {
        color: "red"
    },

    empty: {
        textAlign: "center",
        marginTop: 20,
        color: "gray"
    }
});