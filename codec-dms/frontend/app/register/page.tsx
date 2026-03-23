'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';

export default function RegisterPage() {
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const { register } = useAuth();
    const router = useRouter();

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (password.length < 8) { setError('Password must be at least 8 characters'); return; }
        setError('');
        setLoading(true);
        try {
            await register(name, email, password);
            router.replace('/dashboard');
        } catch (err: any) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={{
            minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
            background: 'radial-gradient(ellipse at 50% 0%, rgba(99,102,241,0.15) 0%, transparent 60%), var(--bg-primary)',
            padding: '24px'
        }}>
            <div style={{ width: '100%', maxWidth: 420 }}>
                <div style={{ textAlign: 'center', marginBottom: 40 }}>
                    <div style={{
                        width: 64, height: 64, borderRadius: 18, background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px',
                        fontSize: 28, boxShadow: '0 0 30px rgba(99,102,241,0.4)'
                    }}>📄</div>
                    <h1 style={{ fontSize: 28, fontWeight: 800, marginBottom: 8 }} className="gradient-text">Create Account</h1>
                    <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>Join DMS today</p>
                </div>

                <div className="glass" style={{ padding: 32 }}>
                    <form onSubmit={handleSubmit}>
                        {error && (
                            <div style={{
                                background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)',
                                borderRadius: 10, padding: '12px 16px', marginBottom: 20,
                                fontSize: 14, color: '#f87171'
                            }}>
                                {error}
                            </div>
                        )}
                        <div className="form-group">
                            <label className="label">Full Name</label>
                            <input className="input" type="text" placeholder="John Doe" value={name}
                                onChange={e => setName(e.target.value)} required />
                        </div>
                        <div className="form-group">
                            <label className="label">Email</label>
                            <input className="input" type="email" placeholder="you@example.com" value={email}
                                onChange={e => setEmail(e.target.value)} required />
                        </div>
                        <div className="form-group">
                            <label className="label">Password <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>(min 8 chars)</span></label>
                            <input className="input" type="password" placeholder="••••••••" value={password}
                                onChange={e => setPassword(e.target.value)} required minLength={8} />
                        </div>
                        <button className="btn btn-primary" type="submit" disabled={loading}
                            style={{ width: '100%', justifyContent: 'center', marginTop: 8 }}>
                            {loading ? 'Creating account...' : 'Create Account'}
                        </button>
                    </form>
                    <hr className="divider" />
                    <p style={{ textAlign: 'center', color: 'var(--text-secondary)', fontSize: 14 }}>
                        Already have an account? <Link href="/login">Sign in</Link>
                    </p>
                </div>
            </div>
        </div>
    );
}
