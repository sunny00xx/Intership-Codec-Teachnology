import { ReactNode } from 'react';
import Sidebar from '@/components/layout/Sidebar';

export default function DashboardLayout({ children }: { children: ReactNode }) {
    return (
        <div className="app-layout">
            <Sidebar />
            <main className="main-content animate-fade-in">
                {children}
            </main>
        </div>
    );
}
