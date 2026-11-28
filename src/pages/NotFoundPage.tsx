import { Compass } from 'lucide-react';
import { EmptyState } from '../components/ui/EmptyState';
import { Button } from '../components/ui/Button';
import { useRouter } from '../router/RouterProvider';

export function NotFoundPage({ pathname }: { pathname: string }) {
  const { navigate } = useRouter();

  return (
    <div className="py-10">
      <EmptyState
        icon={<Compass className="w-5 h-5" aria-hidden="true" />}
        kicker={`Route not found · ${pathname}`}
        title="We couldn't find that studio room"
        description="The address you opened doesn't match an active DuetBooth screen. Return to your workspace or the landing page."
        action={
          <Button variant="primary" onClick={() => navigate('/home')}>
            Go to Home
          </Button>
        }
        secondaryAction={
          <Button variant="secondary" onClick={() => navigate('/')}>
            Landing Page
          </Button>
        }
      />
    </div>
  );
}
