import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { ArrowRight, CheckCircle, Code, Users, Zap, MessageSquare, Shield, Globe } from 'lucide-react';
import { type FormEvent, useState, useEffect } from 'react';

// Animation variants
const containerVariants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.2 } }
};

const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.5 } }
};

export function Landing() {
    const [email, setEmail] = useState('');

    const { user } = useAuth();
    const navigate = useNavigate();

    // Redirect if already logged in
    useEffect(() => {
        if (user) {
            if (user.role === 'FACULTY') {
                navigate('/faculty-dashboard');
            } else {
                navigate('/dashboard');
            }
        }
    }, [user, navigate]);

    const handleStart = () => {
        if (user) {
            navigate('/select-role');
        } else {
            navigate('/register');
        }
    };

    const handleLogin = () => {
        if (user) {
            navigate('/dashboard');
        } else {
            navigate('/login');
        }
    };

    const handleSubscribe = (e: FormEvent) => {
        e.preventDefault();
        alert(`Thanks for subscribing with ${email}!`);
        setEmail('');
    }

    return (
        <div className="flex flex-col min-h-screen">
            {/* Hero Section */}
            <section id="home" className="relative pt-32 pb-20 overflow-hidden">
                <div className="absolute inset-0 -z-10">
                    <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-indigo-500/10 rounded-full blur-[100px] -mr-20 -mt-20 animate-pulse" />
                    <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-violet-500/10 rounded-full blur-[100px] -ml-20 -mb-20 animate-pulse delay-1000" />
                </div>

                <div className="container mx-auto px-4 text-center">
                    <motion.div
                        initial={{ opacity: 0, y: 30 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.8 }}
                        className="max-w-4xl mx-auto space-y-8"
                    >

                        <h1 className="text-5xl md:text-7xl font-bold tracking-tight text-slate-900">
                            Master Your Next <br />
                            <span className="text-gradient">Technical Interview</span>
                        </h1>

                        <p className="text-xl text-slate-500 max-w-2xl mx-auto leading-relaxed">
                            AI-powered mock interviews that adapt to your role. Practice System Design, Coding, and Behavioral rounds with real-time feedback.
                        </p>

                        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
                            <Button onClick={handleStart} size="lg" className="rounded-full px-8 h-14 text-lg shadow-indigo-500/25 shadow-lg hover:shadow-indigo-500/40 hover:-translate-y-1 transition-all duration-300">
                                {user ? 'Go to Dashboard' : 'Start Practicing Now'}
                                <ArrowRight className="ml-2 w-5 h-5" />
                            </Button>

                            <Button onClick={handleLogin} variant="secondary" size="lg" className="rounded-full px-8 h-14 text-lg border-slate-200">
                                {user ? 'View Profile' : 'View Demo'}
                            </Button>
                        </div>

                        <div className="pt-12 flex justify-center gap-8 text-slate-400 grayscale opacity-60">
                            {/* Placeholder Logos */}
                            <div className="flex items-center gap-2 font-bold text-xl"><Globe size={24} /> FAANG</div>
                            <div className="flex items-center gap-2 font-bold text-xl"><Zap size={24} /> STARTUP</div>
                            <div className="flex items-center gap-2 font-bold text-xl"><Shield size={24} /> FINTECH</div>
                        </div>
                    </motion.div>
                </div>
            </section>

            {/* Features Grid */}
            <section id="features" className="py-24 bg-slate-50/50">
                <div className="container mx-auto px-4">
                    <div className="text-center max-w-3xl mx-auto mb-16">
                        <h2 className="text-3xl md:text-4xl font-bold text-slate-900 mb-4">Everything you need to succeed</h2>
                        <p className="text-slate-500 text-lg">Comprehensive tools designed to simulate the actual interview environment.</p>
                    </div>

                    <motion.div
                        variants={containerVariants}
                        initial="hidden"
                        whileInView="visible"
                        viewport={{ once: true, margin: "-100px" }}
                        className="grid grid-cols-1 md:grid-cols-3 gap-8"
                    >
                        {[
                            { icon: Code, title: 'Live Coding', desc: 'Real-time collaborative code editor with syntax highlighting and execution.' },
                            { icon: MessageSquare, title: 'AI Feedback', desc: 'Instant detailed feedback on your code efficiency and communication skills.' },
                            { icon: Users, title: 'Role Specific', desc: 'Curated question banks for Frontend, Backend, DevOps, and more.' },
                            { icon: CheckCircle, title: 'Progress Tracking', desc: 'Visualize your improvement over time with detailed analytics.' },
                            { icon: Globe, title: 'System Design', desc: 'Interactive whiteboard for plotting complex system architectures.' },
                            { icon: Shield, title: 'Mock Environment', desc: 'Distraction-free environment that mimics top tech interview platforms.' }
                        ].map((feature, i) => (
                            <motion.div key={i} variants={itemVariants}>
                                <Card className="p-8 h-full hover:shadow-xl hover:-translate-y-1 transition-all duration-300 border-slate-200/60">
                                    <div className="w-12 h-12 rounded-2xl bg-indigo-600/5 flex items-center justify-center text-indigo-600 mb-6">
                                        <feature.icon size={24} />
                                    </div>
                                    <h3 className="text-xl font-bold text-slate-900 mb-3">{feature.title}</h3>
                                    <p className="text-slate-500 leading-relaxed">{feature.desc}</p>
                                </Card>
                            </motion.div>
                        ))}
                    </motion.div>
                </div>
            </section>

            {/* Testimonials */}
            <section id="testimonials" className="py-24 overflow-hidden">
                <div className="container mx-auto px-4">
                    <h2 className="text-3xl md:text-4xl font-bold text-center text-slate-900 mb-16">Trusted by Developers</h2>

                    <div className="flex flex-wrap justify-center gap-6">
                        {[
                            { name: "Sarah J.", role: "Software Engineer @ Google", quote: "The system design practice was a game changer. I felt so much more confident." },
                            { name: "David K.", role: "Frontend Dev @ Amazon", quote: "I love the instant feedback. It really helped me polish my communication." },
                            { name: "Emily R.", role: "Full Stack @ Startup", quote: "Simulated the pressure perfectly. Highly recommended for anyone interviewing." }
                        ].map((t, i) => (
                            <motion.div
                                key={i}
                                initial={{ opacity: 0, scale: 0.9 }}
                                whileInView={{ opacity: 1, scale: 1 }}
                                transition={{ delay: i * 0.1 }}
                                viewport={{ once: true }}
                                className="w-full md:w-[350px]"
                            >
                                <Card className="p-8 h-full bg-slate-900 text-white border-slate-800">
                                    <div className="flex gap-1 mb-4 text-yellow-500">
                                        {[1, 2, 3, 4, 5].map(s => <span key={s}>★</span>)}
                                    </div>
                                    <p className="text-slate-300 mb-6 italic">"{t.quote}"</p>
                                    <div className="flex items-center gap-4">
                                        <div className="w-10 h-10 rounded-full bg-indigo-500 flex items-center justify-center font-bold">
                                            {t.name.charAt(0)}
                                        </div>
                                        <div>
                                            <p className="font-bold text-white">{t.name}</p>
                                            <p className="text-xs text-slate-400">{t.role}</p>
                                        </div>
                                    </div>
                                </Card>
                            </motion.div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Contact / CTA */}
            <section id="contact" className="py-24 bg-indigo-900 relative overflow-hidden">
                <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20 brightness-100 contrast-150 mix-blend-overlay"></div>
                <div className="container mx-auto px-4 relative z-10">
                    <div className="max-w-4xl mx-auto bg-white rounded-3xl p-8 md:p-12 shadow-2xl flex flex-col md:flex-row gap-12 items-center">
                        <div className="flex-1 space-y-6">
                            <h2 className="text-3xl font-bold text-slate-900">Ready to excel?</h2>
                            <p className="text-slate-500 text-lg">Join thousands of developers acing their interviews. Start your free trial today.</p>
                            <form onSubmit={handleSubscribe} className="flex gap-3">
                                <Input
                                    className="flex-1 bg-slate-50 border-slate-200"
                                    placeholder="Enter your email"
                                    value={email}
                                    onChange={e => setEmail(e.target.value)}
                                    required
                                />
                                <Button type="submit">Get Started</Button>
                            </form>
                            <p className="text-xs text-slate-400">No credit card required for the trial.</p>
                        </div>
                        <div className="flex-1 flex justify-center">
                            {/* Decorative Illustration Placeholder */}
                            <div className="w-64 h-64 bg-indigo-50 rounded-full flex items-center justify-center relative">
                                <div className="absolute inset-0 border-2 border-dashed border-indigo-200 rounded-full animate-[spin_10s_linear_infinite]" />
                                <Zap size={64} className="text-indigo-500" />
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Footer */}
            <footer className="bg-slate-50 py-12 border-t border-slate-200">
                <div className="container mx-auto px-4">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-8">
                        <div>
                            <h4 className="font-bold text-slate-900 mb-4">Product</h4>
                            <ul className="space-y-2 text-sm text-slate-500">
                                <li><a href="#" className="hover:text-indigo-600">Features</a></li>
                                <li><a href="#" className="hover:text-indigo-600">Pricing</a></li>
                                <li><a href="#" className="hover:text-indigo-600">Inteview Guide</a></li>
                            </ul>
                        </div>
                        <div>
                            <h4 className="font-bold text-slate-900 mb-4">Company</h4>
                            <ul className="space-y-2 text-sm text-slate-500">
                                <li><a href="#" className="hover:text-indigo-600">About</a></li>
                                <li><a href="#" className="hover:text-indigo-600">Blog</a></li>
                                <li><a href="#" className="hover:text-indigo-600">Careers</a></li>
                            </ul>
                        </div>
                        <div className="col-span-2 md:col-span-2">
                            <h4 className="font-bold text-slate-900 mb-4">SMART INTERVIEWER</h4>
                            <p className="text-slate-500 text-sm max-w-xs">
                                The leading AI platform for technical interview preparation. Built by developers, for developers.
                            </p>
                        </div>
                    </div>
                    <div className="text-center text-sm text-slate-400 pt-8 border-t border-slate-200">
                        © 2026 Smart Interviewer. All rights reserved.
                    </div>
                </div>
            </footer>
        </div>
    );
}
