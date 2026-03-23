'use client';

import Sidebar from '@/components/layout/Sidebar';

export default function SharedPage() {
    return (
        <div className="app-layout">
            <Sidebar />
            <main className="main-content">
                <h1 style={{ fontSize: 28, fontWeight: 800, marginBottom: 16 }}>Shared with me</h1>
                <div className="glass" style={{ padding: 40, textAlign: 'center' }}>
                    <div style={{ fontSize: 48, marginBottom: 16 }}>👥</div>
                    <p style={{ color: 'var(--text-secondary)' }}>Documents shared with you will appear here.</p>
                </div>
            </main>
        </div>
    );
}
