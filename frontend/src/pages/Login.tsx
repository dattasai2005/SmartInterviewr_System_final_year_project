import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';

export function Login() {
    const [identifier, setIdentifier] = useState('');
    const [password, setPassword] = useState('');
    const { login } = useAuth();
    const navigate = useNavigate();
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        try {
            const user = await login(identifier, password);
            if (user.role === 'FACULTY') {
                navigate('/faculty-dashboard');
            } else {
                navigate('/dashboard');
            }
        } catch (err) {
            setError('Invalid username/email or password');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="max-w-md mx-auto mt-20 animate-in fade-in duration-500">
            <div className="glass-card p-8 rounded-2xl">
                <h2 className="text-3xl font-bold mb-2 text-center text-slate-900">Welcome Back</h2>
                <p className="text-slate-500 text-center mb-8">Sign in to continue your interview journey</p>

                <form onSubmit={handleSubmit} className="space-y-6">
                    <Input
                        label="Email or Username"
                        type="text"
                        placeholder="username or email"
                        value={identifier}
                        onChange={e => setIdentifier(e.target.value)}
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

                    {error && <p className="text-danger text-sm text-center bg-danger/10 py-2 rounded-lg">{error}</p>}

                    <div className="flex justify-end">
                        <Link to="/forgot-password" className="text-sm text-primary hover:text-accent font-medium transition-colors">
                            Forgot Password?
                        </Link>
                    </div>

                    <Button type="submit" className="w-full shadow-lg shadow-primary/20" disabled={loading}>
                        {loading ? 'Signing In...' : 'Sign In'}
                    </Button>
                </form>

                <div className="mt-6 text-center border-t border-slate-200 pt-6">
                    <p className="text-slate-500">
                        Don't have an account? <Link to="/register" className="text-primary hover:text-accent font-medium ml-1 transition-colors">Create Account</Link>
                    </p>
                </div>
            </div>
        </div>
    );
}
