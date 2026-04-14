import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import axios from 'axios';

export function Register() {
    const [step, setStep] = useState<1 | 2>(1); // 1=Details, 2=OTP
    const [name, setName] = useState('');
    const [username, setUsername] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [role, setRole] = useState<'CANDIDATE' | 'FACULTY'>('CANDIDATE');
    const [otp, setOtp] = useState('');

    const [resumeFile, setResumeFile] = useState<File | null>(null);

    const { register } = useAuth(); // We might need to bypass this context for partial steps, but keeping for final call
    const navigate = useNavigate();
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    // Step 1: Send OTP
    const handleSendOtp = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        try {
            await axios.post('http://localhost:8080/api/auth/send-otp', { email });
            setStep(2);
        } catch (err: any) {
            setError(err.response?.data || 'Failed to send OTP. Email might be in use.');
        } finally {
            setLoading(false);
        }
    };

    // Step 2: Verify & Register
    const handleVerifyAndRegister = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        try {
            // First verify OTP
            await axios.post('http://localhost:8080/api/auth/verify-otp', { email, otp });

            // Then Register
            const registeredUser = await register(name, username, email, password, role);

            // Upload Resume if selected and user exists
            if (resumeFile && registeredUser && registeredUser.id) {
                const formData = new FormData();
                formData.append('file', resumeFile);
                await axios.post(`http://localhost:8080/api/auth/upload-resume/${registeredUser.id}`, formData, {
                    headers: {
                        'Content-Type': 'multipart/form-data'
                    }
                });
            }

            navigate('/login');
        } catch (err: any) {
            setError(err.response?.data || 'Invalid OTP or Registration failed.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="max-w-md mx-auto mt-20 animate-in fade-in duration-500">
            <div className="glass-card p-8 rounded-2xl">
                <h2 className="text-3xl font-bold mb-2 text-center text-slate-900">Create Account</h2>
                <p className="text-slate-500 text-center mb-8">
                    {step === 1 ? 'Start mastering your interviews today' : 'Verify your email to continue'}
                </p>

                {error && <p className="text-danger text-sm text-center bg-danger/10 py-2 rounded-lg mb-4">{error}</p>}

                {step === 1 && (
                    <form onSubmit={handleSendOtp} className="space-y-4">
                        {/* Role Selection */}
                        <div className="flex gap-2 p-1 bg-slate-100 rounded-xl mb-6">
                            <button
                                type="button"
                                onClick={() => setRole('CANDIDATE')}
                                className={`flex-1 py-2 text-sm font-bold rounded-lg transition-all ${role === 'CANDIDATE' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                            >
                                Student
                            </button>
                            <button
                                type="button"
                                onClick={() => setRole('FACULTY')}
                                className={`flex-1 py-2 text-sm font-bold rounded-lg transition-all ${role === 'FACULTY' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                            >
                                Faculty
                            </button>
                        </div>

                        <Input
                            label="Full Name"
                            type="text"
                            placeholder="John Doe"
                            value={name}
                            onChange={e => setName(e.target.value)}
                            required
                        />
                        <Input
                            label="Username"
                            type="text"
                            placeholder="johndoe123"
                            value={username}
                            onChange={e => setUsername(e.target.value)}
                            required
                        />
                        <Input
                            label="Email Address"
                            type="email"
                            placeholder="you@example.com"
                            value={email}
                            onChange={e => setEmail(e.target.value)}
                            required
                        />
                        <Input
                            label="Password"
                            type="password"
                            placeholder="••••••••"
                            value={password}
                            onChange={e => setPassword(e.target.value)}
                            required
                        />

                        <Button type="submit" className="w-full shadow-lg shadow-primary/20" disabled={loading}>
                            {loading ? 'Sending OTP...' : 'Next'}
                        </Button>
                    </form>
                )}

                {step === 2 && (
                    <form onSubmit={handleVerifyAndRegister} className="space-y-4">
                        <Input
                            label="One-Time Password (OTP)"
                            type="text"
                            placeholder="Enter 6-digit code"
                            value={otp}
                            onChange={e => setOtp(e.target.value)}
                            required
                            maxLength={6}
                        />

                        {/* Resume Upload (Optional) */}
                        {role === 'CANDIDATE' && (
                            <div className="space-y-1">
                                <label className="text-sm font-medium text-slate-700">Resume (Optional)</label>
                                <Input
                                    label=""
                                    type="file"
                                    accept=".pdf"
                                    onChange={(e) => setResumeFile(e.target.files ? e.target.files[0] : null)}
                                />
                                <p className="text-xs text-slate-500">Upload your resume to get tailored interview questions.</p>
                            </div>
                        )}

                        <div className="flex gap-3">
                            <Button type="button" variant="ghost" onClick={() => setStep(1)} disabled={loading} className="flex-1">
                                Back
                            </Button>
                            <Button type="submit" className="flex-[2] shadow-lg shadow-primary/20" disabled={loading}>
                                {loading ? 'Verifying...' : 'Create Account'}
                            </Button>
                        </div>
                    </form>
                )}

                <div className="mt-6 text-center border-t border-slate-200 pt-6">
                    <p className="text-slate-500">
                        Already have an account? <Link to="/login" className="text-primary hover:text-accent font-medium ml-1 transition-colors">Sign In</Link>
                    </p>
                </div>
            </div>
        </div>
    );
}
