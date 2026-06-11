import { createContext, useContext, useEffect, useState } from "react";

import { notificationsApi } from "../api/notificationsApi";
import { useAuth } from "./AuthContext";

const AppContext = createContext();

export const AppContextProvider = ({children}) => {
    const [notifications, setNotifications] = useState({});
    const [unread, setUnread] = useState(0);

    const { role } = useAuth();

    
    // const [countUnread, setCountUnread] = useState(false);

    useEffect(() => {
        const func = async () => {
            if (!role) {
                setNotifications({});
                setUnread(0);
                return;
            }

            let r = (role === "owner" || role === "OWNER") ? "OWNER" : "DOCTOR";

            // Clear old notifications before fetching new ones
            setNotifications({});
            setUnread(0);

            try {
                const data = await notificationsApi.getNotifications(r);
                
                const newDict = {};
                let newUnread = 0;
                for (const d of data) {
                    if (d.id && d.body) {
                        newDict[d.id] = {
                            body: d.body, 
                            data: d.data, 
                            createdAt: d.createdAt || Date.now(), 
                            read: d.read
                        };
                        if (d.read === false) newUnread++;
                    }
                }
                
                setNotifications(newDict);
                setUnread(newUnread);
            } catch (error) {
                console.log("Error fetching notifications:", error);
            }
        };
        
        func();
    }, [role]);

    const addNotification = (notification) => {
        if (!notification.id || !notification.body) return;

        if (notifications[notification.id]) {
            updateNotification([{
                notification_id: notification.id,
                read: notification.read
            }])
        } else {
            const data = notification.data;

            //notification.read = false;
            setNotifications((p) => {
                if (p[notification.id]) return p;

                const createdAt = Date.now();

                let newNotifications = {...p};
                if (!newNotifications[notification.id]) {
                    newNotifications[notification.id] = {body: notification.body, data: data, createdAt: createdAt , read: notification.read};
                }

                if (notification.read === false) {
                    setUnread((v) => {
                        let c = v+1;
                        return c;
                    });
                }
                return newNotifications;
            });
        }
        
        
    };

    const updateNotification = (body) => {
        // body = [{notification_id: read},...]
        
        setNotifications((p) => {
            let updated = p;

            for (const {notification_id, read} of body) {
                if (!p[notification_id]) return p;

                const wasUnread = !p[notification_id].read;

                updated = {
                    ...p,
                    [notification_id]: {
                        ...p[notification_id],
                        read
                    }
                };

                if (wasUnread && read) {
                    setUnread((v) => Math.max(0, v - 1));
                }
            }

            return updated;
        });
    };

    const removeNotification = (notification_id) => {
        if (!notification_id) return;

        setNotifications((p) => {
            if (!p[notification_id]) return p;

            const wasUnread = !p[notification_id].read;

            const newObj = { ...p };
            delete newObj[notification_id];

            if (wasUnread) {
                setUnread((v) => Math.max(0, v - 1));
            }

            return newObj;
        });
    };

    return (
        <AppContext.Provider value={{notifications, unread, addNotification, updateNotification, removeNotification}}>
            {children}
        </AppContext.Provider>
    );
}

export const useAppContext = () => useContext(AppContext);