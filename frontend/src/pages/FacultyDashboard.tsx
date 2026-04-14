import { useAuth } from '../context/AuthContext';
import { Users, ChevronRight, Activity, ArrowLeft } from 'lucide-react';
import { useEffect, useState } from 'react';
import axios from 'axios';
import { Button } from '../components/ui/Button';
import { Notifications } from '../components/Notifications';

export function FacultyDashboard() {
    const { user } = useAuth();
    const [students, setStudents] = useState<any[]>([]);
    const [selectedStudent, setSelectedStudent] = useState<any | null>(null);
    const [studentSessions, setStudentSessions] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (user?.id) {
            fetchStudents();
        }
    }, [user]);

    const fetchStudents = async () => {
        try {
            const res = await axios.get(`http://localhost:8080/api/faculty/students?facultyId=${user?.id}`);
            setStudents(res.data);
        } catch (error) {
            console.error("Failed to fetch students", error);
        } finally {
            setLoading(false);
        }
    };

    const handleViewStudent = async (student: any) => {
        setSelectedStudent(student);
        try {
            const res = await axios.get(`http://localhost:8080/api/faculty/student/${student.id}/sessions?facultyId=${user?.id}`);
            setStudentSessions(res.data);
        } catch (error) {
            console.error("Failed to fetch student sessions", error);
        }
    };

    if (loading) return <div className="p-10 text-center">Loading...</div>;

    // --- STUDENT DETAIL VIEW ---
    if (selectedStudent) {
        const avgScore = studentSessions.length > 0
            ? (studentSessions.reduce((acc, curr) => acc + (curr.overallScore || 0), 0) / studentSessions.length).toFixed(1)
            : 'N/A';

        return (
            <div className="space-y-8 animate-in fade-in duration-500">
                <Button variant="secondary" onClick={() => setSelectedStudent(null)} className="mb-4">
                    <ArrowLeft size={16} className="mr-2" /> Back to Students
                </Button>

                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-3xl font-bold text-slate-900">{selectedStudent.name}</h1>
                        <p className="text-slate-500">{selectedStudent.email}</p>
                    </div>
                    <div className="glass-card px-6 py-3 rounded-xl flex gap-6">
                        <div className="text-center">
                            <p className="text-xs text-slate-500 uppercase font-bold">Interviews</p>
                            <p className="text-xl font-bold text-slate-900">{studentSessions.length}</p>
                        </div>
                        <div className="w-px bg-slate-200"></div>
                        <div className="text-center">
                            <p className="text-xs text-slate-500 uppercase font-bold">Avg Score</p>
                            <p className="text-xl font-bold text-indigo-600">{avgScore}</p>
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-4">
                    <h3 className="font-bold text-slate-900 text-lg">Interview History</h3>
                    {studentSessions.length === 0 ? (
                        <p className="text-slate-500 italic">No interviews completed by this student yet.</p>
                    ) : (
                        studentSessions.map((session, i) => (
                            <div key={i} className="glass-card p-6 rounded-2xl flex items-center justify-between hover:border-indigo-200 transition-colors">
                                <div className="flex items-center gap-4">
                                    <div className="w-12 h-12 rounded-xl bg-indigo-50 flex items-center justify-center text-indigo-600">
                                        <Activity size={20} />
                                    </div>
                                    <div>
                                        <p className="font-bold text-slate-900">{session.targetRole}</p>
                                        <p className="text-xs text-slate-500">{new Date(session.startedAt).toLocaleDateString()} • {session.status}</p>
                                    </div>
                                </div>
                                <div className="text-right">
                                    <div className="text-2xl font-bold text-slate-900">{session.overallScore || 0}<span className="text-sm text-slate-400 font-normal">/10</span></div>
                                    <p className="text-xs text-slate-500">Overall Score</p>
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </div>
        );
    }

    // --- LIST VIEW ---
    return (
        <div className="space-y-8 animate-in fade-in duration-500">
            <Notifications />

            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-4xl font-bold text-slate-900 mb-2">Faculty Dashboard</h1>
                    <p className="text-slate-500 text-lg">Monitor student progress and performance.</p>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {/* Pending Requests Section */}
                {students.filter(s => !s.status || s.status === 'PENDING').length > 0 && (
                    <div className="col-span-full mb-4">
                        <h3 className="text-xl font-bold text-slate-900 mb-4 flex items-center gap-2">
                            <div className="w-2 h-2 rounded-full bg-yellow-400 animate-pulse" />
                            Pending Requests
                        </h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {students.filter(s => !s.status || s.status === 'PENDING').map((access) => (
                                <div key={access.id} className="glass-card p-6 rounded-2xl border-l-4 border-l-yellow-400 bg-yellow-50/10">
                                    <div className="flex items-center gap-4 mb-4">
                                        <div className="w-12 h-12 rounded-full bg-yellow-100 flex items-center justify-center text-yellow-700 font-bold text-xl">
                                            {access.student.name.charAt(0)}
                                        </div>
                                        <div>
                                            <h3 className="font-bold text-slate-900">{access.student.name}</h3>
                                            <p className="text-xs text-slate-500">{access.student.email}</p>
                                        </div>
                                    </div>
                                    <div className="flex gap-2">
                                        <Button
                                            size="sm"
                                            className="flex-1 bg-green-600 hover:bg-green-700 text-white"
                                            onClick={async () => {
                                                try {
                                                    await axios.post('http://localhost:8080/api/faculty/respond', {
                                                        studentId: access.student.id.toString(),
                                                        facultyId: user?.id.toString(),
                                                        action: 'APPROVE'
                                                    });
                                                    fetchStudents(); // Refresh
                                                } catch (e: any) {
                                                    alert(e.response?.data || 'Failed to approve');
                                                }
                                            }}
                                        >
                                            Approve
                                        </Button>
                                        <Button
                                            size="sm"
                                            variant="secondary"
                                            className="flex-1 text-red-600 hover:bg-red-50 hover:text-red-700"
                                            onClick={async () => {
                                                if (!confirm('Reject this request?')) return;
                                                try {
                                                    await axios.post('http://localhost:8080/api/faculty/respond', {
                                                        studentId: access.student.id.toString(),
                                                        facultyId: user?.id.toString(),
                                                        action: 'REJECT'
                                                    });
                                                    fetchStudents(); // Refresh
                                                } catch (e) {
                                                    alert('Failed to reject');
                                                }
                                            }}
                                        >
                                            Decline
                                        </Button>
                                    </div>
                                </div>
                            ))}
                        </div>
                        <div className="h-px bg-slate-200 mt-8 mb-4"></div>
                        <h3 className="text-xl font-bold text-slate-900 mb-4">Active Students</h3>
                    </div>
                )}

                {students.filter(s => s.status === 'APPROVED').length === 0 ? (
                    students.filter(s => !s.status || s.status === 'PENDING').length === 0 && (
                        <div className="col-span-full text-center py-20 bg-slate-50 rounded-3xl border border-dashed border-slate-200">
                            <Users size={48} className="mx-auto text-slate-300 mb-4" />
                            <h3 className="text-xl font-bold text-slate-900 mb-2">No Students Yet</h3>
                            <p className="text-slate-500 max-w-md mx-auto">
                                Share your email with students. Once they grant you access from their dashboard, they will appear here.
                            </p>
                        </div>
                    )
                ) : (
                    students.filter(s => s.status === 'APPROVED').map((access) => (
                        <div key={access.id} className="glass-card p-6 rounded-2xl group hover:shadow-lg transition-all border-l-4 border-l-transparent hover:border-l-indigo-500">
                            <div className="flex items-start justify-between mb-6">
                                <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 font-bold text-xl">
                                    {access.student.name.charAt(0)}
                                </div>
                                <Button size="sm" variant="secondary" onClick={() => handleViewStudent(access.student)}>
                                    View Details <ChevronRight size={16} className="ml-1" />
                                </Button>
                            </div>

                            <h3 className="text-xl font-bold text-slate-900 mb-1">{access.student.name}</h3>
                            <p className="text-slate-500 text-sm mb-4">{access.student.email}</p>

                            <div className="flex items-center gap-2 text-xs font-bold px-3 py-1.5 bg-green-50 text-green-700 rounded-full w-fit">
                                <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                                Active Student
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
}
