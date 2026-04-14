import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Code, Users, Search, Bug, Upload, FileText, X, Loader2 } from 'lucide-react';
import axios from 'axios';
import { useState } from 'react';

const roles = [
    { id: 'Software Developer', icon: Code, color: 'text-blue-400', desc: 'Coding, Algorithms, System Design' },
    { id: 'HR Manager', icon: Users, color: 'text-purple-400', desc: 'Behavioral, Leadership, Culture Fit' },
    { id: 'Data Scientist', icon: Search, color: 'text-green-400', desc: 'Statistics, ML, Python' },
    { id: 'QA Engineer', icon: Bug, color: 'text-red-400', desc: 'Testing, Automation, Quality' },
];

export function RoleSelection() {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [resume, setResume] = useState<File | null>(null);
    const [loading, setLoading] = useState(false);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            setResume(e.target.files[0]);
        }
    };

    const handleSelectRole = async (role: string) => {
        try {
            if (!user) return;
            setLoading(true);

            const formData = new FormData();
            formData.append('userId', user.id.toString());
            formData.append('role', role);
            if (resume) {
                formData.append('resume', resume);
            }

            const res = await axios.post('http://localhost:8080/api/interviews/start', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });

            // Backend now returns { session, firstQuestion, questions, difficulty }
            const { session, firstQuestion, questions, difficulty } = res.data;
            const sessionId = session.id;

            // Navigate to room with PRE-GENERATED questions to avoid loading delays between questions
            navigate(`/interview/${sessionId}`, {
                state: {
                    firstQuestion: firstQuestion,
                    questions: questions || [],
                    difficulty: difficulty || 'Medium'
                }
            });
        } catch (error: any) {
            console.error("Failed to start session", error);
            alert(`Failed to start interview session: ${error.response?.data || error.message}`);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in zoom-in duration-500">
            <div className="text-center space-y-4">
                <h1 className="text-4xl font-bold text-slate-900 tracking-tight">Choose Your Path</h1>
                <p className="text-slate-500 text-lg">Select the role you want to practice for. The AI will adapt accordingly.</p>
            </div>

            {/* Resume Upload Section */}
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 hover:border-indigo-200 transition-colors">
                <div className="flex flex-col md:flex-row items-center justify-between gap-6">
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-xl bg-indigo-50 flex items-center justify-center text-indigo-600">
                            <FileText size={24} />
                        </div>
                        <div>
                            <h3 className="font-bold text-slate-900">Upload Your Resume (Optional)</h3>
                            <p className="text-sm text-slate-500">The AI will personalize questions based on your experience.</p>
                        </div>
                    </div>

                    <div className="flex-shrink-0">
                        {resume ? (
                            <div className="flex items-center gap-3 bg-indigo-50 text-indigo-700 px-4 py-2 rounded-lg border border-indigo-100">
                                <FileText size={16} />
                                <span className="text-sm font-medium truncate max-w-[200px]">{resume.name}</span>
                                <button onClick={() => setResume(null)} className="p-1 hover:bg-indigo-100 rounded-full">
                                    <X size={14} />
                                </button>
                            </div>
                        ) : (
                            <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2 bg-white border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 hover:border-slate-400 transition-colors shadow-sm font-medium text-sm">
                                <Upload size={16} />
                                <span>Choose PDF</span>
                                <input
                                    type="file"
                                    accept=".pdf"
                                    className="hidden"
                                    onChange={handleFileChange}
                                />
                            </label>
                        )}
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {roles.map((role) => (
                    <button
                        key={role.id}
                        onClick={() => handleSelectRole(role.id)}
                        disabled={loading}
                        className="glass-card p-6 rounded-2xl flex items-start gap-5 hover:bg-white hover:scale-[1.02] hover:shadow-xl transition-all text-left group border-transparent hover:border-indigo-100 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
                    >
                        <div className={`w-14 h-14 rounded-xl bg-slate-100 flex items-center justify-center ${role.color.replace('text-', 'text-indigo-').replace('400', '600')} group-hover:bg-indigo-50 group-hover:scale-110 transition-transform`}>
                            {loading && role.id === 'Software Developer' ? <Loader2 className="animate-spin" /> : <role.icon size={28} />}
                        </div>
                        <div>
                            <h3 className="text-xl font-bold text-slate-900 mb-2">{role.id}</h3>
                            <p className="text-slate-500 text-sm">{role.desc}</p>
                        </div>
                    </button>
                ))}
            </div>

            {loading && (
                <div className="fixed inset-0 bg-white/50 backdrop-blur-sm z-50 flex items-center justify-center">
                    <div className="bg-white p-8 rounded-2xl shadow-2xl flex flex-col items-center">
                        <Loader2 size={48} className="text-indigo-600 animate-spin mb-4" />
                        <h3 className="text-xl font-bold text-slate-900">Setting up Interview...</h3>
                        {resume && <p className="text-slate-500 text-sm mt-2">Analyzing your resume...</p>}
                    </div>
                </div>
            )}
        </div>
    );
}
