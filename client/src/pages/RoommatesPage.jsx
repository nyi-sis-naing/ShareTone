import { useState, useEffect, useCallback } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Users, RefreshCw, Loader2, Mail } from 'lucide-react';

export default function RoommatesPage() {
  const { user } = useAuth();
  const [householdUsers, setHouseholdUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchUsersData = useCallback(async () => {
    try {
      const res = await api.get('/users');
      if (res.data.success) {
        setHouseholdUsers(res.data.users || []);
      }
    } catch (err) {
      console.error('Failed to load roommates data:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchUsersData();
  }, [fetchUsersData]);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchUsersData();
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-fade-in text-[var(--text-primary)]">
      {/* Top Navigation Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-[var(--border)]">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-md bg-[var(--accent-purple)]/15 text-[var(--accent-purple)] flex items-center justify-center border border-[var(--accent-purple)]/30">
              <Users className="w-5 h-5 stroke-[2.25]" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[var(--text-bright)] tracking-tight">
              Roommates in Flat
            </h1>
            <button
              onClick={handleRefresh}
              className={`p-1.5 text-[var(--text-muted)] hover:text-[var(--accent)] rounded-lg hover:bg-[var(--bg-surface)] transition ${
                refreshing ? 'animate-spin text-[var(--accent)]' : ''
              }`}
              title="Refresh roommates"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
          <p className="text-xs sm:text-sm text-[var(--text-muted)]">
            Active flatmates sharing household living costs in your 3-person flat
          </p>
        </div>
      </div>

      {loading ? (
        <div className="py-20 flex flex-col items-center justify-center gap-3 text-[var(--text-muted)]">
          <Loader2 className="w-8 h-8 animate-spin text-[var(--accent)]" />
          <p className="text-sm font-semibold">Loading roommate profiles...</p>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {householdUsers.map((member) => {
              const isMe = member._id === user?._id;

              return (
                <div
                  key={member._id}
                  className="bg-[var(--bg-surface)] rounded-lg p-5 sm:p-6 border border-[var(--border)] hover:border-[var(--border-hover)] shadow-xs flex flex-col justify-between space-y-5 transition group"
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div
                        className="w-13 h-13 rounded-lg flex items-center justify-center text-[var(--on-accent)] text-lg font-black shadow-md ring-2 ring-[var(--border)] group-hover:scale-105 transition-transform"
                        style={{ backgroundColor: member.avatarColor || 'var(--accent-blue)' }}
                      >
                        {member.name.charAt(0)}
                      </div>

                      {isMe ? (
                        <span className="text-xs font-bold px-2.5 py-0.5 text-[var(--accent)] border border-[var(--accent)]/50 rounded-md bg-transparent">
                          You
                        </span>
                      ) : (
                        <span className="text-xs font-semibold px-2.5 py-0.5 text-[var(--text-muted)] border border-[var(--border)] rounded-md bg-transparent">
                          Flatmate
                        </span>
                      )}
                    </div>

                    <div>
                      <h3 className="text-lg font-bold text-[var(--text-bright)] tracking-tight">
                        {member.name}
                      </h3>
                      <p className="text-xs text-[var(--text-muted)] flex items-center gap-1.5 mt-1">
                        <Mail className="w-3.5 h-3.5 text-[var(--text-dimmer)]" />
                        <span>{member.email}</span>
                      </p>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-[var(--border)] flex items-center justify-between text-xs text-[var(--text-muted)]">
                    <span>Flat Split Share</span>
                    <span className="font-bold text-[var(--accent)]">33.3% Equal</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
