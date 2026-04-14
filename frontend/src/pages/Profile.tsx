import { useAuth } from '../context/AuthContext';
import { Mail, Calendar, Award, TrendingUp, Clock, LogOut, Settings, Bell, Lock, X, Save, Users } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { useNavigate } from 'react-router-dom';
import { useEffect, useState, type FormEvent } from 'react';
import axios from 'axios';

export function Profile() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    // State
    const [facultyStats, setFacultyStats] = useState({ totalStudents: 0, pendingRequests: 0, activeStudents: 0 });
    const [sessions, setSessions] = useState<any[]>([]);

    // Edit Form State
    const [isEditing, setIsEditing] = useState(false);
    const [editName, setEditName] = useState('');
    const [editUsername, setEditUsername] = useState('');
    const [editEmail, setEditEmail] = useState('');
    const [updateMsg, setUpdateMsg] = useState('');

    useEffect(() => {
        if (user) {
            setEditName(user.name);
            setEditUsername(user.username || '');
            setEditEmail(user.email);

            if (user.role === 'FACULTY') {
                // Fetch Faculty Data
                axios.get(`http://localhost:8080/api/faculty/students?facultyId=${user.id}`)
                    .then(res => {
                        const students = res.data;
                        setFacultyStats({
                            totalStudents: students.length,
                            pendingRequests: students.filter((s: any) => s.status === 'PENDING' || !s.status).length,
                            activeStudents: students.filter((s: any) => s.status === 'APPROVED').length
                        });
                    })
                    .catch(console.error);
            } else {
                // Fetch Student Data
                if (user.id) {
                    axios.get(`http://localhost:8080/api/interviews/user/${user.id}`)
                        .then(res => {
                            setSessions(res.data);
                        })
                        .catch(err => {
                            console.error("Failed to fetch sessions", err);
                        });
                }
            }
        }
    }, [user]);

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    const handleUpdateProfile = async (e: FormEvent) => {
        e.preventDefault();
        if (!user) return;
        try {
            setUpdateMsg('');
            const res = await axios.put(`http://localhost:8080/api/auth/profile/${user.id}`, {
                name: editName,
                username: editUsername,
                email: editEmail,
                password: ''
            });
            if (res.status === 200) {
                setUpdateMsg('Profile updated! Please re-login to see changes.');
                setTimeout(() => {
                    logout();
                    navigate('/login');
                }, 2000);
            }
        } catch (err: any) {
            setUpdateMsg(err.response?.data || 'Update failed');
        }
    };

    if (!user) return null;

    const isFaculty = user.role === 'FACULTY';

    // Student Stats Calculation
    const totalInterviews = sessions.length;
    const completedSessions = sessions.filter(s => s.status === 'COMPLETED');
    const avgScore = completedSessions.length > 0
        ? (completedSessions.reduce((acc, curr) => acc + (curr.overallScore || 0), 0) / completedSessions.length).toFixed(1)
        : 'N/A';
    const totalDuration = sessions.length * 15;

    return (
        <div className="max-w-5xl mx-auto space-y-8 animate-in fade-in duration-500">
            {/* Profile Header */}
            <div className={`glass-card p-8 rounded-3xl relative overflow-hidden ${isFaculty ? 'border-amber-100' : ''}`}>
                <div className={`absolute top-0 left-0 w-full h-32 bg-gradient-to-r blur-3xl ${isFaculty ? 'from-amber-500/10 to-orange-500/10' : 'from-indigo-500/10 to-violet-500/10'}`} />

                <div className="relative z-10 flex flex-col md:flex-row items-center gap-8">
                    <div className={`w-32 h-32 rounded-full bg-gradient-to-br p-1 shadow-2xl ${isFaculty ? 'from-amber-400 to-orange-600 shadow-amber-500/20' : 'from-indigo-400 to-violet-600 shadow-indigo-500/20'}`}>
                        <div className={`w-full h-full rounded-full bg-white flex items-center justify-center text-4xl font-bold text-transparent bg-clip-text bg-gradient-to-br ${isFaculty ? 'from-amber-400 to-orange-500' : 'from-indigo-400 to-violet-500'}`}>
                            {user.name.charAt(0)}
                        </div>
                    </div>

                    <div className="text-center md:text-left flex-1 space-y-2">
                        {!isEditing ? (
                            <>
                                <div className="flex items-center gap-3 justify-center md:justify-start">
                                    <h1 className="text-3xl font-bold text-slate-900">{user.name}</h1>
                                    {isFaculty && (
                                        <span className="px-3 py-1 bg-amber-100 text-amber-700 text-xs font-bold rounded-full uppercase tracking-wider border border-amber-200">
                                            Faculty Access
                                        </span>
                                    )}
                                </div>
                                <p className={`${isFaculty ? 'text-amber-600' : 'text-indigo-500'} font-medium`}>@{user.username || 'user'}</p>
                                <div className="flex flex-col md:flex-row gap-4 text-slate-500 text-sm mt-2">
                                    <div className="flex items-center gap-2 justify-center md:justify-start">
                                        <Mail size={16} /> {user.email}
                                    </div>
                                    <div className="flex items-center gap-2 justify-center md:justify-start">
                                        <Calendar size={16} /> Joined 2026
                                    </div>
                                </div>
                            </>
                        ) : (
                            <form onSubmit={handleUpdateProfile} className="space-y-3 max-w-sm mx-auto md:mx-0">
                                <h3 className="text-slate-900 font-bold mb-2">Edit Profile</h3>
                                {/* Form Inputs (Same as before) */}
                                <div className="space-y-1">
                                    <label className="text-xs text-slate-500 ml-1">Full Name</label>
                                    <input type="text" value={editName} onChange={e => setEditName(e.target.value)} className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-slate-900 focus:border-indigo-500 outline-none" />
                                </div>
                                <div className="space-y-1">
                                    <label className="text-xs text-slate-500 ml-1">Username</label>
                                    <input type="text" value={editUsername} onChange={e => setEditUsername(e.target.value)} className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-slate-900 focus:border-indigo-500 outline-none" />
                                </div>
                                <div className="space-y-1">
                                    <label className="text-xs text-slate-500 ml-1">Email</label>
                                    <input type="email" value={editEmail} onChange={e => setEditEmail(e.target.value)} className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-slate-900 focus:border-indigo-500 outline-none" />
                                </div>
                                <div className="flex gap-2 mt-2">
                                    <button type="submit" className="bg-indigo-500 hover:bg-indigo-600 text-white px-4 py-1.5 rounded-lg text-sm font-bold flex items-center gap-2">
                                        <Save size={14} /> Save
                                    </button>
                                    <button type="button" onClick={() => setIsEditing(false)} className="bg-slate-100 hover:bg-slate-200 text-slate-600 px-4 py-1.5 rounded-lg text-sm font-bold flex items-center gap-2">
                                        <X size={14} /> Cancel
                                    </button>
                                </div>
                                {updateMsg && <p className="text-sm text-green-600 font-medium text-center">{updateMsg}</p>}
                            </form>
                        )}
                    </div>

                    <div className="flex flex-col gap-3">
                        {!isEditing && (
                            <Button variant="outline" onClick={() => setIsEditing(true)}>Edit Profile</Button>
                        )}
                        <Button variant="danger" onClick={handleLogout} className="flex items-center gap-2">
                            <LogOut size={18} /> Logout
                        </Button>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Settings Panel */}
                <div className="glass-card p-6 rounded-2xl md:col-span-1 space-y-4">
                    <h3 className="font-bold text-slate-800 flex items-center gap-2">
                        <Settings size={20} className="text-slate-400" /> Account Settings
                    </h3>
                    <div className="space-y-2">
                        <button className="w-full text-left px-4 py-3 rounded-xl bg-white/50 border border-slate-200 hover:bg-slate-50 text-slate-600 text-sm flex items-center gap-3 transition-colors">
                            <Lock size={16} /> Change Password
                        </button>
                        <button className="w-full text-left px-4 py-3 rounded-xl bg-white/50 border border-slate-200 hover:bg-slate-50 text-slate-600 text-sm flex items-center gap-3 transition-colors">
                            <Bell size={16} /> Notifications
                        </button>

                        {!isFaculty && (
                            <div className="pt-4 border-t border-slate-100">
                                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Resume</h4>
                                <div className="p-3 bg-indigo-50/50 rounded-xl border border-indigo-100">
                                    <div className="flex items-center gap-3 mb-2">
                                        <div className="p-2 bg-indigo-100 text-indigo-600 rounded-lg">
                                            <Award size={16} />
                                        </div>
                                        <div className="overflow-hidden">
                                            <p className="text-sm font-bold text-slate-800 truncate">
                                                {user.resumeFilename || 'No Resume Uploaded'}
                                            </p>
                                            <p className="text-xs text-slate-500">
                                                {user.resumeFilename ? 'Ready for AI tailored questions' : 'Upload to enable tailored questions'}
                                            </p>
                                        </div>
                                    </div>

                                    <label className="w-full flex items-center justify-center gap-2 py-2 bg-white border border-indigo-200 text-indigo-600 text-xs font-bold rounded-lg cursor-pointer hover:bg-indigo-50 transition-colors">
                                        <span>Update Resume</span>
                                        <input
                                            type="file"
                                            accept=".pdf"
                                            className="hidden"
                                            onChange={async (e) => {
                                                const file = e.target.files?.[0];
                                                if (file && user.id) {
                                                    const formData = new FormData();
                                                    formData.append('file', file);
                                                    try {
                                                        await axios.post(`http://localhost:8080/api/auth/upload-resume/${user.id}`, formData, {
                                                            headers: { 'Content-Type': 'multipart/form-data' }
                                                        });
                                                        alert('Resume updated successfully! Please re-login to update profile details.');
                                                    } catch (err) {
                                                        alert('Failed to update resume.');
                                                    }
                                                }
                                            }}
                                        />
                                    </label>
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* Stats Overview */}
                <div className="md:col-span-2 space-y-6">
                    {isFaculty ? (
                        /* FACULTY STATS */
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                            {[
                                { label: 'Active Students', value: facultyStats.activeStudents, icon: Users, color: 'text-green-600', bg: 'bg-green-50', border: 'border-green-100' },
                                { label: 'Pending Requests', value: facultyStats.pendingRequests, icon: Clock, color: 'text-amber-600', bg: 'bg-amber-50', border: 'border-amber-100' },
                                { label: 'Total Managed', value: facultyStats.totalStudents, icon: Award, color: 'text-blue-600', bg: 'bg-blue-50', border: 'border-blue-100' },
                            ].map((stat, i) => (
                                <div key={i} className={`glass-card p-4 rounded-2xl border ${stat.border} hover:scale-[1.02] transition-transform duration-300 shadow-sm`}>
                                    <div className="flex items-center gap-4">
                                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${stat.bg} ${stat.color}`}>
                                            <stat.icon size={20} />
                                        </div>
                                        <div>
                                            <p className="text-slate-500 text-xs font-medium uppercase">{stat.label}</p>
                                            <p className="text-xl font-bold text-slate-900">{stat.value}</p>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        /* STUDENT STATS */
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                            {[
                                { label: 'Total Interviews', value: totalInterviews.toString(), icon: Award, color: 'text-violet-600', bg: 'bg-violet-50', border: 'border-violet-100' },
                                { label: 'Avg. Confidence', value: avgScore !== 'N/A' ? `${avgScore}/10` : 'N/A', icon: TrendingUp, color: 'text-indigo-600', bg: 'bg-indigo-50', border: 'border-indigo-100' },
                                { label: 'Practice Time', value: `${totalDuration}m`, icon: Clock, color: 'text-sky-600', bg: 'bg-sky-50', border: 'border-sky-100' },
                            ].map((stat, i) => (
                                <div key={i} className={`glass-card p-4 rounded-2xl border ${stat.border} hover:scale-[1.02] transition-transform duration-300 shadow-sm`}>
                                    <div className="flex items-center gap-4">
                                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${stat.bg} ${stat.color}`}>
                                            <stat.icon size={20} />
                                        </div>
                                        <div>
                                            <p className="text-slate-500 text-xs font-medium uppercase">{stat.label}</p>
                                            <p className="text-xl font-bold text-slate-900">{stat.value}</p>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    {/* Recent History or Faculty Info */}
                    <div className="glass-card p-6 rounded-3xl">
                        <h3 className="text-lg font-bold text-slate-900 mb-4">{isFaculty ? "Faculty Privileges" : "Recent Interview Sessions"}</h3>
                        {isFaculty ? (
                            <div className="space-y-3">
                                <div className="p-4 bg-amber-50 rounded-xl border border-amber-100 flex gap-3">
                                    <Award className="text-amber-600 shrink-0" />
                                    <div>
                                        <h4 className="font-bold text-slate-900 text-sm">Full Monitoring Access</h4>
                                        <p className="text-xs text-slate-500 mt-1">You have authorization to view detailed transcripts and analytics for all students who have granted you access.</p>
                                    </div>
                                </div>
                                <div className="p-4 bg-blue-50 rounded-xl border border-blue-100 flex gap-3">
                                    <Users className="text-blue-600 shrink-0" />
                                    <div>
                                        <h4 className="font-bold text-slate-900 text-sm">Student Management</h4>
                                        <p className="text-xs text-slate-500 mt-1">Manage your student list, accept or decline new mentorship requests directly from your dashboard.</p>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {sessions.length === 0 ? (
                                    <p className="text-slate-500 text-center py-4">No interviews yet.</p>
                                ) : sessions.map((session) => (
                                    <div key={session.id} className="flex items-center justify-between p-3 rounded-xl bg-white border border-slate-100 hover:border-indigo-100 hover:shadow-sm transition-all">
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 rounded-full bg-indigo-50 flex items-center justify-center text-indigo-500">
                                                <Award size={18} />
                                            </div>
                                            <div>
                                                <h4 className="font-bold text-slate-800 text-sm">{session.targetRole}</h4>
                                                <p className="text-xs text-slate-500">{new Date(session.startedAt).toLocaleDateString()}</p>
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <span className={`text-xs font-bold px-2 py-1 rounded-full ${session.status === 'COMPLETED' ? 'bg-green-100 text-green-600' : 'bg-yellow-100 text-yellow-600'}`}>
                                                {session.status}
                                            </span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
