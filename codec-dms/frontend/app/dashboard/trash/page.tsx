'use client';

import { useEffect, useState } from 'react';
import Sidebar from '@/components/layout/Sidebar';
import { documentsApi } from '@/lib/api';

interface Tag { id: string; name: string; color: string; }
interface Document {
    id: string; name: string; mimeType: string; size: number;
    deletedAt: string; createdAt: string;
    owner: { name: string; avatarColor: string };
    tags: { tag: Tag }[];
    _count: { versions: number };
}

const fileIcon = (mime: string) => {
    if (mime.includes('pdf')) return { icon: '📄', bg: 'rgba(239,68,68,0.15)', color: '#f87171' };
    if (mime.includes('word') || mime.includes('document')) return { icon: '📝', bg: 'rgba(59,130,246,0.15)', color: '#60a5fa' };
    if (mime.includes('sheet') || mime.includes('excel') || mime.includes('csv')) return { icon: '📊', bg: 'rgba(16,185,129,0.15)', color: '#34d399' };
    if (mime.includes('image')) return { icon: '🖼️', bg: 'rgba(245,158,11,0.15)', color: '#fbbf24' };
    if (mime.includes('zip') || mime.includes('rar')) return { icon: '📦', bg: 'rgba(139,92,246,0.15)', color: '#a78bfa' };
    if (mime.includes('video')) return { icon: '🎬', bg: 'rgba(236,72,153,0.15)', color: '#f472b6' };
    return { icon: '📁', bg: 'rgba(99,102,241,0.15)', color: '#818cf8' };
};

const formatSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const timeAgo = (dateStr: string) => {
    if (!dateStr) return '';
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'just now';
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    return `${Math.floor(hrs / 24)}d ago`;
};

export default function TrashPage() {
    const [documents, setDocuments] = useState<Document[]>([]);
    const [loading, setLoading] = useState(true);
    const [toast, setToast] = useState<{ message: string; type: string } | null>(null);

    const showToast = (message: string, type = 'success') => {
        setToast({ message, type });
        setTimeout(() => setToast(null), 3000);
    };

    const loadTrash = async () => {
        setLoading(true);
        try {
            const res = await documentsApi.listTrash();
            if (res.ok) {
                const data = await res.json();
                setDocuments(data.documents);
            }
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { loadTrash(); }, []);

    const handleRestore = async (docId: string, docName: string) => {
        try {
            const res = await documentsApi.restore(docId);
            if (res.ok) {
                showToast(`"${docName}" restored`);
                await loadTrash();
            } else {
                const err = await res.json();
                showToast(err.error || 'Failed to restore', 'error');
            }
        } catch {
            showToast('Failed to restore', 'error');
        }
    };

    const handlePermanentDelete = async (docId: string, docName: string) => {
        if (!confirm(`Permanently delete "${docName}"? This cannot be undone.`)) return;
        try {
            const res = await documentsApi.permanentDelete(docId);
            if (res.ok) {
                showToast(`"${docName}" permanently deleted`);
                await loadTrash();
            } else {
                const err = await res.json();
                showToast(err.error || 'Failed to delete', 'error');
            }
        } catch {
            showToast('Failed to delete', 'error');
        }
    };

    return (
        <div className="app-layout">
            <Sidebar />
            <main className="main-content">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 32 }}>
                    <div>
                        <h1 style={{ fontSize: 28, fontWeight: 800, marginBottom: 4 }}>Trash</h1>
                        <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>
                            {documents.length} deleted document{documents.length !== 1 ? 's' : ''} · Items are kept for 30 days
                        </p>
                    </div>
                </div>

                {loading ? (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
                        {[1, 2, 3].map(i => (
                            <div key={i} className="skeleton" style={{ height: 160 }} />
                        ))}
                    </div>
                ) : documents.length === 0 ? (
                    <div className="glass" style={{ padding: 60, textAlign: 'center' }}>
                        <div style={{ fontSize: 48, marginBottom: 16 }}>🗑️</div>
                        <div style={{ fontSize: 16, fontWeight: 600, marginBottom: 8, color: 'var(--text-primary)' }}>Trash is empty</div>
                        <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>Deleted documents will appear here for 30 days before being permanently removed.</p>
                    </div>
                ) : (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
                        {documents.map((doc: Document) => {
                            const { icon, bg, color } = fileIcon(doc.mimeType);
                            return (
                                <div key={doc.id} className="glass" style={{ padding: 20, opacity: 0.85 }}>
                                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14, marginBottom: 12 }}>
                                        <div className="file-icon" style={{ background: bg, color }}>{icon}</div>
                                        <div style={{ flex: 1, minWidth: 0 }}>
                                            <div style={{ fontWeight: 600, fontSize: 14, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginBottom: 4 }}>{doc.name}</div>
                                            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{formatSize(Number(doc.size))}</div>
                                        </div>
                                    </div>

                                    {/* Tags */}
                                    {doc.tags.length > 0 && (
                                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginBottom: 12 }}>
                                            {doc.tags.slice(0, 3).map(({ tag }) => (
                                                <span key={tag.id} className="tag" style={{ background: `${tag.color}20`, color: tag.color }}>
                                                    {tag.name}
                                                </span>
                                            ))}
                                        </div>
                                    )}

                                    <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 14 }}>
                                        Deleted {timeAgo(doc.deletedAt)}
                                    </div>

                                    {/* Actions */}
                                    <div style={{ display: 'flex', gap: 8 }}>
                                        <button
                                            className="btn btn-sm"
                                            onClick={() => handleRestore(doc.id, doc.name)}
                                            style={{ flex: 1, background: 'rgba(16,185,129,0.15)', color: '#34d399', border: 'none', fontWeight: 600 }}
                                        >
                                            ↩ Restore
                                        </button>
                                        <button
                                            className="btn btn-sm"
                                            onClick={() => handlePermanentDelete(doc.id, doc.name)}
                                            style={{ flex: 1, background: 'rgba(239,68,68,0.15)', color: '#f87171', border: 'none', fontWeight: 600 }}
                                        >
                                            ✕ Delete Forever
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}

                {toast && (
                    <div className="toast-container">
                        <div className={`toast toast-${toast.type}`}>{toast.message}</div>
                    </div>
                )}
            </main>
        </div>
    );
}
