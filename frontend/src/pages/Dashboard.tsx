import { useAuth } from '../context/AuthContext';
import { Link, useNavigate } from 'react-router-dom';
import { Play, TrendingUp, Award, Clock, ArrowRight, Users } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { useEffect, useState } from 'react';
import axios from 'axios';
import { Notifications } from '../components/Notifications';

export function Dashboard() {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [sessions, setSessions] = useState<any[]>([]);
    const [mentors, setMentors] = useState<any[]>([]);
    const [facultyEmail, setFacultyEmail] = useState('');

    useEffect(() => {
        if (user?.role === 'FACULTY') {
            navigate('/faculty-dashboard');
            return;
        }
        if (user?.id) {
            const fetchData = () => {
                // Sessions
                axios.get(`http://localhost:8080/api/interviews/user/${user.id}`)
                    .then(res => setSessions(res.data))
                    .catch(err => console.error(err));

                // Mentors
                axios.get(`http://localhost:8080/api/faculty/my-mentors?studentId=${user.id}`)
                    .then(res => setMentors(res.data))
                    .catch(err => console.error(err));
            };

            fetchData();
            const interval = setInterval(fetchData, 5000); // Poll every 5s
            return () => clearInterval(interval);
        }
    }, [user, navigate]);

    const totalInterviews = sessions.length;

    // Calculate Stats
    const completedSessions = sessions.filter(s => s.status === 'COMPLETED');

    const avgScore = completedSessions.length > 0
        ? (completedSessions.reduce((acc, curr) => acc + (curr.overallScore || 0), 0) / completedSessions.length).toFixed(1)
        : 'N/A';

    const practiceTime = sessions.reduce((acc, curr) => {
        if (curr.startedAt && curr.endedAt) {
            const durationMs = new Date(curr.endedAt).getTime() - new Date(curr.startedAt).getTime();
            return acc + (durationMs / 60000); // convert to minutes
        }
        return acc + 15; // fallback estimate if no endedAt (e.g. crashed or testing)
    }, 0).toFixed(0) + 'm';

    // Get recent 2 sessions
    const recentSessions = [...sessions].sort((a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime()).slice(0, 2);

    // Dummy Data for empty state demonstration
    const displayTotalInterviews = totalInterviews > 0 ? totalInterviews.toString() : '5';
    const displayAvgScore = totalInterviews > 0 ? avgScore : '8.4';
    const displayPracticeTime = totalInterviews > 0 ? practiceTime : '125m';

    const displayRecentSessions = totalInterviews > 0 ? recentSessions : [
        {
            id: 'mock-1',
            targetRole: 'Software Developer',
            status: 'COMPLETED',
            startedAt: new Date(Date.now() - 86400000).toISOString(),
            violationCount: 0,
            overallScore: 9.0
        },
        {
            id: 'mock-2',
            targetRole: 'System Design',
            status: 'COMPLETED',
            startedAt: new Date(Date.now() - 172800000).toISOString(),
            violationCount: 1,
            overallScore: 7.5
        }
    ];

    const handleGrantAccess = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            const res = await axios.post('http://localhost:8080/api/faculty/grant-access', {
                studentId: user?.id,
                facultyEmail: facultyEmail
            });
            alert(res.data);
            setFacultyEmail('');
            // Fetch will happen on next poll or we can force it, but polling is fast enough
        } catch (error: any) {
            alert(error.response?.data || "Failed to grant access");
        }
    };

    // Check for active mentor
    const activeMentor = mentors.find(m => m.status === 'APPROVED' || m.status === 'PENDING');

    return (
        <div className="space-y-8 animate-in fade-in duration-500">
            {/* Notifications Area */}
            <Notifications />

            {/* Header */}
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-4xl font-bold text-slate-900 mb-2 tracking-tight">
                        Hello, <span className="text-gradient">{user?.name}</span> 👋
                    </h1>
                    <p className="text-slate-500 text-lg">Ready to master your next interview?</p>
                </div>
                <Link to="/select-role">
                    <Button size="lg" glow className="rounded-full px-8 py-6 text-lg shadow-primary/25">
                        <Play size={24} className="mr-2 fill-current" />
                        Start New Interview
                    </Button>
                </Link>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {[
                    { label: 'Interviews Completed', value: displayTotalInterviews, icon: Award, color: 'text-violet-600', bg: 'bg-violet-100' },
                    { label: 'Average Score', value: displayAvgScore, icon: TrendingUp, color: 'text-indigo-600', bg: 'bg-indigo-100' },
                    { label: 'Time Practiced', value: displayPracticeTime, icon: Clock, color: 'text-sky-600', bg: 'bg-sky-100' },
                ].map((stat, i) => (
                    <div key={i} className="glass-card glass-card-hover p-6 rounded-2xl flex items-center gap-5 cursor-default group">
                        <div className={`w-14 h-14 rounded-2xl ${stat.bg} flex items-center justify-center ${stat.color} group-hover:scale-110 transition-transform duration-300`}>
                            <stat.icon size={28} />
                        </div>
                        <div>
                            <p className="text-slate-500 text-sm font-medium uppercase tracking-wider">{stat.label}</p>
                            <p className="text-3xl font-bold text-slate-900 mt-1">{stat.value}</p>
                        </div>
                    </div>
                ))}
            </div>

            {/* Quick Actions */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Link to="/analytics" className="glass-card glass-card-hover p-6 rounded-2xl flex items-center justify-between group">
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-xl bg-blue-100 flex items-center justify-center text-blue-600 group-hover:scale-110 transition-transform">
                            <TrendingUp size={24} />
                        </div>
                        <div>
                            <p className="font-bold text-slate-900">View Analytics</p>
                            <p className="text-sm text-slate-500">Track your progress</p>
                        </div>
                    </div>
                    <ArrowRight className="text-slate-400 group-hover:translate-x-1 transition-transform" />
                </Link>

                <Link to="/history" className="glass-card glass-card-hover p-6 rounded-2xl flex items-center justify-between group">
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-xl bg-purple-100 flex items-center justify-center text-purple-600 group-hover:scale-110 transition-transform">
                            <Clock size={24} />
                        </div>
                        <div>
                            <p className="font-bold text-slate-900">Interview History</p>
                            <p className="text-sm text-slate-500">Review past sessions</p>
                        </div>
                    </div>
                    <ArrowRight className="text-slate-400 group-hover:translate-x-1 transition-transform" />
                </Link>
            </div>

            {/* Suggested Actions / Recent Activity */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="glass-card p-8 rounded-3xl relative overflow-hidden group">
                    <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/5 rounded-full blur-3xl -mr-32 -mt-32 transition-all group-hover:bg-indigo-500/10" />
                    <h3 className="text-xl font-bold text-slate-900 mb-4 relative z-10">Recommended for You</h3>
                    <p className="text-slate-500 mb-6 relative z-10">Based on your role as <span className="text-slate-900 font-medium">{user?.role || 'Candidate'}</span>, we suggest practicing:</p>

                    <Link to="/select-role" className="block p-4 rounded-xl bg-white border border-slate-200 hover:border-indigo-500/50 hover:shadow-md transition-all relative z-10 group-hover:translate-x-1">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-lg bg-indigo-50 flex items-center justify-center text-indigo-600">
                                    <Play size={20} fill="currentColor" />
                                </div>
                                <span className="font-bold text-slate-700">System Design Round</span>
                            </div>
                            <ArrowRight size={20} className="text-slate-400" />
                        </div>
                    </Link>
                </div>

                <div className="glass-card p-8 rounded-3xl flex flex-col justify-center">
                    <h3 className="text-xl font-bold text-slate-900 mb-6 flex items-center gap-2">
                        <Clock size={20} className="text-slate-400" /> Recent History
                    </h3>

                    {displayRecentSessions.length > 0 ? (
                        <div className="space-y-4">
                            {displayRecentSessions.map(session => (
                                <div key={session.id} className="flex items-center justify-between p-4 rounded-xl bg-slate-50 border border-slate-100/50 hover:border-indigo-100 transition-colors">
                                    <div>
                                        <p className="font-bold text-slate-900">{session.targetRole}</p>
                                        <p className="text-xs text-slate-400">{new Date(session.startedAt).toLocaleDateString()}</p>
                                    </div>
                                    <div className="text-right">
                                        <div className="flex flex-col items-end gap-1">
                                            <span className={`text-xs font-bold px-2 py-1 rounded-full ${session.status === 'COMPLETED' ? 'bg-green-100 text-green-600' :
                                                session.status === 'TERMINATED' ? 'bg-red-100 text-red-600' :
                                                    'bg-yellow-100 text-yellow-600'
                                                }`}>
                                                {session.status}
                                            </span>
                                            {session.violationCount > 0 && (
                                                <span className="text-[10px] text-red-500 font-medium">
                                                    {session.violationCount} Violations
                                                </span>
                                            )}
                                            {session.overallScore && (
                                                <p className="text-sm font-bold text-indigo-600">{session.overallScore}/10</p>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="text-center py-4">
                            <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center mb-4 mx-auto text-slate-400">
                                <Clock size={32} />
                            </div>
                            <p className="text-slate-500 text-sm">No interviews completed yet.</p>
                        </div>
                    )}
                </div>
            </div>

            {/* Mentorship / Grant Access Section */}
            <div className="glass-card p-6 rounded-2xl border border-indigo-100 bg-white">
                <div className="flex items-center gap-2 mb-6">
                    <Users className="text-indigo-600" size={24} />
                    <h2 className="text-xl font-bold text-slate-900">My Mentors</h2>
                </div>

                <div className="space-y-4 mb-8">
                    {mentors.length === 0 ? (
                        <p className="text-center text-slate-500 italic py-4">No mentors linked yet.</p>
                    ) : (
                        mentors.map((m: any) => (
                            <div key={m.id} className="flex items-center justify-between bg-slate-50 p-4 rounded-xl border border-slate-100">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 font-bold">
                                        {m.faculty.name.charAt(0)}
                                    </div>
                                    <div>
                                        <p className="font-bold text-slate-900">{m.faculty.name}</p>
                                        <p className="text-xs text-slate-500">{m.faculty.email}</p>
                                    </div>
                                </div>
                                <div className={`text-xs font-bold px-3 py-1.5 rounded-full ${m.status === 'APPROVED' ? 'bg-green-100 text-green-700' :
                                    m.status === 'REJECTED' ? 'bg-red-100 text-red-700' :
                                        'bg-yellow-100 text-yellow-700'
                                    }`}>
                                    {m.status || 'PENDING'}
                                </div>
                            </div>
                        ))
                    )}
                </div>

                {/* activeMentor check ensures we hide the form if a mentor is active (PENDING or APPROVED) */}
                <div className="border-t border-slate-100 pt-6">
                    <h3 className="text-sm font-bold text-slate-900 mb-3">Grant Access to New Faculty</h3>

                    {activeMentor ? (
                        <div className="bg-yellow-50 border border-yellow-200 text-yellow-800 p-3 rounded-lg text-sm">
                            You currently have an active mentor ({activeMentor.faculty.name}). You cannot add another until this relationship ends or is rejected.
                        </div>
                    ) : (
                        <form onSubmit={handleGrantAccess} className="flex gap-2">
                            <input
                                type="email"
                                placeholder="Faculty Email..."
                                className="flex-1 px-4 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                required
                                value={facultyEmail}
                                onChange={(e) => setFacultyEmail(e.target.value)}
                            />
                            <Button type="submit" size="sm">Grant</Button>
                        </form>
                    )}
                </div>
            </div>
        </div>
    );
}
