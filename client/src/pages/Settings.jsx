import React, { useState } from 'react';
import { useAuthStore } from '../store/authStore';
import { toast } from 'react-hot-toast';
import {
  User,
  Bell,
  Shield,
  Palette,
  Building2,
  Mail,
  Phone,
  Save,
  Eye,
  EyeOff,
} from 'lucide-react';

const SettingsSection = ({ icon: Icon, title, description, children }) => (
  <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
    <div className="flex items-center gap-3 mb-1 text-left">
      <div className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/30 text-indigo-600 dark:text-indigo-400">
        <Icon className="h-5 w-5" />
      </div>
      <div>
        <h3 className="text-base font-bold text-slate-900 dark:text-white">{title}</h3>
        <p className="text-xs text-slate-400">{description}</p>
      </div>
    </div>
    <div className="mt-5 space-y-4 text-left">{children}</div>
  </div>
);

const Field = ({ label, children }) => (
  <div className="space-y-1">
    <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">{label}</label>
    {children}
  </div>
);

const inputClass =
  'w-full px-3.5 py-2.5 border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/60 dark:text-slate-200 placeholder-slate-400';

export default function Settings() {
  const { user } = useAuthStore();

  const [profile, setProfile] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: '',
    company: 'Academia CRM',
  });

  const [notifications, setNotifications] = useState({
    taskReminders: true,
    leadAssignments: true,
    weeklyDigest: false,
    aiAlerts: true,
  });

  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [passwords, setPasswords] = useState({ current: '', next: '', confirm: '' });

  const handleProfileSave = (e) => {
    e.preventDefault();
    // In a real app this would call PATCH /api/auth/profile
    toast.success('Profile preferences saved successfully');
  };

  const handlePasswordSave = (e) => {
    e.preventDefault();
    if (!passwords.current || !passwords.next || !passwords.confirm) {
      toast.error('Please fill in all password fields');
      return;
    }
    if (passwords.next !== passwords.confirm) {
      toast.error('New passwords do not match');
      return;
    }
    if (passwords.next.length < 8) {
      toast.error('New password must be at least 8 characters');
      return;
    }
    // In a real app this would call PATCH /api/auth/password
    toast.success('Password updated successfully');
    setPasswords({ current: '', next: '', confirm: '' });
  };

  const handleNotifToggle = (key) => {
    setNotifications((prev) => ({ ...prev, [key]: !prev[key] }));
    toast.success('Notification preference updated');
  };

  const Toggle = ({ checked, onChange }) => (
    <button
      type="button"
      onClick={onChange}
      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer ${
        checked ? 'bg-indigo-600' : 'bg-slate-300 dark:bg-slate-700'
      }`}
    >
      <span
        className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
          checked ? 'translate-x-6' : 'translate-x-1'
        }`}
      />
    </button>
  );

  return (
    <div className="space-y-8 font-sans">
      {/* Header */}
      <div className="text-left">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">Settings</h1>
        <p className="text-slate-500 dark:text-slate-400 mt-1">
          Manage your account, notification preferences, and CRM configuration.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Profile */}
        <SettingsSection icon={User} title="Profile" description="Your personal account details">
          <form onSubmit={handleProfileSave} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Full Name">
                <input
                  type="text"
                  value={profile.name}
                  onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value }))}
                  className={inputClass}
                  placeholder="Your name"
                />
              </Field>
              <Field label="Email Address">
                <input
                  type="email"
                  value={profile.email}
                  onChange={(e) => setProfile((p) => ({ ...p, email: e.target.value }))}
                  className={inputClass}
                  placeholder="your@email.com"
                />
              </Field>
              <Field label="Phone">
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    type="tel"
                    value={profile.phone}
                    onChange={(e) => setProfile((p) => ({ ...p, phone: e.target.value }))}
                    className={`${inputClass} pl-9`}
                    placeholder="+1 555-0100"
                  />
                </div>
              </Field>
              <Field label="Company">
                <div className="relative">
                  <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    value={profile.company}
                    onChange={(e) => setProfile((p) => ({ ...p, company: e.target.value }))}
                    className={`${inputClass} pl-9`}
                  />
                </div>
              </Field>
            </div>

            {/* Role badge (read-only) */}
            <div className="flex items-center gap-3 pt-1">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Role</span>
              <span className="px-3 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/30 text-indigo-700 dark:text-indigo-400 text-xs font-bold capitalize">
                {user?.role?.replace('_', ' ') || 'Sales Rep'}
              </span>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-xl text-sm shadow-md shadow-indigo-600/15 transition-all cursor-pointer"
              >
                <Save className="h-4 w-4" />
                Save Profile
              </button>
            </div>
          </form>
        </SettingsSection>

        {/* Password */}
        <SettingsSection icon={Shield} title="Security" description="Change your login password">
          <form onSubmit={handlePasswordSave} className="space-y-4">
            <Field label="Current Password">
              <div className="relative">
                <input
                  type={showCurrentPw ? 'text' : 'password'}
                  value={passwords.current}
                  onChange={(e) => setPasswords((p) => ({ ...p, current: e.target.value }))}
                  className={`${inputClass} pr-10`}
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowCurrentPw((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  {showCurrentPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </Field>
            <Field label="New Password">
              <div className="relative">
                <input
                  type={showNewPw ? 'text' : 'password'}
                  value={passwords.next}
                  onChange={(e) => setPasswords((p) => ({ ...p, next: e.target.value }))}
                  className={`${inputClass} pr-10`}
                  placeholder="Min. 8 characters"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPw((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  {showNewPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </Field>
            <Field label="Confirm New Password">
              <input
                type="password"
                value={passwords.confirm}
                onChange={(e) => setPasswords((p) => ({ ...p, confirm: e.target.value }))}
                className={inputClass}
                placeholder="Re-enter new password"
              />
            </Field>
            <div className="flex justify-end pt-2">
              <button
                type="submit"
                className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-xl text-sm shadow-md shadow-indigo-600/15 transition-all cursor-pointer"
              >
                <Save className="h-4 w-4" />
                Update Password
              </button>
            </div>
          </form>
        </SettingsSection>

        {/* Notifications */}
        <SettingsSection icon={Bell} title="Notifications" description="Control which emails you receive">
          <div className="space-y-4">
            {[
              {
                key: 'taskReminders',
                label: 'Task Reminders',
                desc: 'Email when a follow-up task is due',
                icon: Mail,
              },
              {
                key: 'leadAssignments',
                label: 'Lead Assignments',
                desc: 'Email when a lead is assigned to you',
                icon: Building2,
              },
              {
                key: 'aiAlerts',
                label: 'AI Insight Alerts',
                desc: 'Notify when high-score leads have no active tasks',
                icon: Palette,
              },
              {
                key: 'weeklyDigest',
                label: 'Weekly Pipeline Digest',
                desc: 'Summary email every Monday morning',
                icon: Bell,
              },
            ].map(({ key, label, desc, icon: Icon }) => (
              <div key={key} className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-800 last:border-0">
                <div className="flex items-center gap-3">
                  <div className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">{label}</p>
                    <p className="text-xs text-slate-400">{desc}</p>
                  </div>
                </div>
                <Toggle
                  checked={notifications[key]}
                  onChange={() => handleNotifToggle(key)}
                />
              </div>
            ))}
          </div>
        </SettingsSection>

        {/* App Info */}
        <SettingsSection icon={Palette} title="Application" description="Version and environment details">
          <div className="space-y-3 text-sm">
            {[
              { label: 'Application', value: 'Academia CRM' },
              { label: 'Version', value: 'v1.0.0' },
              { label: 'Environment', value: import.meta.env.MODE || 'development' },
              { label: 'API Base', value: import.meta.env.VITE_API_URL || 'http://localhost:5000/api' },
            ].map(({ label, value }) => (
              <div key={label} className="flex justify-between items-center py-2 border-b border-slate-100 dark:border-slate-800 last:border-0">
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">{label}</span>
                <span className="font-semibold text-slate-700 dark:text-slate-300 text-xs font-mono bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded">
                  {value}
                </span>
              </div>
            ))}
          </div>
        </SettingsSection>
      </div>
    </div>
  );
}
