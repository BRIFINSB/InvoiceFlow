import { useEffect, useState } from 'react';

type SecurityEvent = {
    id: number;
    username: string | null;
    eventType: string;
    ipAddress: string | null;
    timestamp: string;
};

type Props = {
    request: (url: string, options?: RequestInit) => Promise<Response>;
};

export default function SecurityDashboard({ request }: Props) {

    const [events, setEvents] = useState<SecurityEvent[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [filter, setFilter] = useState('ALL');

    async function load() {
        setLoading(true);
        setError('');

        try {
            const response = await request('/api/security/events');

            if (!response.ok) {
                throw new Error('Unable to load security events');
            }

            setEvents(await response.json());

        } catch {
            setError('Security events could not be loaded.');
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        load();
    }, []);

    const count = (type: string) =>
        events.filter(e => e.eventType === type).length;

    const filtered = events.filter(e =>
        filter === 'ALL' || e.eventType === filter
    );

    return (
        <section className="security-dashboard">

            <h1>Security Monitoring</h1>
            <p>Monitor authentication and account activity.</p>
            <p>Statistics are based on the latest 100 events.</p>

            <div className="security-metrics">

                <div className="panel">
                    <p>Successful Logins</p>
                    <h2>{count('LOGIN_SUCCESS')}</h2>
                </div>

                <div className="panel">
                    <p>Failed Logins</p>
                    <h2>{count('LOGIN_FAILED')}</h2>
                </div>

                <div className="panel">
                    <p>Blocked Attempts</p>
                    <h2>{count('LOGIN_BLOCKED') + count('RATE_LIMIT_EXCEEDED')}</h2>
                </div>

                <div className="panel">
                    <p>Password Changes</p>
                    <h2>{count('PASSWORD_CHANGED')}</h2>
                </div>

            </div>

            <div className="panel">

                <h2>Security Event History</h2>

                <select
                    value={filter}
                    onChange={e => setFilter(e.target.value)}
                >
                    <option value="ALL">All Events</option>
                    <option value="LOGIN_SUCCESS">Successful Login</option>
                    <option value="LOGIN_FAILED">Failed Login</option>
                    <option value="ACCOUNT_LOCKED">Account Locked</option>
                    <option value="LOGIN_BLOCKED">Blocked Login</option>
                    <option value="RATE_LIMIT_EXCEEDED">Rate Limit Exceeded</option>
                    <option value="PASSWORD_CHANGED">Password Changed</option>
                </select>

                <button onClick={load} disabled={loading}>
                    Refresh
                </button>

                {loading && <p>Loading security events...</p>}
                {error && <p role="alert">{error}</p>}

                {!loading && !error && (
                    <div style={{ overflowX: 'auto' }}>
                        <table>
                            <thead>
                                <tr>
                                    <th>Username</th>
                                    <th>Event</th>
                                    <th>IP Address</th>
                                    <th>Date & Time</th>
                                </tr>
                            </thead>

                            <tbody>
                                {filtered.map(event => (
                                    <tr key={event.id}>
                                        <td>{event.username || '-'}</td>
                                        <td>{event.eventType.replace(/_/g, ' ')}</td>
                                        <td>{event.ipAddress || '-'}</td>
                                        <td>
                                            {new Date(event.timestamp).toLocaleString()}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>

                        {filtered.length === 0 && (
                            <p>No security events found.</p>
                        )}
                    </div>
                )}

            </div>

        </section>
    );
}