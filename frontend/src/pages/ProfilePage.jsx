import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  Flame,
  Loader2,
  Lock,
  LogOut,
  Save,
  Trophy,
  UserCircle,
} from 'lucide-react';
import { api } from '../api/client';
import ErrorBanner from '../components/ErrorBanner';
import Layout from '../components/Layout';
import { useAuth } from '../context/AuthContext';

const AVATAR_SWATCHES = ['#6366f1', '#8b5cf6', '#3b82f6', '#06b6d4', '#ec4899', '#10b981'];

export default function ProfilePage() {
  const { user, updateUserState, logout } = useAuth();
  const navigate = useNavigate();

  const [profile, setProfile] = useState({
    full_name: user?.full_name || '',
    grade_level: user?.grade_level || 'High School',
    preferred_language: user?.preferred_language || 'en',
    learning_goal: user?.learning_goal || '',
    avatar_color: user?.avatar_color || '#6366f1',
  });
  const [passwords, setPasswords] = useState({
    current_password: '',
    new_password: '',
    confirm_password: '',
  });

  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [profileMsg, setProfileMsg] = useState('');
  const [passwordMsg, setPasswordMsg] = useState('');
  const [error, setError] = useState('');

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setError('');
    setProfileMsg('');
    if (profile.full_name.trim().length < 2) {
      setError('Full name must be at least 2 characters.');
      return;
    }

    setSavingProfile(true);
    try {
      const updated = await api.updateProfile(profile);
      updateUserState(updated);
      setProfileMsg('Profile updated successfully!');
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setError('');
    setPasswordMsg('');

    if (passwords.new_password.length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }
    if (passwords.new_password !== passwords.confirm_password) {
      setError('New passwords do not match.');
      return;
    }

    setSavingPassword(true);
    try {
      await api.changePassword({
        current_password: passwords.current_password,
        new_password: passwords.new_password,
      });
      setPasswords({ current_password: '', new_password: '', confirm_password: '' });
      setPasswordMsg('Password updated successfully!');
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingPassword(false);
    }
  };

  const initials = (profile.full_name || 'S')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="flex items-center gap-2.5 text-2xl font-extrabold text-slate-900 dark:text-white">
              <UserCircle className="h-7 w-7 text-indigo-600 dark:text-violet-400" />
              Student Profile
            </h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Manage your learning preferences, profile details, and account security.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              logout();
              navigate('/');
            }}
            className="secondary-btn text-rose-600 hover:border-rose-300 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
          >
            <LogOut className="h-4 w-4" /> Log Out
          </button>
        </div>

        <ErrorBanner message={error} onDismiss={() => setError('')} />

        {/* Profile Overview Banner */}
        <div className="glass-card flex flex-col items-start justify-between gap-5 p-6 sm:flex-row sm:items-center">
          <div className="flex items-center gap-4">
            <div
              className="flex h-16 w-16 items-center justify-center rounded-2xl text-2xl font-extrabold text-white shadow-lg transition-colors"
              style={{ backgroundColor: profile.avatar_color }}
            >
              {initials}
            </div>
            <div>
              <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
                {user?.full_name}
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400">{user?.email}</p>
              <p className="mt-0.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                {user?.grade_level} • Joined{' '}
                {user?.created_at ? new Date(user.created_at).toLocaleDateString() : 'recently'}
              </p>
            </div>
          </div>

          <div className="flex gap-3">
            <div className="rounded-2xl bg-indigo-50 px-4 py-3 text-center dark:bg-indigo-500/15">
              <p className="flex items-center justify-center gap-1 text-lg font-extrabold text-indigo-700 dark:text-indigo-300">
                <Trophy className="h-4 w-4" /> {user?.total_points ?? 0}
              </p>
              <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                Total Points
              </p>
            </div>
            <div className="rounded-2xl bg-orange-50 px-4 py-3 text-center dark:bg-orange-500/15">
              <p className="flex items-center justify-center gap-1 text-lg font-extrabold text-orange-600 dark:text-orange-300">
                <Flame className="h-4 w-4" /> {user?.current_streak ?? 0}d
              </p>
              <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                Current Streak
              </p>
            </div>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Edit Profile Form */}
          <form onSubmit={handleSaveProfile} className="glass-card space-y-4 p-6 lg:col-span-7">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">
              Learning Preferences
            </h3>

            {profileMsg && (
              <div className="flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-xs font-bold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                <CheckCircle2 className="h-4 w-4" /> {profileMsg}
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Full Name
              </label>
              <input
                type="text"
                className="input-field"
                value={profile.full_name}
                onChange={(e) => setProfile((p) => ({ ...p, full_name: e.target.value }))}
                required
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Grade / Level
                </label>
                <select
                  className="input-field"
                  value={profile.grade_level}
                  onChange={(e) => setProfile((p) => ({ ...p, grade_level: e.target.value }))}
                >
                  <option value="Middle School">Middle School</option>
                  <option value="High School">High School</option>
                  <option value="College / Undergraduate">College / Undergraduate</option>
                  <option value="Self Learner">Self Learner</option>
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Preferred Language
                </label>
                <select
                  className="input-field"
                  value={profile.preferred_language}
                  onChange={(e) =>
                    setProfile((p) => ({ ...p, preferred_language: e.target.value }))
                  }
                >
                  <option value="en">English</option>
                  <option value="ta">தமிழ் (Tamil)</option>
                  <option value="both">Both (English & தமிழ்)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Personal Learning Goal
              </label>
              <input
                type="text"
                className="input-field"
                placeholder="e.g., Master Science and Math before final exams"
                value={profile.learning_goal}
                onChange={(e) => setProfile((p) => ({ ...p, learning_goal: e.target.value }))}
              />
            </div>

            <div>
              <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Avatar Color
              </label>
              <div className="flex flex-wrap gap-2.5">
                {AVATAR_SWATCHES.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => setProfile((p) => ({ ...p, avatar_color: hex }))}
                    className={`h-8 w-8 rounded-full transition ${
                      profile.avatar_color === hex ? 'ring-2 ring-slate-900 ring-offset-2 dark:ring-white dark:ring-offset-slate-900' : ''
                    }`}
                    style={{ backgroundColor: hex }}
                    aria-label={`Select color ${hex}`}
                  />
                ))}
              </div>
            </div>

            <button type="submit" disabled={savingProfile} className="gradient-btn">
              {savingProfile ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Saving...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" /> Save Changes
                </>
              )}
            </button>
          </form>

          {/* Change Password Form */}
          <form onSubmit={handleChangePassword} className="glass-card space-y-4 p-6 lg:col-span-5">
            <h3 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
              <Lock className="h-5 w-5 text-violet-500" /> Change Password
            </h3>

            {passwordMsg && (
              <div className="flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-xs font-bold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                <CheckCircle2 className="h-4 w-4" /> {passwordMsg}
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Current Password
              </label>
              <input
                type="password"
                className="input-field"
                value={passwords.current_password}
                onChange={(e) =>
                  setPasswords((p) => ({ ...p, current_password: e.target.value }))
                }
                required
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                New Password
              </label>
              <input
                type="password"
                className="input-field"
                placeholder="Min 6 characters"
                value={passwords.new_password}
                onChange={(e) =>
                  setPasswords((p) => ({ ...p, new_password: e.target.value }))
                }
                required
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Confirm New Password
              </label>
              <input
                type="password"
                className="input-field"
                value={passwords.confirm_password}
                onChange={(e) =>
                  setPasswords((p) => ({ ...p, confirm_password: e.target.value }))
                }
                required
              />
            </div>

            <button type="submit" disabled={savingPassword} className="secondary-btn w-full py-2.5">
              {savingPassword ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Updating...
                </>
              ) : (
                'Update Password'
              )}
            </button>
          </form>
        </div>
      </div>
    </Layout>
  );
}
