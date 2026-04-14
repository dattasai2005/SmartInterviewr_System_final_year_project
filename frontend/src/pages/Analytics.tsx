import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar } from 'recharts';
import { TrendingUp, Award, Clock, Target, Brain, Lightbulb, AlertCircle, TrendingDown, Minus } from 'lucide-react';

interface AnalyticsData {
    userId: number;
    totalSessions: number;
    averageScore: number;
    totalQuestions: number;
    totalTimeMinutes: number;
    scoreTrends: ScoreTrend[];
    topicPerformance: TopicPerformance[];
}

interface ScoreTrend {
    date: string;
    averageScore: number;
    sessionCount: number;
}

interface TopicPerformance {
    topic: string;
    averageScore: number;
    questionCount: number;
    sessionCount: number;
}

interface DetailedAnalytics {
    scoreTrend: {
        averageScore: number;
        trend: 'improving' | 'declining' | 'stable';
        scores: number[];
    };
    responseTimeAnalysis: {
        averageTimeSeconds: number;
        minTimeSeconds: number;
        maxTimeSeconds: number;
        responseTimes: number[];
    };
    topicPerformance: {
        topicScores: Record<string, number>;
        strongestTopic: string;
        weakestTopic: string;
    };
    difficultyProgression: {
        progression: string[];
        counts: Record<string, number>;
    };
    predictions: {
        predictedFinalScore: number;
        performanceLevel: string;
        confidence: string;
    };
    recommendations: string[];
}

