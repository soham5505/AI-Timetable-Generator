import { useState, type FormEvent } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { CalendarDays, Loader2 } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const destination = (location.state as { from?: string } | null)?.from ?? '/';

  if (user) return <Navigate to="/" replace />;

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError('');
    if (!email || !password) return setError('Enter your email address and password.');
    setLoading(true);
    try {
      await login(email, password);
      navigate(destination, { replace: true });
    } catch (err: any) {
      setError(err.response?.data?.message ?? 'Unable to sign in. Please try again.');
    } finally { setLoading(false); }
  }

  return <main className="min-h-screen bg-[#0f1115] grid place-items-center p-4 text-white">
    <form onSubmit={submit} className="w-full max-w-md rounded-2xl border border-[#2a2e37] bg-[#16181d] p-8 shadow-2xl">
      <div className="mb-8 flex items-center gap-3"><CalendarDays className="h-9 w-9 text-blue-400" /><div><h1 className="text-2xl font-bold">AI Timetable</h1><p className="text-sm text-gray-400">Administrator sign in</p></div></div>
      {error && <p role="alert" className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}
      <label className="mb-4 block text-sm">Email<input autoComplete="email" type="email" value={email} onChange={e => setEmail(e.target.value)} className="mt-1 w-full rounded-lg border border-[#343944] bg-[#0f1115] p-3 outline-none focus:border-blue-500" /></label>
      <label className="mb-6 block text-sm">Password<input autoComplete="current-password" type="password" value={password} onChange={e => setPassword(e.target.value)} className="mt-1 w-full rounded-lg border border-[#343944] bg-[#0f1115] p-3 outline-none focus:border-blue-500" /></label>
      <button disabled={loading} className="flex w-full justify-center rounded-lg bg-blue-600 p-3 font-semibold disabled:opacity-60">{loading ? <Loader2 className="animate-spin" /> : 'Sign in'}</button>
    </form>
  </main>;
}
