import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';
import { FileDown, ChevronDown, ChevronUp } from 'lucide-react';

interface InterviewSession {
    sessionId: number;
    targetRole: string;
    status: string;
    overallScore: number | null;
    startedAt: string;
    endedAt: string | null;
    durationMinutes: number | null;
    questions: QuestionDetail[];
}

interface QuestionDetail {
    questionId: number;
    questionText: string;
    userAnswer: string;
    aiFeedback: string;
    score: number | null;
    timestamp: string;
}

const InterviewHistory: React.FC = () => {
    const { user } = useAuth();
    const [sessions, setSessions] = useState<InterviewSession[]>([]);
    const [expandedSession, setExpandedSession] = useState<number | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (user?.id) {
            fetchHistory();
        }
    }, [user]);

    const fetchHistory = async () => {
        try {
            // First get all sessions
            const sessionsResponse = await axios.get(`http://localhost:8080/api/interviews/user/${user?.id}`);
            const sessionList = sessionsResponse.data;

            // Then fetch detailed history for each session
            const detailedSessions = await Promise.all(
                sessionList.map(async (session: any) => {
                    const historyResponse = await axios.get(`http://localhost:8080/api/interviews/history/${session.id}`);
                    return historyResponse.data;
                })
            );

            setSessions(detailedSessions);
        } catch (error) {
            console.error('Error fetching history:', error);
        } finally {
            setLoading(false);
        }
    };

    const exportToPdf = async (sessionId: number) => {
        try {
            const response = await axios.get(`http://localhost:8080/api/interviews/export/${sessionId}/pdf`, {
                responseType: 'blob'
            });

            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `interview_${sessionId}.pdf`);
            document.body.appendChild(link);
            link.click();
            link.remove();
        } catch (error) {
            console.error('Error exporting PDF:', error);
            alert('Failed to export PDF');
        }
    };

    const toggleSession = (sessionId: number) => {
        setExpandedSession(expandedSession === sessionId ? null : sessionId);
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900 flex items-center justify-center">
                <div className="text-white text-xl">Loading interview history...</div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900 p-8">
            <div className="max-w-6xl mx-auto">
                {/* Header */}
                <div className="mb-8">
                    <h1 className="text-4xl font-bold text-white mb-2">Interview History</h1>
                    <p className="text-blue-200">Review your past interview sessions</p>
                </div>

                {/* Sessions List */}
                {sessions.length === 0 ? (
                    <div className="bg-white/10 backdrop-blur-lg rounded-xl p-12 border border-white/20 text-center">
                        <p className="text-blue-200 text-lg">No interview sessions yet. Start your first interview!</p>
                    </div>
                ) : (
                    <div className="space-y-4">
                        {sessions.map((session) => (
                            <div key={session.sessionId} className="bg-white/10 backdrop-blur-lg rounded-xl border border-white/20 overflow-hidden">
                                {/* Session Header */}
                                <div
                                    className="p-6 cursor-pointer hover:bg-white/5 transition-colors"
                                    onClick={() => toggleSession(session.sessionId)}
                                >
                                    <div className="flex items-center justify-between">
                                        <div className="flex-1">
                                            <div className="flex items-center gap-4 mb-2">
                                                <h3 className="text-xl font-bold text-white">{session.targetRole}</h3>
                                                <span className={`px-3 py-1 rounded-full text-sm ${session.status === 'COMPLETED' ? 'bg-green-500/20 text-green-300' : 'bg-yellow-500/20 text-yellow-300'
                                                    }`}>
                                                    {session.status}
                                                </span>
                                                {session.overallScore && (
                                                    <span className="px-3 py-1 rounded-full text-sm bg-blue-500/20 text-blue-300">
                                                        Score: {session.overallScore.toFixed(1)}/10
                                                    </span>
                                                )}
                                            </div>
                                            <div className="flex gap-6 text-sm text-blue-200">
                                                <span>📅 {new Date(session.startedAt).toLocaleDateString()}</span>
                                                <span>⏱️ {session.durationMinutes ? `${session.durationMinutes} min` : 'In progress'}</span>
                                                <span>❓ {session.questions.length} questions</span>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-4">
                                            <button
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    exportToPdf(session.sessionId);
                                                }}
                                                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg flex items-center gap-2 transition-colors"
                                            >
                                                <FileDown size={18} />
                                                Export PDF
                                            </button>
                                            {expandedSession === session.sessionId ? (
                                                <ChevronUp className="text-white" size={24} />
                                            ) : (
                                                <ChevronDown className="text-white" size={24} />
                                            )}
                                        </div>
                                    </div>
                                </div>

                                {/* Expanded Questions */}
                                {expandedSession === session.sessionId && (
                                    <div className="border-t border-white/20 p-6 bg-black/20">
                                        <h4 className="text-lg font-bold text-white mb-4">Questions & Answers</h4>
                                        <div className="space-y-6">
                                            {session.questions.map((q, index) => (
                                                <div key={q.questionId} className="bg-white/5 rounded-lg p-4">
                                                    <div className="flex items-start justify-between mb-2">
                                                        <h5 className="text-white font-semibold">Q{index + 1}: {q.questionText}</h5>
                                                        {q.score && (
                                                            <span className="px-3 py-1 bg-blue-500/30 text-blue-200 rounded-full text-sm">
                                                                {q.score.toFixed(1)}/10
                                                            </span>
                                                        )}
                                                    </div>

                                                    <div className="mt-3">
                                                        <p className="text-sm text-blue-300 font-semibold mb-1">Your Answer:</p>
                                                        <p className="text-blue-100 text-sm">{q.userAnswer || 'No answer provided'}</p>
                                                    </div>

                                                    {q.aiFeedback && (
                                                        <div className="mt-3">
                                                            <p className="text-sm text-green-300 font-semibold mb-1">AI Feedback:</p>
                                                            <p className="text-green-100 text-sm whitespace-pre-wrap">{q.aiFeedback}</p>
                                                        </div>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

export default InterviewHistory;
