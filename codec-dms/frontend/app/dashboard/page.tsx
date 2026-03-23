'use client';

import { useEffect, useState, useRef } from 'react';
import Link from 'next/link';
import { documentsApi, tagsApi } from '@/lib/api';

interface Tag { id: string; name: string; color: string; }
interface Document {
    id: string; name: string; mimeType: string; size: number;
    createdAt: string; updatedAt: string;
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
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'just now';
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    return `${Math.floor(hrs / 24)}d ago`;
};

export default function DashboardPage() {
    const [documents, setDocuments] = useState<Document[]>([]);
    const [loading, setLoading] = useState(true);
    const [total, setTotal] = useState(0);
    const [showUpload, setShowUpload] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [searchQ, setSearchQ] = useState('');
    const [tags, setTags] = useState<Tag[]>([]);
    const [dragActive, setDragActive] = useState(false);
    const fileRef = useRef<HTMLInputElement>(null);
    const [toast, setToast] = useState<{ message: string; type: string } | null>(null);

    const showToast = (message: string, type = 'success') => {
        setToast({ message, type });
        setTimeout(() => setToast(null), 3000);
    };

    const loadDocuments = async () => {
        setLoading(true);
        try {
            const res = await documentsApi.list();
            if (res.ok) {
                const data = await res.json();
                setDocuments(data.documents);
                setTotal(data.total);
            }
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadDocuments();
        tagsApi.list().then(async r => {
            if (r.ok) {
                const d = await r.json();
                setTags(d.tags);
            }
        });

        // Global drag events
        const handleGlobalDrag = (e: DragEvent) => {
            e.preventDefault();
            if (e.type === 'dragover') setShowUpload(true);
        };
        window.addEventListener('dragover', handleGlobalDrag);
        return () => window.removeEventListener('dragover', handleGlobalDrag);
    }, []);

    const filteredDocs = documents.filter((d: Document) =>
        !searchQ || d.name.toLowerCase().includes(searchQ.toLowerCase())
    );

    const handleUpload = async (file: File) => {
        setUploading(true);
        setUploadProgress(10);
        const formData = new FormData();
        formData.append('file', file);
        formData.append('name', file.name);
        try {
            setUploadProgress(50);
            const res = await documentsApi.upload(formData);
            setUploadProgress(100);
            if (res.ok) {
                showToast(`"${file.name}" uploaded successfully!`);
                setShowUpload(false);
                await loadDocuments();
            } else {
                let errorMessage = 'Upload failed';
                try {
                    const err = await res.json();
                    errorMessage = err.error || errorMessage;
                } catch {
                    // Not JSON
                }
                showToast(errorMessage, 'error');
            }
        } catch {
            showToast('Upload failed', 'error');
        } finally {
            setUploading(false);
            setUploadProgress(0);
        }
    };

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        setDragActive(false);
        const file = e.dataTransfer.files[0];
        if (file) handleUpload(file);
    };

    const handleDelete = async (e: React.MouseEvent, docId: string, docName: string) => {
        e.preventDefault();
        e.stopPropagation();
        if (!confirm(`Move "${docName}" to trash?`)) return;
        try {
            const res = await documentsApi.delete(docId);
            if (res.ok) {
                showToast(`"${docName}" moved to trash`);
                await loadDocuments();
            } else {
                const err = await res.json();
                showToast(err.error || 'Failed to delete', 'error');
            }
        } catch {
            showToast('Failed to delete', 'error');
        }
    };

    return (
        <div>
            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 32 }}>
                <div>
                    <h1 style={{ fontSize: 28, fontWeight: 800, marginBottom: 4 }}>My Documents</h1>
                    <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>{total} document{total !== 1 ? 's' : ''} in your workspace</p>
                </div>
                <button className="btn btn-primary" onClick={() => setShowUpload(true)}>
                    📂 Upload File
                </button>
            </div>

            {/* Stats */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginBottom: 32 }}>
                {[
                    { label: 'Total Documents', value: total, icon: '📄', color: '#6366f1' },
                    { label: 'Shared With Me', value: documents.filter((d: Document) => true).length, icon: '👥', color: '#8b5cf6' },
                    { label: 'Tags Used', value: tags.length, icon: '🏷️', color: '#14b8a6' },
                ].map(({ label, value, icon, color }) => (
                    <div key={label} className="glass" style={{ padding: '20px 24px', display: 'flex', alignItems: 'center', gap: 16 }}>
                        <div style={{ width: 48, height: 48, borderRadius: 12, background: `${color}22`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22 }}>{icon}</div>
                        <div>
                            <div style={{ fontSize: 26, fontWeight: 800 }}>{value}</div>
                            <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>{label}</div>
                        </div>
                    </div>
                ))}
            </div>

            {/* Search */}
            <div style={{ marginBottom: 24 }}>
                <input className="input" placeholder="🔍  Search documents..." value={searchQ}
                    onChange={e => setSearchQ(e.target.value)}
                    style={{ maxWidth: 480 }} />
            </div>

            {/* Document grid */}
            {loading ? (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
                    {[1, 2, 3, 4, 5, 6].map(i => (
                        <div key={i} className="skeleton" style={{ height: 140 }} />
                    ))}
                </div>
            ) : filteredDocs.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '80px 0', color: 'var(--text-muted)' }}>
                    <div style={{ fontSize: 48, marginBottom: 16 }}>📂</div>
                    <div style={{ fontSize: 16, fontWeight: 600, marginBottom: 8 }}>No documents yet</div>
                    <div style={{ fontSize: 14, marginBottom: 24 }}>Upload your first file to get started</div>
                    <button className="btn btn-primary" onClick={() => setShowUpload(true)}>
                        📂 Upload File
                    </button>
                </div>
            ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
                    {filteredDocs.map((doc: Document) => {
                        const { icon, bg, color } = fileIcon(doc.mimeType);
                        return (
                            <div key={doc.id} style={{ position: 'relative' }}>
                                <Link href={`/documents/${doc.id}`} style={{ textDecoration: 'none' }}>
                                    <div className="glass" style={{ padding: 20, cursor: 'pointer' }}>
                                        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14, marginBottom: 12 }}>
                                            <div className="file-icon" style={{ background: bg, color }}>{icon}</div>
                                            <div style={{ flex: 1, minWidth: 0 }}>
                                                <div style={{ fontWeight: 600, fontSize: 14, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginBottom: 4, paddingRight: 28 }}>{doc.name}</div>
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

                                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 12, color: 'var(--text-muted)' }}>
                                            <span>v{doc._count.versions} · {timeAgo(doc.updatedAt)}</span>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                                <div className="avatar" style={{ background: doc.owner.avatarColor, width: 22, height: 22, fontSize: 10 }}>
                                                    {doc.owner.name.charAt(0)}
                                                </div>
                                                <span>{doc.owner.name.split(' ')[0]}</span>
                                            </div>
                                        </div>
                                    </div>
                                </Link>
                                <button
                                    onClick={(e) => handleDelete(e, doc.id, doc.name)}
                                    title="Move to trash"
                                    style={{
                                        position: 'absolute', top: 14, right: 14, zIndex: 10,
                                        background: 'none', border: 'none', cursor: 'pointer', padding: 4,
                                        fontSize: 16, opacity: 0.5, transition: 'opacity 0.2s',
                                        color: 'var(--text-secondary)',
                                    }}
                                    onMouseEnter={e => (e.currentTarget.style.opacity = '1')}
                                    onMouseLeave={e => (e.currentTarget.style.opacity = '0.5')}
                                >🗑️</button>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* Upload Modal */}
            {showUpload && (
                <div className="modal-overlay" onClick={() => !uploading && setShowUpload(false)}>
                    <div className="modal" onClick={e => e.stopPropagation()}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
                            <h2 style={{ fontSize: 20, fontWeight: 700 }}>Upload Document</h2>
                            {!uploading && <button className="btn btn-ghost btn-icon" onClick={() => setShowUpload(false)}>✕</button>}
                        </div>

                        {uploading ? (
                            <div style={{ textAlign: 'center', padding: '32px 0' }}>
                                <div style={{ fontSize: 40, marginBottom: 16 }}>⬆️</div>
                                <div style={{ fontWeight: 600, marginBottom: 16 }}>Encrypting & uploading...</div>
                                <div className="progress-bar" style={{ marginBottom: 8 }}>
                                    <div className="progress-fill" style={{ width: `${uploadProgress}%` }} />
                                </div>
                                <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>{uploadProgress}%</div>
                            </div>
                        ) : (
                            <>
                                <div
                                    className={`dropzone ${dragActive ? 'active' : ''}`}
                                    onDragOver={e => { e.preventDefault(); setDragActive(true); }}
                                    onDragLeave={() => setDragActive(false)}
                                    onDrop={handleDrop}
                                    onClick={() => fileRef.current?.click()}
                                >
                                    <div style={{ fontSize: 40, marginBottom: 12 }}>📁</div>
                                    <div style={{ fontWeight: 600, marginBottom: 8 }}>Drag & drop your file here</div>
                                    <div style={{ color: 'var(--text-muted)', fontSize: 14 }}>or click to browse · up to 100MB</div>
                                </div>
                                <input ref={fileRef} type="file" style={{ display: 'none' }}
                                    onChange={e => { const f = e.target.files?.[0]; if (f) handleUpload(f); }} />
                            </>
                        )}
                    </div>
                </div>
            )}

            {/* Toast */}
            {toast && (
                <div className="toast-container">
                    <div className={`toast toast-${toast.type}`}>{toast.message}</div>
                </div>
            )}
        </div>
    );
}
