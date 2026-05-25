'use client';

import { Loader2 } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

import { setCredentials } from '@/redux/slices/authSlice';
import { useAppDispatch } from '@/redux/hooks';

export default function OAuthCallbackPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const dispatch = useAppDispatch();
  const processed = useRef(false);

  useEffect(() => {
    if (processed.current) return;
    processed.current = true;

    const accessToken = searchParams.get('accessToken');
    const userId = searchParams.get('userId');
    const email = searchParams.get('email');
    const isVerified = searchParams.get('isVerified') === 'true';

    if (accessToken && userId && email) {
      dispatch(
        setCredentials({
          user: {
            id: userId,
            email,
            firstName: null,
            lastName: null,
            isVerified,
            createdAt: new Date().toISOString(),
          },
          accessToken,
        }),
      );
      router.push('/dashboard');
    } else {
      router.push('/login?error=oauth_failed');
    }
  }, [searchParams, dispatch, router]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-950">
      <Loader2 className="h-8 w-8 animate-spin text-zinc-200" />
    </div>
  );
}