const Analytics: React.FC = () => {
    const { user } = useAuth();
    const { sessionId } = useParams<{ sessionId?: string }>();
    const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
    const [detailedAnalytics, setDetailedAnalytics] = useState<DetailedAnalytics | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (user?.id) {
            fetchAnalytics();
        }
    }, [user]);

    useEffect(() => {
        if (sessionId) {
            fetchDetailedAnalytics(parseInt(sessionId));
        }
    }, [sessionId]);

    const fetchAnalytics = async () => {
        try {
            const response = await axios.get(`http://localhost:8080/api/interviews/analytics/${user?.id}`);
            setAnalytics(response.data);
        } catch (error) {
            console.error('Error fetching analytics:', error);
        } finally {
            setLoading(false);
        }
    };

    const fetchDetailedAnalytics = async (sessionId: number) => {
        try {
            const response = await axios.get(`http://localhost:8080/api/interviews/analytics/detailed/${sessionId}`);
            setDetailedAnalytics(response.data);
        } catch (error) {
            console.error('Error fetching detailed analytics:', error);
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900 flex items-center justify-center">
                <div className="text-white text-xl">Loading analytics...</div>
            </div>
        );
    }

    if (!analytics) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900 flex items-center justify-center">
                <div className="text-white text-xl">No analytics data available</div>
            </div>
        );
    }

    // Prepare response time chart data
    const responseTimeData = detailedAnalytics?.responseTimeAnalysis?.responseTimes?.map((time, index) => ({
        question: `Q${index + 1}`,
        timeSeconds: Math.round(time / 1000)
    })) || [];

    // Prepare difficulty progression data
    const difficultyData = detailedAnalytics?.difficultyProgression?.progression?.map((diff, index) => ({
        question: `Q${index + 1}`,
        difficulty: diff === 'Easy' ? 1 : diff === 'Medium' ? 2 : 3
    })) || [];

    // Prepare topic radar chart data
    const topicRadarData = detailedAnalytics?.topicPerformance?.topicScores
        ? Object.entries(detailedAnalytics.topicPerformance.topicScores).map(([topic, score]) => ({
            topic,
            score
        }))
        : [];

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900 p-8">
            <div className="max-w-7xl mx-auto">
                {/* Header */}
                <div className="mb-8">
                    <h1 className="text-4xl font-bold text-white mb-2">Performance Analytics</h1>
                    <p className="text-blue-200">Track your interview performance and progress with ML-powered insights</p>
                </div>

                {/* Stats Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                    <div className="bg-white/10 backdrop-blur-lg rounded-xl p-6 border border-white/20">
                        <div className="flex items-center justify-between mb-2">
                            <Target className="text-blue-400" size={32} />
                            <span className="text-3xl font-bold text-white">{analytics.totalSessions}</span>
                        </div>
                        <p className="text-blue-200 text-sm">Total Sessions</p>
                    </div>

                    <div className="bg-white/10 backdrop-blur-lg rounded-xl p-6 border border-white/20">
                        <div className="flex items-center justify-between mb-2">
                            <Award className="text-yellow-400" size={32} />
                            <span className="text-3xl font-bold text-white">{analytics.averageScore.toFixed(1)}/10</span>
                        </div>
                        <p className="text-blue-200 text-sm">Average Score</p>
                    </div>

                    <div className="bg-white/10 backdrop-blur-lg rounded-xl p-6 border border-white/20">
                        <div className="flex items-center justify-between mb-2">
                            <TrendingUp className="text-green-400" size={32} />
                            <span className="text-3xl font-bold text-white">{analytics.totalQuestions}</span>
                        </div>
                        <p className="text-blue-200 text-sm">Questions Answered</p>
                    </div>

                    <div className="bg-white/10 backdrop-blur-lg rounded-xl p-6 border border-white/20">
                        <div className="flex items-center justify-between mb-2">
                            <Clock className="text-purple-400" size={32} />
                            <span className="text-3xl font-bold text-white">{Math.round(analytics.totalTimeMinutes)}</span>
                        </div>
                        <p className="text-blue-200 text-sm">Minutes Practiced</p>
                    </div>
                </div>

                {/* ML Insights Section */}
                {detailedAnalytics && (
                    <>
                        {/* Performance Prediction Card */}
                        <div className="bg-gradient-to-r from-purple-500/20 to-pink-500/20 backdrop-blur-lg rounded-xl p-6 border border-purple-400/30 mb-8">
                            <div className="flex items-start gap-4">
                                <Brain className="text-purple-300" size={40} />
                                <div className="flex-1">
                                    <h2 className="text-2xl font-bold text-white mb-2">ML Performance Prediction</h2>
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
                                        <div>
                                            <p className="text-purple-200 text-sm mb-1">Predicted Final Score</p>
                                            <p className="text-3xl font-bold text-white">{detailedAnalytics.predictions.predictedFinalScore}/10</p>
                                        </div>
                                        <div>
                                            <p className="text-purple-200 text-sm mb-1">Performance Level</p>
                                            <p className="text-2xl font-bold text-white">{detailedAnalytics.predictions.performanceLevel}</p>
                                        </div>
                                        <div>
                                            <p className="text-purple-200 text-sm mb-1">Confidence</p>
                                            <p className="text-2xl font-bold text-white">{detailedAnalytics.predictions.confidence}</p>
                                        </div>
                                    </div>
                                    <div className="mt-4 flex items-center gap-2">
                                        {detailedAnalytics.scoreTrend.trend === 'improving' && (
                                            <>
                                                <TrendingUp className="text-green-400" size={20} />
                                                <span className="text-green-300 font-semibold">Improving Trend</span>
                                            </>
                                        )}
                                        {detailedAnalytics.scoreTrend.trend === 'declining' && (
                                            <>
                                                <TrendingDown className="text-red-400" size={20} />
                                                <span className="text-red-300 font-semibold">Declining Trend</span>
                                            </>
                                        )}
                                        {detailedAnalytics.scoreTrend.trend === 'stable' && (
                                            <>
                                                <Minus className="text-blue-400" size={20} />
                                                <span className="text-blue-300 font-semibold">Stable Performance</span>
                                            </>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Recommendations */}
                        <div className="bg-white/10 backdrop-blur-lg rounded-xl p-6 border border-white/20 mb-8">
                            <div className="flex items-center gap-3 mb-4">
                                <Lightbulb className="text-yellow-400" size={32} />
                                <h2 className="text-2xl font-bold text-white">AI Recommendations</h2>
                            </div>
                            <div className="space-y-3">
                                {detailedAnalytics.recommendations.map((rec, index) => (
                                    <div key={index} className="flex items-start gap-3 bg-white/5 p-4 rounded-lg">
                                        <AlertCircle className="text-blue-400 flex-shrink-0 mt-0.5" size={20} />
                                        <p className="text-blue-100">{rec}</p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </>
                )}

                {/* Charts Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
                    {/* Score Trends */}
                    <div className="bg-white/10 backdrop-blur-lg rounded-xl p-6 border border-white/20">
                        <h2 className="text-2xl font-bold text-white mb-4">Score Trends Over Time</h2>
                        {analytics.scoreTrends.length > 0 ? (
                            <ResponsiveContainer width="100%" height={300}>
                                <LineChart data={analytics.scoreTrends}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#ffffff20" />
                                    <XAxis dataKey="date" stroke="#93c5fd" />
                                    <YAxis stroke="#93c5fd" domain={[0, 10]} />
                                    <Tooltip
                                        contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #3b82f6' }}
                                        labelStyle={{ color: '#93c5fd' }}
                                    />
                                    <Legend />
                                    <Line
                                        type="monotone"
                                        dataKey="averageScore"
                                        stroke="#3b82f6"
                                        strokeWidth={3}
                                        name="Average Score"
                                    />
                                </LineChart>
                            </ResponsiveContainer>
                        ) : (
                            <p className="text-blue-200 text-center py-12">No trend data available yet</p>
                        )}
                    </div>

                    {/* Response Time Analysis */}
                    {detailedAnalytics && responseTimeData.length > 0 && (
                        <div className="bg-white/10 backdrop-blur-lg rounded-xl p-6 border border-white/20">
                            <h2 className="text-2xl font-bold text-white mb-4">Response Time Analysis</h2>
                            <ResponsiveContainer width="100%" height={300}>
                                <BarChart data={responseTimeData}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#ffffff20" />
                                    <XAxis dataKey="question" stroke="#93c5fd" />
                                    <YAxis stroke="#93c5fd" label={{ value: 'Seconds', angle: -90, position: 'insideLeft', fill: '#93c5fd' }} />
                                    <Tooltip
                                        contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #3b82f6' }}
                                        labelStyle={{ color: '#93c5fd' }}
                                    />
                                    <Legend />
                                    <Bar dataKey="timeSeconds" fill="#8b5cf6" name="Response Time (s)" />
                                </BarChart>
                            </ResponsiveContainer>
                            <div className="mt-4 grid grid-cols-3 gap-4">
                                <div className="text-center">
                                    <p className="text-purple-200 text-xs">Average</p>
                                    <p className="text-white font-bold">{detailedAnalytics.responseTimeAnalysis.averageTimeSeconds}s</p>
                                </div>
                                <div className="text-center">
                                    <p className="text-purple-200 text-xs">Fastest</p>
                                    <p className="text-white font-bold">{detailedAnalytics.responseTimeAnalysis.minTimeSeconds}s</p>
                                </div>
                                <div className="text-center">
                                    <p className="text-purple-200 text-xs">Slowest</p>
                                    <p className="text-white font-bold">{detailedAnalytics.responseTimeAnalysis.maxTimeSeconds}s</p>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Topic Performance */}
                    <div className="bg-white/10 backdrop-blur-lg rounded-xl p-6 border border-white/20">
                        <h2 className="text-2xl font-bold text-white mb-4">Performance by Role</h2>
                        {analytics.topicPerformance.length > 0 ? (
                            <ResponsiveContainer width="100%" height={300}>
                                <BarChart data={analytics.topicPerformance}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#ffffff20" />
                                    <XAxis dataKey="topic" stroke="#93c5fd" />
                                    <YAxis stroke="#93c5fd" domain={[0, 10]} />
                                    <Tooltip
                                        contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #3b82f6' }}
                                        labelStyle={{ color: '#93c5fd' }}
                                    />
                                    <Legend />
                                    <Bar dataKey="averageScore" fill="#3b82f6" name="Average Score" />
                                </BarChart>
                            </ResponsiveContainer>
                        ) : (
                            <p className="text-blue-200 text-center py-12">No performance data available yet</p>
                        )}
                    </div>

                    {/* Difficulty Progression */}
                    {detailedAnalytics && difficultyData.length > 0 && (
                        <div className="bg-white/10 backdrop-blur-lg rounded-xl p-6 border border-white/20">
                            <h2 className="text-2xl font-bold text-white mb-4">Difficulty Progression</h2>
                            <ResponsiveContainer width="100%" height={300}>
                                <LineChart data={difficultyData}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#ffffff20" />
                                    <XAxis dataKey="question" stroke="#93c5fd" />
                                    <YAxis
                                        stroke="#93c5fd"
                                        domain={[0, 3]}
                                        ticks={[1, 2, 3]}
                                        tickFormatter={(value) => value === 1 ? 'Easy' : value === 2 ? 'Medium' : 'Hard'}
                                    />
                                    <Tooltip
                                        contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #3b82f6' }}
                                        labelStyle={{ color: '#93c5fd' }}
                                        formatter={(value: any) => [value === 1 ? 'Easy' : value === 2 ? 'Medium' : 'Hard', 'Difficulty']}
                                    />
                                    <Legend />
                                    <Line
                                        type="stepAfter"
                                        dataKey="difficulty"
                                        stroke="#f59e0b"
                                        strokeWidth={3}
                                        name="Difficulty Level"
                                    />
                                </LineChart>
                            </ResponsiveContainer>
                            <div className="mt-4 flex justify-center gap-6">
                                {Object.entries(detailedAnalytics.difficultyProgression.counts).map(([level, count]) => (
                                    <div key={level} className="text-center">
                                        <p className="text-amber-200 text-xs">{level}</p>
                                        <p className="text-white font-bold">{count} questions</p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                {/* Topic Radar Chart */}
                {detailedAnalytics && topicRadarData.length > 0 && (
                    <div className="bg-white/10 backdrop-blur-lg rounded-xl p-6 border border-white/20">
                        <h2 className="text-2xl font-bold text-white mb-4">Topic Performance Radar</h2>
                        <div className="flex flex-col lg:flex-row items-center gap-8">
                            <ResponsiveContainer width="100%" height={400}>
                                <RadarChart data={topicRadarData}>
                                    <PolarGrid stroke="#ffffff30" />
                                    <PolarAngleAxis dataKey="topic" stroke="#93c5fd" />
                                    <PolarRadiusAxis domain={[0, 10]} stroke="#93c5fd" />
                                    <Radar name="Score" dataKey="score" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.6} />
                                    <Tooltip
                                        contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #3b82f6' }}
                                    />
                                </RadarChart>
                            </ResponsiveContainer>
                            <div className="space-y-4">
                                <div className="bg-green-500/20 p-4 rounded-lg border border-green-400/30">
                                    <p className="text-green-200 text-sm mb-1">Strongest Topic</p>
                                    <p className="text-white font-bold text-xl">{detailedAnalytics.topicPerformance.strongestTopic}</p>
                                </div>
                                <div className="bg-red-500/20 p-4 rounded-lg border border-red-400/30">
                                    <p className="text-red-200 text-sm mb-1">Weakest Topic</p>
                                    <p className="text-white font-bold text-xl">{detailedAnalytics.topicPerformance.weakestTopic}</p>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default Analytics;
