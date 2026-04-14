import { useEffect, useState } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';

export function Notifications() {
    const { user } = useAuth();
    const [notifications, setNotifications] = useState<any[]>([]);

    useEffect(() => {
        if (!user?.id) return;

        const fetchNotifications = () => {
            axios.get(`http://localhost:8080/api/notifications/${user.id}`)
                .then(res => setNotifications(res.data))
                .catch(err => console.error(err));
        };

        fetchNotifications();
        const interval = setInterval(fetchNotifications, 5000); // Poll every 5s
        return () => clearInterval(interval);
    }, [user]);

    if (notifications.length === 0) return null;

    const unreadCount = notifications.filter(n => !n.read).length;
    if (unreadCount === 0 && notifications.length === 0) return null;

    // Only show unread or recent? The prompt implies showing notifications.
    // Let's show unread ones prominently.
    const unreadNotifications = notifications.filter(n => !n.read);

    if (unreadNotifications.length === 0) return null;

    return (
        <div className="bg-indigo-50 border border-indigo-100 rounded-xl p-4 mb-6 animate-in slide-in-from-top-2">
            <h3 className="font-bold text-indigo-900 mb-2 flex items-center gap-2">
                <div className="w-2 h-2 bg-indigo-500 rounded-full animate-ping" />
                New Notifications
            </h3>
            <div className="space-y-2">
                {unreadNotifications.map((n: any) => (
                    <div key={n.id} className="flex justify-between items-center bg-white p-3 rounded-lg shadow-sm">
                        <p className="text-sm text-slate-700">{n.message}</p>
                        <button
                            onClick={() => {
                                axios.post(`http://localhost:8080/api/notifications/${n.id}/read`)
                                    .then(() => {
                                        setNotifications(prev => prev.filter(x => x.id !== n.id));
                                    })
                                    .catch(console.error);
                            }}
                            className="text-xs text-slate-400 hover:text-indigo-600 font-medium"
                        >
                            Dismiss
                        </button>
                    </div>
                ))}
            </div>
        </div>
    );
}
