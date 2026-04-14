import { createContext, useContext, useState, type ReactNode } from 'react';
import axios from 'axios';

interface User {
    id: number;
    name: string;
    username: string;
    email: string;
    role: string;
    resumeText?: string;
    resumeFilename?: string;
    createdAt?: string;
}

interface AuthContextType {
    user: User | null;
    login: (identifier: string, password: string) => Promise<any>;
    register: (name: string, username: string, email: string, password: string, role?: string) => Promise<any>;
    logout: () => void;
    isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | null>(null);

const API_URL = 'http://localhost:8080/api/auth';

export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<User | null>(() => {
        try {
            const savedUser = localStorage.getItem('smart_interviewer_user');
            return savedUser ? JSON.parse(savedUser) : null;
        } catch (e) {
            console.error("Failed to parse user from local storage", e);
            localStorage.removeItem('smart_interviewer_user');
            return null;
        }
    });

    const login = async (identifier: string, password: string) => {
        try {
            const res = await axios.post(`${API_URL}/login`, { identifier, password });
            setUser(res.data);
            localStorage.setItem('smart_interviewer_user', JSON.stringify(res.data));
            return res.data;
        } catch (error) {
            throw error;
        }
    };

    const register = async (name: string, username: string, email: string, password: string, role: string = 'CANDIDATE') => {
        try {
            const res = await axios.post(`${API_URL}/register`, { name, username, email, password, role });
            return res.data;
        } catch (error) {
            throw error;
        }
    };

    const logout = () => {
        setUser(null);
        localStorage.removeItem('smart_interviewer_user');
    };

    return (
        <AuthContext.Provider value={{ user, login, register, logout, isAuthenticated: !!user }}>
            {children}
        </AuthContext.Provider>
    );
}

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) throw new Error('useAuth must be used within an AuthProvider');
    return context;
};
