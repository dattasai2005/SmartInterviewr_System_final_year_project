import { Link, useLocation } from 'react-router-dom';
import { LayoutDashboard } from 'lucide-react';
import { Button } from '../ui/Button';
import { useAuth } from '../../context/AuthContext';

export function Navbar() {
    const { user } = useAuth();
    const location = useLocation();
    const isLanding = location.pathname === '/';

    return (
        <nav className="h-16 border-b border-slate-200 bg-white/80 backdrop-blur-md sticky top-0 z-50">
            <div className="container mx-auto px-4 h-full flex items-center justify-between relative">
                <Link to="/" className="text-2xl font-bold bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent hover:opacity-80 transition-opacity">
                    SMART INTERVIEWER
                </Link>

                {/* Landing Page Navigation */}
                {isLanding && (
                    <div className="hidden md:flex items-center gap-8 absolute left-1/2 -translate-x-1/2">
                        <a href="#home" className="text-sm font-medium text-slate-600 hover:text-indigo-600 transition-colors">Home</a>
                        <a href="#features" className="text-sm font-medium text-slate-600 hover:text-indigo-600 transition-colors">Features</a>
                        <a href="#testimonials" className="text-sm font-medium text-slate-600 hover:text-indigo-600 transition-colors">Testimonials</a>
                    </div>
                )}

                {user ? (
                    <div className="flex items-center gap-4">
                        <Link to="/dashboard" className="text-slate-600 hover:text-primary transition-colors flex items-center gap-2">
                            <LayoutDashboard size={20} />
                            <span className="hidden sm:inline">Dashboard</span>
                        </Link>
                        <div className="h-6 w-px bg-slate-200" />
                        <div className="flex items-center gap-3">
                            <Link to="/profile" className="flex items-center gap-3 hover:bg-slate-100 py-1 px-2 rounded-lg transition-colors group">
                                <div className="flex flex-col items-end hidden md:flex">
                                    <span className="text-sm font-medium text-slate-700 group-hover:text-slate-900 transition-colors">{user.name}</span>
                                    <span className="text-[11px] text-indigo-500 font-normal lowercase tracking-wide">@{user.username || 'user'}</span>
                                </div>
                                <div className="w-9 h-9 rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center text-white shadow-md">
                                    <span className="font-bold text-sm">{user.name.charAt(0)}</span>
                                </div>
                            </Link>
                        </div>
                    </div>
                ) : (
                    <div className="flex items-center gap-4">
                        <Link to="/login">
                            <Button variant="ghost">Sign In</Button>
                        </Link>
                        <Link to="/register">
                            <Button>Get Started</Button>
                        </Link>
                    </div>
                )}
            </div>
        </nav>
    );
}
