'use client';

import { Mail, Shield, User, Clock } from 'lucide-react';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useAppSelector } from '@/redux/hooks';

export default function DashboardPage() {
  const { user } = useAppSelector((state) => state.auth);

  if (!user) return null;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl md:text-4xl font-bold text-white">Dashboard</h1>
        <p className="text-gray-400 mt-1">Welcome back, {user.firstName || user.email}!</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-zinc-900 border-gray-800">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-400">Email</CardTitle>
            <Mail className="h-4 w-4 text-zinc-400" />
          </CardHeader>
          <CardContent>
            <p className="text-white text-sm truncate">{user.email}</p>
          </CardContent>
        </Card>

        <Card className="bg-zinc-900 border-gray-800">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-400">Status</CardTitle>
            <Shield className="h-4 w-4 text-zinc-400" />
          </CardHeader>
          <CardContent>
            <span
              className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                user.isVerified
                  ? 'bg-green-500/10 text-green-400'
                  : 'bg-yellow-500/10 text-yellow-400'
              }`}
            >
              {user.isVerified ? 'Verified' : 'Unverified'}
            </span>
          </CardContent>
        </Card>

        <Card className="bg-zinc-900 border-gray-800">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-400">Name</CardTitle>
            <User className="h-4 w-4 text-zinc-400" />
          </CardHeader>
          <CardContent>
            <p className="text-white text-sm">
              {user.firstName || '—'} {user.lastName || '—'}
            </p>
          </CardContent>
        </Card>

        <Card className="bg-zinc-900 border-gray-800">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-400">Joined</CardTitle>
            <Clock className="h-4 w-4 text-zinc-400" />
          </CardHeader>
          <CardContent>
            <p className="text-white text-sm">{new Date(user.createdAt).toLocaleDateString()}</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
