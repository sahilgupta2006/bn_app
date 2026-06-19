
import apiClient from "./client";

export const notificationsApi = {
    getNotifications: async (user_type, limit = 20, offset = 0) => {
        const res = await apiClient.get("/notifications", {
            params: {
                user_type: user_type,
                limit,
                offset
            }
        });
        return res.data;
    },

    patchNotification: async (user_type, notification_id, body) => {
        const res = await apiClient.patch("/notifications", {
            read: body.read 
        },{
            params: {
                user_type: user_type,
                notification_id: notification_id
            }
        });

        return res.data;
    },

    deleteNotification: async (user_type, notification_id) => {
        const res = await apiClient.delete("/notifications", {
            params: {
                user_type: user_type,
                notification_id: notification_id
            }
        });

        return res.data;
    }

}