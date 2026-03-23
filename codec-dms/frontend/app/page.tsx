'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';

export default function HomePage() {
    const { user, loading } = useAuth();
    const router = useRouter();

    useEffect(() => {
        if (!loading) {
            if (user) router.replace('/dashboard');
            else router.replace('/login');
        }
    }, [user, loading, router]);

    return (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh' }}>
            <div style={{ textAlign: 'center' }}>
                <div style={{
                    width: 64, height: 64, borderRadius: 16, background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px',
                    fontSize: 28
                }}>
                    📄
                </div>
                <div className="animate-pulse" style={{ color: 'var(--text-muted)', fontSize: 14 }}>Loading DMS...</div>
            </div>
        </div>
    );
}
