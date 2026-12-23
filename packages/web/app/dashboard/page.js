'use client';

import { useRouter } from 'next/navigation';

export default function DashboardPage() {
  const router = useRouter();

  // Redireciona para a página inicial (atendimento)
  useEffect(() => {
    router.push('/dashboard/atendimento');
  }, [router]);

  return null;
}