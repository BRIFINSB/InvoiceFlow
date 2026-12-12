
import React, { useEffect, useState } from "react";

type Employee = {
    id: number;
    username: string;
    fullName: string;
    role: string;
    active: boolean;
};

type Props = {
    request: (url: string, options?: RequestInit) => Promise<Response>;
};

export default function UserManagement({ request }: Props) {

    const [users, setUsers] = useState<Employee[]>([]);
    const [search, setSearch] = useState("");
    const [message, setMessage] = useState("");
    const [busy, setBusy] = useState(false);
    const [showForm, setShowForm] = useState(false);

    const [username, setUsername] = useState("");
    const [fullName, setFullName] = useState("");
    const [password, setPassword] = useState("");
    const [role, setRole] = useState("FINANCE");

    const [resetUser, setResetUser] = useState<Employee | null>(null);
    const [newPassword, setNewPassword] = useState("");

    async function api(url: string, options?: RequestInit) {
        const response = await request(url, options);

        if (!response.ok) {
            const data = await response.json().catch(() => ({}));
            throw new Error(data.message || `Request failed: ${response.status}`);
        }

        return response.status === 204 ? null : response.json();
    }

    async function loadUsers() {
        setUsers(await api("/api/users"));
    }

    useEffect(() => {
        loadUsers().catch(e => setMessage(e.message));
    }, []);

    async function createUser(e: React.FormEvent) {
        e.preventDefault();

        if (busy) return;

        setBusy(true);
        setMessage("");

        try {
            await api("/api/users", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    username,
                    fullName,
                    password,
                    role
                })
            });

            setUsername("");
            setFullName("");
            setPassword("");
            setRole("FINANCE");
            setShowForm(false);
            setMessage("Employee created successfully");

            await loadUsers();

        } catch (error) {
            setMessage(String(error));
        } finally {
            setBusy(false);
        }
    }

    async function changeStatus(user: Employee) {

        if (busy) return;

        if (!confirm(
            `${user.active ? "Deactivate" : "Activate"} ${user.fullName}?`
        )) return;

        setBusy(true);

        try {
            await api(`/api/users/${user.id}/status`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    active: !user.active
                })
            });

            setMessage("Employee status updated successfully");
            await loadUsers();

        } catch (error) {
            setMessage(String(error));
        } finally {
            setBusy(false);
        }
    }

    async function resetPassword(e: React.FormEvent) {

        e.preventDefault();

        if (!resetUser || busy) return;

        setBusy(true);

        try {
            await api(`/api/users/${resetUser.id}/password`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    password: newPassword
                })
            });

            setMessage("Password updated successfully");
            setNewPassword("");
            setResetUser(null);

        } catch (error) {
            setMessage(String(error));
        } finally {
            setBusy(false);
        }
    }

    const filteredUsers = users.filter(user =>
        `${user.fullName} ${user.username} ${user.role}`
            .toLowerCase()
            .includes(search.toLowerCase())
    );

    return (
        <section className="employee-management">

            <div className="employee-header">
                <div>
                    <small>WORKFORCE ADMINISTRATION</small>
                    <h1>Employee Management</h1>
                    <p>Manage accounts and access permissions.</p>
                </div>

                <button onClick={() => setShowForm(true)}>
                    + Create Employee
                </button>
            </div>

            <div className="metrics">

                <div className="panel">
                    <small>Total Employees</small>
                    <h2>{users.length}</h2>
                </div>

                <div className="panel">
                    <small>Active Accounts</small>
                    <h2>{users.filter(u => u.active).length}</h2>
                </div>

                <div className="panel">
                    <small>Inactive Accounts</small>
                    <h2>{users.filter(u => !u.active).length}</h2>
                </div>

                <div className="panel">
                    <small>Administrators</small>
                    <h2>{users.filter(u => u.role === "ADMIN").length}</h2>
                </div>

            </div>

            {message && (
                <p className="panel" role="status">{message}</p>
            )}

            <div className="panel">

                <h2>Employee Directory</h2>

                <input
                    placeholder="Search employees..."
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                />

                <table>
                    <thead>
                        <tr>
                            <th>ID</th>
                            <th>Employee Name</th>
                            <th>Username</th>
                            <th>Role</th>
                            <th>Status</th>
                            <th>Actions</th>
                        </tr>
                    </thead>

                    <tbody>
                        {filteredUsers.map(user => (
                            <tr key={user.id}>
                                <td>{user.id}</td>
                                <td>{user.fullName}</td>
                                <td>{user.username}</td>
                                <td>{user.role}</td>

                                <td style={{
                                    color: user.active
                                        ? "#4ade80"
                                        : "#ef4444"
                                }}>
                                    {user.active ? "ACTIVE" : "INACTIVE"}
                                </td>

                                <td>
                                    <button
                                        disabled={busy || user.username === "admin"}
                                        onClick={() => changeStatus(user)}
                                    >
                                        {user.active ? "Deactivate" : "Activate"}
                                    </button>

                                    <button
                                        disabled={busy}
                                        onClick={() => {
                                            setNewPassword("");
                                            setResetUser(user);
                                        }}
                                    >
                                        Reset Password
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>

                {!filteredUsers.length && <p>No employees found.</p>}

            </div>

            {showForm && (
                <div className="overlay">
                    <form className="panel" onSubmit={createUser}>

                        <h2>Create Employee</h2>

                        <label>
                            Full Name
                            <input
                                required
                                maxLength={100}
                                value={fullName}
                                onChange={e => setFullName(e.target.value)}
                            />
                        </label>

                        <label>
                            Username
                            <input
                                required
                                minLength={3}
                                maxLength={50}
                                pattern="[a-zA-Z0-9._-]+"
                                value={username}
                                onChange={e => setUsername(e.target.value)}
                            />
                        </label>

                        <label>
                            Password
                            <input
                                required
                                type="password"
                                minLength={12}
                                autoComplete="new-password"
                                value={password}
                                onChange={e => setPassword(e.target.value)}
                            />
                        </label>

                        <label>
                            Employee Role
                            <select
                                value={role}
                                onChange={e => setRole(e.target.value)}
                            >
                                <option value="FINANCE">Finance</option>
                                <option value="APPROVER">Approver</option>
                                <option value="ADMIN">Administrator</option>
                            </select>
                        </label>

                        <p>{message}</p>

                        <button disabled={busy}>
                            {busy ? "Creating..." : "Create Employee"}
                        </button>

                        <button
                            type="button"
                            disabled={busy}
                            onClick={() => {
                                setShowForm(false);
                                setPassword("");
                            }}
                        >
                            Cancel
                        </button>

                    </form>
                </div>
            )}

            {resetUser && (
                <div className="overlay">
                    <form className="panel" onSubmit={resetPassword}>

                        <h2>Reset Password</h2>

                        <p>{resetUser.fullName}</p>

                        <label>
                            New Password
                            <input
                                type="password"
                                required
                                minLength={12}
                                autoComplete="new-password"
                                value={newPassword}
                                onChange={e => setNewPassword(e.target.value)}
                            />
                        </label>

                        <p>{message}</p>

                        <button disabled={busy}>
                            Update Password
                        </button>

                        <button
                            type="button"
                            disabled={busy}
                            onClick={() => {
                                setResetUser(null);
                                setNewPassword("");
                            }}
                        >
                            Cancel
                        </button>

                    </form>
                </div>
            )}

        </section>
    );
}
