'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { documentsApi, versionsApi, permissionsApi } from '@/lib/api';
import Sidebar from '@/components/layout/Sidebar';
import { io, Socket } from 'socket.io-client';

interface Version { id: string; versionNumber: number; size: number; changeNote: string; createdAt: string; createdBy: { name: string; avatarColor: string }; }
interface Permission { id: string; role: string; user: { id: string; name: string; email: string; avatarColor: string }; }
interface Document { id: string; name: string; mimeType: string; size: number; description: string; createdAt: string; owner: { name: string; avatarColor: string }; tags: { tag: { name: string; color: string } }[]; versions: Version[]; permissions: Permission[]; }

const formatSize = (bytes: number) => {
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

interface ActiveUser { userId: string; name: string; color: string; }

export default function DocumentPage() {
    const { id } = useParams() as { id: string };
    const [doc, setDoc] = useState<Document | null>(null);
    const [presignedUrl, setPresignedUrl] = useState('');
    const [loading, setLoading] = useState(true);
    const [activeUsers, setActiveUsers] = useState<ActiveUser[]>([]);
    const [showPermissions, setShowPermissions] = useState(false);
    const [shareEmail, setShareEmail] = useState('');
    const [shareRole, setShareRole] = useState('VIEWER');
    const [shareLoading, setShareLoading] = useState(false);
    const [shareError, setShareError] = useState('');
    const [tab, setTab] = useState<'preview' | 'versions' | 'permissions'>('preview');
    const [toast, setToast] = useState<{ message: string; type: string } | null>(null);
    const router = useRouter();

    const showToast = (message: string, type = 'success') => {
        setToast({ message, type });
        setTimeout(() => setToast(null), 3000);
    };

    useEffect(() => {
        const load = async () => {
            const res = await documentsApi.get(id);
            if (res.ok) {
                const data = await res.json();
                setDoc(data.document);
                setPresignedUrl(data.presignedUrl);
            }
            setLoading(false);
        };
        load();
    }, [id]);

    // Real-time collaboration socket
    useEffect(() => {
        const token = typeof window !== 'undefined' ? localStorage.getItem('accessToken') : null;
        if (!token) return;
        const socket: Socket = io(process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:5000', {
            auth: { token },
        });
        socket.emit('join-document', id);
        socket.on('user-joined', (user: ActiveUser) => setActiveUsers(prev => [...prev.filter((u: ActiveUser) => u.userId !== user.userId), user]));
        socket.on('user-left', ({ userId }: { userId: string }) => setActiveUsers(prev => prev.filter((u: ActiveUser) => u.userId !== userId)));
        socket.on('room-users', (users: ActiveUser[]) => setActiveUsers(users));
        return () => { socket.emit('leave-document', id); socket.disconnect(); };
    }, [id]);

    const handleRestoreVersion = async (versionId: string, versionNum: number) => {
        const res = await versionsApi.restore(id, versionId);
        if (res.ok) {
            showToast(`Restored to version ${versionNum}`);
            const docRes = await documentsApi.get(id);
            if (docRes.ok) { const data = await docRes.json(); setDoc(data.document); setPresignedUrl(data.presignedUrl); }
        }
    };

    const handleShare = async (e: any) => {
        e.preventDefault();
        setShareLoading(true);
        setShareError('');
        const res = await permissionsApi.share(id, { email: shareEmail, role: shareRole });
        if (res.ok) {
            showToast(`Shared with ${shareEmail}`);
            setShareEmail('');
            const docRes = await documentsApi.get(id);
            if (docRes.ok) { const data = await docRes.json(); setDoc(data.document); }
        } else {
            const err = await res.json();
            setShareError(err.error);
        }
        setShareLoading(false);
    };

    const handleRevoke = async (userId: string, userName: string) => {
        const res = await permissionsApi.revoke(id, userId);
        if (res.ok) { showToast(`Revoked access for ${userName}`, 'info'); const docRes = await documentsApi.get(id); if (docRes.ok) { const data = await docRes.json(); setDoc(data.document); } }
    };

    const handleDelete = async () => {
        if (!doc) return;
        if (!confirm(`Move "${doc.name}" to trash?`)) return;
        const res = await documentsApi.delete(id);
        if (res.ok) {
            router.push('/dashboard');
        } else {
            const err = await res.json();
            showToast(err.error || 'Failed to delete', 'error');
        }
    };

    if (loading) return (
        <div className="app-layout">
            <Sidebar />
            <main className="main-content" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <div className="animate-pulse" style={{ color: 'var(--text-muted)' }}>Loading document...</div>
            </main>
        </div>
    );

    if (!doc) return (
        <div className="app-layout">
            <Sidebar />
            <main className="main-content" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: 48, marginBottom: 16 }}>🔒</div>
                    <div style={{ fontWeight: 600 }}>Document not found</div>
                    <button className="btn btn-ghost" style={{ marginTop: 16 }} onClick={() => router.back()}>Go back</button>
                </div>
            </main>
        </div>
    );

    return (
        <div className="app-layout">
            <Sidebar />
            <main className="main-content animate-fade-in">
                {/* Header */}
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 28 }}>
                    <div>
                        <button className="btn btn-ghost btn-sm" onClick={() => router.back()} style={{ marginBottom: 12 }}>← Back</button>
                        <h1 style={{ fontSize: 26, fontWeight: 800, marginBottom: 6 }}>{doc.name}</h1>
                        {doc.description && <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>{doc.description}</p>}
                        {/* Tags */}
                        {doc.tags.length > 0 && (
                            <div style={{ display: 'flex', gap: 6, marginTop: 10, flexWrap: 'wrap' }}>
                                {doc.tags.map(({ tag }: { tag: { name: string; color: string } }) => (
                                    <span key={tag.name} className="tag" style={{ background: `${tag.color}20`, color: tag.color }}>{tag.name}</span>
                                ))}
                            </div>
                        )}
                    </div>
                    {/* Active users + actions */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        {activeUsers.length > 0 && (
                            <div className="collab-bar" title={`${activeUsers.length} user(s) viewing`}>
                                {activeUsers.slice(0, 5).map((u: ActiveUser) => (
                                    <div key={u.userId} className="avatar" style={{ background: u.color }} title={u.name}>
                                        {u.name.charAt(0).toUpperCase()}
                                    </div>
                                ))}
                            </div>
                        )}
                        {presignedUrl && (
                            <a href={presignedUrl} download className="btn btn-ghost btn-sm">⬇️ Download</a>
                        )}
                        <button className="btn btn-primary btn-sm" onClick={() => setShowPermissions(true)}>👥 Share</button>
                        <button className="btn btn-sm" onClick={handleDelete} style={{ background: 'rgba(239,68,68,0.15)', color: '#f87171', border: 'none' }}>🗑️ Delete</button>
                    </div>
                </div>

                {/* Tabs */}
                <div style={{ display: 'flex', gap: 4, marginBottom: 24, background: 'var(--bg-card)', borderRadius: 12, padding: 4, width: 'fit-content', border: '1px solid var(--border)' }}>
                    {(['preview', 'versions', 'permissions'] as const).map(t => (
                        <button key={t} onClick={() => setTab(t)} style={{
                            padding: '8px 20px', borderRadius: 8, border: 'none', cursor: 'pointer',
                            fontFamily: 'Inter, sans-serif', fontWeight: 600, fontSize: 14,
                            background: tab === t ? 'linear-gradient(135deg, var(--accent), var(--purple))' : 'transparent',
                            color: tab === t ? 'white' : 'var(--text-secondary)',
                            transition: 'all 0.2s'
                        }}>
                            {t === 'preview' ? '👁️ Preview' : t === 'versions' ? '📚 Versions' : '🔐 Access'}
                        </button>
                    ))}
                </div>

                {/* Preview tab */}
                {tab === 'preview' && (
                    <div className="glass" style={{ padding: 0, overflow: 'hidden', borderRadius: 16 }}>
                        {doc.mimeType.includes('pdf') && presignedUrl ? (
                            <iframe src={presignedUrl} style={{ width: '100%', height: '70vh', border: 'none' }} />
                        ) : doc.mimeType.includes('image') && presignedUrl ? (
                            <div style={{ padding: 32, textAlign: 'center' }}>
                                <img src={presignedUrl} alt={doc.name} style={{ maxWidth: '100%', maxHeight: '60vh', borderRadius: 8 }} />
                            </div>
                        ) : (
                            <div style={{ padding: 48, textAlign: 'center', color: 'var(--text-muted)' }}>
                                <div style={{ fontSize: 64, marginBottom: 16 }}>📄</div>
                                <div style={{ fontSize: 16, fontWeight: 600, marginBottom: 8 }}>{doc.name}</div>
                                <div style={{ fontSize: 14, marginBottom: 24 }}>{formatSize(Number(doc.size))} · {doc.mimeType}</div>
                                {presignedUrl && <a href={presignedUrl} download className="btn btn-primary" style={{ textDecoration: 'none' }}>⬇️ Download to view</a>}
                            </div>
                        )}
                    </div>
                )}

                {/* Versions tab */}
                {tab === 'versions' && (
                    <div className="glass" style={{ padding: 24 }}>
                        <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 20 }}>Version History</h3>
                        {doc.versions.length === 0 ? <div style={{ color: 'var(--text-muted)', fontSize: 14 }}>No versions</div> : (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                                {doc.versions.map((v: Version, idx: number) => (
                                    <div key={v.id} style={{
                                        display: 'flex', alignItems: 'center', gap: 16, padding: '14px 16px',
                                        background: 'var(--bg-card)', borderRadius: 12,
                                        border: idx === 0 ? '1px solid var(--accent)' : '1px solid var(--border)'
                                    }}>
                                        <div style={{
                                            width: 36, height: 36, borderRadius: 8, background: idx === 0 ? 'rgba(99,102,241,0.2)' : 'var(--bg-card)',
                                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                                            fontWeight: 700, fontSize: 13, color: idx === 0 ? 'var(--accent)' : 'var(--text-secondary)'
                                        }}>v{v.versionNumber}</div>
                                        <div style={{ flex: 1 }}>
                                            <div style={{ fontSize: 14, fontWeight: 600 }}>{v.changeNote || 'No change note'}</div>
                                            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                                                {formatSize(Number(v.size))} · by {v.createdBy.name} · {new Date(v.createdAt).toLocaleDateString()}
                                            </div>
                                        </div>
                                        {idx === 0 ? (
                                            <span className="badge" style={{ background: 'rgba(99,102,241,0.15)', color: 'var(--accent)' }}>Current</span>
                                        ) : (
                                            <button className="btn btn-ghost btn-sm" onClick={() => handleRestoreVersion(v.id, v.versionNumber)}>
                                                ↩ Restore
                                            </button>
                                        )}
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {/* Permissions tab */}
                {tab === 'permissions' && (
                    <div className="glass" style={{ padding: 24 }}>
                        <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 20 }}>Access & Permissions</h3>
                        {/* Owner */}
                        <div style={{ marginBottom: 20 }}>
                            <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 10 }}>Owner</div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 16px', background: 'var(--bg-card)', borderRadius: 12 }}>
                                <div className="avatar" style={{ background: doc.owner.avatarColor }}>{doc.owner.name.charAt(0)}</div>
                                <div>{doc.owner.name}</div>
                                <span className="badge" style={{ marginLeft: 'auto', background: 'rgba(16,185,129,0.15)', color: '#34d399' }}>Owner</span>
                            </div>
                        </div>
                        {/* Shared users */}
                        {doc.permissions.length > 0 && (
                            <div style={{ marginBottom: 20 }}>
                                <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 10 }}>Shared With</div>
                                {doc.permissions.map((p: Permission) => (
                                    <div key={p.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 16px', background: 'var(--bg-card)', borderRadius: 12, marginBottom: 8 }}>
                                        <div className="avatar" style={{ background: p.user.avatarColor }}>{p.user.name.charAt(0)}</div>
                                        <div style={{ flex: 1 }}>
                                            <div style={{ fontSize: 14, fontWeight: 600 }}>{p.user.name}</div>
                                            {p.user.email && <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{p.user.email}</div>}
                                        </div>
                                        <span className="badge" style={{ background: 'rgba(99,102,241,0.15)', color: 'var(--accent)' }}>{p.role}</span>
                                        <button className="btn btn-danger btn-sm" onClick={() => handleRevoke(p.user.id, p.user.name)}>Revoke</button>
                                    </div>
                                ))}
                            </div>
                        )}
                        {/* Share form */}
                        <div style={{ borderTop: '1px solid var(--border)', paddingTop: 20 }}>
                            <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 14 }}>Invite someone</div>
                            <form onSubmit={handleShare} style={{ display: 'flex', gap: 10 }}>
                                <input className="input" type="email" placeholder="colleague@example.com" value={shareEmail}
                                    onChange={e => setShareEmail(e.target.value)} required style={{ flex: 1 }} />
                                <select className="input" value={shareRole} onChange={e => setShareRole(e.target.value)} style={{ width: 120 }}>
                                    <option value="VIEWER">Viewer</option>
                                    <option value="EDITOR">Editor</option>
                                    <option value="ADMIN">Admin</option>
                                </select>
                                <button className="btn btn-primary" type="submit" disabled={shareLoading}>
                                    {shareLoading ? '...' : 'Share'}
                                </button>
                            </form>
                            {shareError && <div style={{ color: '#f87171', fontSize: 13, marginTop: 8 }}>{shareError}</div>}
                        </div>
                    </div>
                )}

                {toast && (
                    <div className="toast-container">
                        <div className={`toast toast-${(toast as any).type}`}>{toast.message}</div>
                    </div>
                )}
            </main>
        </div>
    );
}
