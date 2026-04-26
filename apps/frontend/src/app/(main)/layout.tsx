import { RequireAuth } from '@/components/RequireAuth';

export default function MainLayout({ children }: { children: React.ReactNode }) {
  return <RequireAuth>{children}</RequireAuth>;
}
