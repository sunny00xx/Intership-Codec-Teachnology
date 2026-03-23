'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { auditApi } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import Sidebar from '@/components/layout/Sidebar';

interface AuditLog {
    id: string; action: string; resourceType: string; resourceId?: string;
    ipAddress?: string; createdAt: string;
    user?: { name: string; email: string };
}

const actionColors: Record<string, string> = {
    DOCUMENT_UPLOAD: '#10b981', DOCUMENT_DELETE: '#ef4444', DOCUMENT_VIEW: '#6366f1',
    PERMISSION_GRANT: '#f59e0b', PERMISSION_REVOKE: '#ec4899', USER_LOGIN: '#14b8a6',
    USER_REGISTER: '#8b5cf6', DOCUMENT_VERSION_CREATE: '#3b82f6', DOCUMENT_VERSION_RESTORE: '#f97316',
};

export default function AuditLogsPage() {
    const [logs, setLogs] = useState<AuditLog[]>([]);
    const [loading, setLoading] = useState(true);
    const [total, setTotal] = useState(0);
    const [page, setPage] = useState(1);
    const [filter, setFilter] = useState('');
    const { user } = useAuth();
    const router = useRouter();

    useEffect(() => {
        if (user && user.role !== 'ADMIN') router.replace('/dashboard');
    }, [user, router]);

    const load = async () => {
        setLoading(true);
        const res = await auditApi.logs({ page, ...(filter && { action: filter }) });
        if (res.ok) {
            const data = await res.json();
            setLogs(data.logs);
            setTotal(data.total);
        }
        setLoading(false);
    };

    useEffect(() => { load(); }, [page, filter]);

    return (
        <div className="app-layout">
            <Sidebar />
            <main className="main-content animate-fade-in">
                <div style={{ marginBottom: 32 }}>
                    <h1 style={{ fontSize: 28, fontWeight: 800, marginBottom: 4 }}>Audit Logs</h1>
                    <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>{total} total events · admin view</p>
                </div>

                {/* Filter */}
                <div style={{ marginBottom: 20 }}>
                    <select className="input" value={filter} onChange={e => { setFilter(e.target.value); setPage(1); }}
                        style={{ maxWidth: 280 }}>
                        <option value="">All actions</option>
                        {Object.keys(actionColors).map(k => <option key={k} value={k}>{k}</option>)}
                    </select>
                </div>

                <div className="glass" style={{ padding: 0, overflow: 'hidden' }}>
                    <table className="table">
                        <thead>
                            <tr>
                                <th>Action</th>
                                <th>User</th>
                                <th>Resource</th>
                                <th>IP Address</th>
                                <th>Time</th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                <tr><td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '32px' }}>Loading...</td></tr>
                            ) : logs.length === 0 ? (
                                <tr><td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '32px' }}>No logs found</td></tr>
                            ) : logs.map((log: AuditLog) => (
                                <tr key={log.id}>
                                    <td>
                                        <span className="badge" style={{
                                            background: `${actionColors[log.action] || '#6366f1'}20`,
                                            color: actionColors[log.action] || '#6366f1',
                                            fontSize: 11
                                        }}>{log.action}</span>
                                    </td>
                                    <td style={{ fontSize: 13 }}>{log.user?.name || <span style={{ color: 'var(--text-muted)' }}>Anonymous</span>}</td>
                                    <td style={{ fontSize: 13 }}>
                                        <span style={{ color: 'var(--text-muted)' }}>{log.resourceType}</span>
                                        {log.resourceId && <span style={{ color: 'var(--accent)', marginLeft: 6 }}>#{log.resourceId.slice(0, 8)}</span>}
                                    </td>
                                    <td style={{ fontSize: 13, color: 'var(--text-muted)', fontFamily: 'monospace' }}>{log.ipAddress || '—'}</td>
                                    <td style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                                        {new Date(log.createdAt).toLocaleString()}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                {/* Pagination */}
                {total > 50 && (
                    <div style={{ display: 'flex', gap: 8, justifyContent: 'center', marginTop: 20 }}>
                        <button className="btn btn-ghost btn-sm" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>← Prev</button>
                        <span style={{ padding: '6px 14px', fontSize: 14, color: 'var(--text-muted)' }}>Page {page}</span>
                        <button className="btn btn-ghost btn-sm" onClick={() => setPage(p => p + 1)} disabled={page * 50 >= total}>Next →</button>
                    </div>
                )}
            </main>
        </div>
    );
}
