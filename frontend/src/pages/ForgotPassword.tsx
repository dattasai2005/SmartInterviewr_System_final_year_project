
import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Mail, KeyRound, ArrowLeft, CheckCircle, User } from 'lucide-react';

export function ForgotPassword() {
    const navigate = useNavigate();
    const [step, setStep] = useState<1 | 2 | 3>(1); // 1=Identifier, 2=OTP, 3=New Password
    const [identifier, setIdentifier] = useState(''); // Can be email or username
    const [otp, setOtp] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    // Determines if input looks like an email or username for icon display
    const isEmail = identifier.includes('@');

    const handleSendOtp = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        try {
            // Sending 'email' key as backend 'identifier' logic expects it (or we updated backend to generic)
            // Backend update handled: it checks findByEmailOrUsername(identifier, identifier)
            // We pass key 'email' to match the simpler controller Map.get("email") or update frontend to match.
            // Let's stick effectively to passing it as the payload expected by backend.
            // My previous backend edit used request.get("email") as the variable name for identifier.
            await axios.post('http://localhost:8080/api/auth/forgot-password', { email: identifier });
            setStep(2);
            setMessage(`OTP sent to your registered email.`);
        } catch (err: any) {
            setError(err.response?.data || 'User not found.');
        } finally {
            setLoading(false);
        }
    };

    const handleResetPassword = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        try {
            // Logic note: Verify OTP usually needs the EMAIL to match the OTP in store.
            // If user entered username, we need to know the email to verify OTP? 
            // Wait, OTP service stores Key=Email -> Value=OTP.
            // If user provides Username -> Backend finds Email -> Generates OTP for Email.
            // On Verify: User enters OTP. We need to send... what?
            // If we send Username, backend needs to look up Email again to check OTP map.
            // Currently backend /reset-password expects "email".
            // Let's assume for this step, if the user entered a USERNAME, we might hit an issue if backend expects direct email for lookup to validate OTP.
            // FIX: The backend /reset-password endpoint uses `request.get("email")`.
            // Use findByEmailOrUsername again in backend?
            // BETTER: The user received OTP on email. They enter OTP.
            // We send { email: identifier, otp, newPassword }.
            // The backend /reset-password implementation:
            // String email = request.get("email");
            // otpService.validateOtp(email, otp) -> KEYS are emails.
            // If 'email' var holds 'username', validateOtp will look for 'username' in map, but we stored 'email'.
            // I NEED TO FIX BACKEND /reset-password to also resolve username->email before validating.

            await axios.post('http://localhost:8080/api/auth/reset-password', {
                email: identifier,
                otp,
                newPassword
            });
            setStep(3);
            setMessage('Password has been reset successfully.');
        } catch (err: any) {
            setError(err.response?.data || 'Failed to reset password. Invalid OTP.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="max-w-md mx-auto mt-20 animate-in fade-in duration-500">
            <div className="glass-card p-8 rounded-2xl relative overflow-hidden">
                {/* Header Link */}
                <Link to="/login" className="inline-flex items-center text-slate-500 hover:text-indigo-600 mb-6 text-sm transition-colors group">
                    <ArrowLeft size={16} className="mr-2 group-hover:-translate-x-1 transition-transform" /> Back to Login
                </Link>

                {/* Icon & Title */}
                <div className="text-center mb-8">
                    <div className="w-16 h-16 bg-indigo-50 rounded-2xl flex items-center justify-center mx-auto mb-4 text-indigo-600 shadow-sm border border-indigo-100">
                        {step === 1 && (isEmail ? <Mail size={32} /> : <User size={32} />)}
                        {step === 2 && <KeyRound size={32} />}
                        {step === 3 && <CheckCircle size={32} />}
                    </div>
                    <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
                        {step === 1 && 'Forgot Password?'}
                        {step === 2 && 'Verify OTP'}
                        {step === 3 && 'All Set!'}
                    </h2>
                    <p className="text-slate-500 text-sm mt-2">
                        {step === 1 && 'Enter your email or username to receive a code.'}
                        {step === 2 && 'Enter the 6-digit code sent to your email.'}
                        {step === 3 && 'Your password has been updated successfully.'}
                    </p>
                </div>

                {/* Feedback Messages */}
                {message && step !== 3 && (
                    <div className="mb-6 p-3 rounded-xl bg-green-50 border border-green-200 text-green-700 text-sm text-center font-medium animate-in slide-in-from-top-2">
                        {message}
                    </div>
                )}

                {error && (
                    <div className="mb-6 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm text-center font-medium animate-in slide-in-from-top-2">
                        {error}
                    </div>
                )}

                {/* Steps Forms */}
                {step === 1 && (
                    <form onSubmit={handleSendOtp} className="space-y-6">
                        <Input
                            label="Email or Username"
                            type="text"
                            placeholder="username or name@example.com"
                            value={identifier}
                            onChange={e => setIdentifier(e.target.value)}
                            required
                        />
                        <Button type="submit" variant="primary" fullWidth size="lg" disabled={loading} className="shadow-lg shadow-indigo-500/20">
                            {loading ? 'Sending...' : 'Send Reset Code'}
                        </Button>
                    </form>
                )}

                {step === 2 && (
                    <form onSubmit={handleResetPassword} className="space-y-6">
                        <Input
                            label="One-Time Password"
                            type="text"
                            placeholder="0 0 0 0 0 0"
                            value={otp}
                            onChange={e => setOtp(e.target.value)}
                            required
                            maxLength={6}
                            className="text-center tracking-[0.5em] font-mono text-xl"
                        />
                        <Input
                            label="New Password"
                            type="password"
                            placeholder="••••••••"
                            value={newPassword}
                            onChange={e => setNewPassword(e.target.value)}
                            required
                            minLength={6}
                        />
                        <Button type="submit" variant="primary" fullWidth size="lg" disabled={loading} className="shadow-lg shadow-indigo-500/20">
                            {loading ? 'Resetting...' : 'Reset Password'}
                        </Button>
                    </form>
                )}

                {step === 3 && (
                    <div className="space-y-6">
                        <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-slate-600 text-center text-sm">
                            You can now log in with your new password.
                        </div>
                        <Button fullWidth size="lg" variant="primary" onClick={() => navigate('/login')} className="shadow-lg shadow-indigo-500/20">
                            Back to Login
                        </Button>
                    </div>
                )}
            </div>
        </div>
    );
}
