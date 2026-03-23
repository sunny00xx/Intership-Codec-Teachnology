'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';

const navItems = [
    { href: '/dashboard', icon: '🏠', label: 'Dashboard' },
    { href: '/dashboard/search', icon: '🔍', label: 'Search' },
    { href: '/dashboard/shared', icon: '👥', label: 'Shared with me' },
    { href: '/dashboard/tags', icon: '🏷️', label: 'Tags' },
    { href: '/dashboard/trash', icon: '🗑️', label: 'Trash' },
];

const adminItems = [
    { href: '/admin/audit-logs', icon: '📋', label: 'Audit Logs' },
];

export default function Sidebar() {
    const pathname = usePathname();
    const { user, logout } = useAuth();
    const router = useRouter();

    const handleLogout = async () => {
        await logout();
        router.replace('/login');
    };

    return (
        <aside className="sidebar">
            {/* Logo */}
            <div style={{ padding: '28px 24px 20px', borderBottom: '1px solid var(--border)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div style={{
                        width: 40, height: 40, borderRadius: 12,
                        background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: 18, boxShadow: '0 0 15px rgba(99,102,241,0.3)'
                    }}>📄</div>
                    <div>
                        <div style={{ fontWeight: 800, fontSize: 16, letterSpacing: '-0.02em' }} className="gradient-text">DMS</div>
                        <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Cloud-Based Document Management System</div>
                    </div>
                </div>
            </div>

            {/* Nav */}
            <nav style={{ flex: 1, padding: '16px 12px', overflowY: 'auto' }}>
                <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', paddingLeft: 12, marginBottom: 8 }}>
                    Workspace
                </div>
                {navItems.map(({ href, icon, label }) => {
                    const active = pathname === href;
                    return (
                        <Link key={href} href={href} style={{
                            display: 'flex', alignItems: 'center', gap: 10,
                            padding: '10px 12px', borderRadius: 10,
                            fontSize: 14, fontWeight: active ? 600 : 400,
                            color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
                            background: active ? 'var(--bg-card)' : 'transparent',
                            borderLeft: active ? '2px solid var(--accent)' : '2px solid transparent',
                            marginBottom: 2, transition: 'all 0.2s', textDecoration: 'none'
                        }}>
                            <span>{icon}</span>
                            {label}
                        </Link>
                    );
                })}

                {user?.role === 'ADMIN' && (
                    <>
                        <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', paddingLeft: 12, margin: '20px 0 8px' }}>
                            Admin
                        </div>
                        {adminItems.map(({ href, icon, label }) => {
                            const active = pathname === href;
                            return (
                                <Link key={href} href={href} style={{
                                    display: 'flex', alignItems: 'center', gap: 10,
                                    padding: '10px 12px', borderRadius: 10,
                                    fontSize: 14, fontWeight: active ? 600 : 400,
                                    color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
                                    background: active ? 'var(--bg-card)' : 'transparent',
                                    borderLeft: active ? '2px solid var(--purple)' : '2px solid transparent',
                                    marginBottom: 2, transition: 'all 0.2s', textDecoration: 'none'
                                }}>
                                    <span>{icon}</span>
                                    {label}
                                </Link>
                            );
                        })}
                    </>
                )}
            </nav>

            {/* User */}
            {user && (
                <div style={{ padding: '16px', borderTop: '1px solid var(--border)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                        <div className="avatar" style={{ background: user.avatarColor, width: 36, height: 36, fontSize: 14 }}>
                            {user.name.charAt(0).toUpperCase()}
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontSize: 14, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{user.name}</div>
                            <div style={{ fontSize: 12, color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{user.email}</div>
                        </div>
                    </div>
                    <button onClick={handleLogout} className="btn btn-ghost btn-sm" style={{ width: '100%', justifyContent: 'center' }}>
                        Sign out
                    </button>
                </div>
            )}
        </aside>
    );
}
