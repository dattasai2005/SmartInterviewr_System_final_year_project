import { X, Clock, Award } from 'lucide-react';

interface QAHistoryItem {
    question: string;
    answer: string;
    score: number;
    timestamp: string;
}

interface AnswerHistoryProps {
    history: QAHistoryItem[];
    isOpen: boolean;
    onClose: () => void;
}

export function AnswerHistory({ history, isOpen, onClose }: AnswerHistoryProps) {
    const getScoreColor = (score: number) => {
        if (score >= 8) return 'text-emerald-600 bg-emerald-50';
        if (score >= 5) return 'text-amber-600 bg-amber-50';
        return 'text-rose-600 bg-rose-50';
    };

    return (
        <>
            {/* Overlay */}
            {isOpen && (
                <div
                    className="fixed inset-0 bg-black/20 backdrop-blur-sm z-40"
                    onClick={onClose}
                />
            )}

            {/* Sidebar */}
            <div
                className={`fixed right-0 top-0 h-full w-96 bg-white shadow-2xl z-50 transform transition-transform duration-300 ease-in-out ${isOpen ? 'translate-x-0' : 'translate-x-full'
                    }`}
            >
                {/* Header */}
                <div className="bg-gradient-to-r from-indigo-600 to-purple-600 text-white p-6 flex justify-between items-center">
                    <div>
                        <h2 className="text-xl font-bold">Answer History</h2>
                        <p className="text-sm text-indigo-100 mt-1">{history.length} questions answered</p>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-2 hover:bg-white/20 rounded-lg transition-colors"
                    >
                        <X size={20} />
                    </button>
                </div>

                {/* History List */}
                <div className="overflow-y-auto h-[calc(100%-100px)] p-4 space-y-4">
                    {history.length === 0 ? (
                        <div className="text-center text-slate-400 mt-20">
                            <p>No answers yet</p>
                            <p className="text-sm mt-2">Your Q&A history will appear here</p>
                        </div>
                    ) : (
                        history.map((item, index) => (
                            <div
                                key={index}
                                className="bg-slate-50 rounded-xl p-4 border border-slate-200 hover:shadow-md transition-shadow"
                            >
                                {/* Question Number & Score */}
                                <div className="flex justify-between items-start mb-3">
                                    <span className="text-xs font-bold text-slate-500 uppercase">
                                        Question {index + 1}
                                    </span>
                                    <div className={`flex items-center gap-1 px-2 py-1 rounded-full text-xs font-bold ${getScoreColor(item.score)}`}>
                                        <Award size={12} />
                                        {item.score}/10
                                    </div>
                                </div>

                                {/* Question */}
                                <div className="mb-3">
                                    <p className="text-xs font-semibold text-slate-600 mb-1">Question:</p>
                                    <p className="text-sm text-slate-800 leading-relaxed">{item.question}</p>
                                </div>

                                {/* Answer */}
                                <div className="mb-2">
                                    <p className="text-xs font-semibold text-slate-600 mb-1">Your Answer:</p>
                                    <p className="text-sm text-slate-700 leading-relaxed bg-white p-2 rounded-lg border border-slate-100">
                                        {item.answer}
                                    </p>
                                </div>

                                {/* Timestamp */}
                                <div className="flex items-center gap-1 text-xs text-slate-400 mt-2">
                                    <Clock size={10} />
                                    {item.timestamp}
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </div>
        </>
    );
}
