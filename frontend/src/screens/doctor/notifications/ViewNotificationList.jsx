
import { View, FlatList, Alert, StyleSheet, TouchableOpacity } from "react-native";
import { notificationsApi } from "../../../api/notificationsApi";
import { ActivityIndicator } from "react-native-paper";
import { useEffect, useState } from "react";
import { RefreshControl } from "react-native-gesture-handler";
// import { FlatList } from "react-native-gesture-handler";

import AppText from "../../../components/AppText";
import { useAppContext } from "../../../context/AppContext";
import Toast from "react-native-toast-message";
import { useTranslation } from "react-i18next";

const NotificationItem = ({ item, onPress, onReadPress, onDelete }) => {
    const { t } = useTranslation();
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
                        <AppText style={styles.markRead}>{t('mark_read')}</AppText>
                    </TouchableOpacity>
                )}

                <TouchableOpacity onPress={() => onDelete(item)}>
                    <AppText style={styles.delete}>{t('delete')}</AppText>
                </TouchableOpacity>
            </View>
        </TouchableOpacity>
    );
};

export default function ViewNotificationList({ route, navigation }) {
    const { t } = useTranslation();
    const [refreshing, setRefreshing] = useState(false);
    const [firstLoad, setFirstLoad] = useState(false);
    // const [notifications, setNotifications] = useState([]);

    const {notifications, unread, addNotification, removeNotification, updateNotification} = useAppContext();
    const user_type = route.params.user_type;

    const [hasMore, setHasMore] = useState(true);
    const [loadingMore, setLoadingMore] = useState(false);
    const [offset, setOffset] = useState(0);
    const LIMIT = 20;

    const fetchNotifications = async (isLoadMore = false) => {
        if (!user_type || (user_type !== "DOCTOR" && user_type !== "OWNER")) return;

        try {
            if (!isLoadMore && !firstLoad) setRefreshing(true);
            const currentOffset = isLoadMore ? offset : 0;
            const res = await notificationsApi.getNotifications(user_type, LIMIT, currentOffset);
            
            for (const d of res.data) {
                addNotification(d);
            }
            
            setHasMore(res.hasMore);
            setOffset(currentOffset + LIMIT);
        } catch (error) {
            Toast.show({type:'error', text1:t('err_fetch_notif'), text2:error.error || error.message, position: 'bottom'});
        } finally {
            setRefreshing(false);
            setFirstLoad(false);
            setLoadingMore(false);
        }
    };

    useEffect(() => {
        setFirstLoad(true);
        fetchNotifications(false);
    }, []);

    const handleLoadMore = () => {
        if (!loadingMore && hasMore && !firstLoad && !refreshing) {
            setLoadingMore(true);
            fetchNotifications(true);
        }
    };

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
            Toast.show({type:'error', text1:t('err_update_notif'), text2: err.error || err.message, position: 'bottom'});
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
            Toast.show({type:'error', text1:t('err_delete_notif'), text2: err.error || err.message, position: 'bottom'});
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
                            onRefresh={() => fetchNotifications(false)}
                        />
                    }
                    onEndReached={handleLoadMore}
                    onEndReachedThreshold={0.5}
                    ListFooterComponent={
                        loadingMore ? (
                            <ActivityIndicator size="small" color="#000" style={{ marginVertical: 16 }} />
                        ) : null
                    }
                    renderItem={({ item }) => (
                        <NotificationItem
                            item={item}
                            onReadPress={handleMarkRead}
                            onPress={() => {
                                navigation.navigate("ViewAppointmentRequest", {
                                    appointment_id: item.data.appointment_id,
                                    role: user_type.toLowerCase()
                                })
                            }}
                            onDelete={handleDelete}
                        />
                    )}
                    ListEmptyComponent={
                        <AppText style={styles.empty}>
                            {t('no_notifications')}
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