import React, { useState } from "react";
import {
    Bell, Clock, Wallet,
    ShieldAlert, CheckCircle, X
} from "lucide-react";
import { useNavigate } from "react-router-dom";

type Invoice = {
    invoiceId: string;
    companyName: string;
    amount: number;
    status: string;
    paymentStatus: string;
};

type Props = {
    rows: Invoice[];
    role: string;
};

export default function Notifications({
    rows, role
}: Props) {

    const [open, setOpen] = useState(false);
    const navigate = useNavigate();

    const pending = rows.filter(
        i => i.status === "PENDING"
    );

    const unpaid = rows.filter(
        i => i.status === "APPROVED"
        && i.paymentStatus === "UNPAID"
    );

    const highValue = rows.filter(
        i => Number(i.amount) >= 500000
        && i.status === "PENDING"
    );

    const money = (n: number) =>
        n.toLocaleString("en-IN", {
            style: "currency",
            currency: "INR"
        });

    const alerts = [];

    if (highValue.length > 0) {
        alerts.push({
            id: "risk",
            title: "High Value Invoices",
            message: `${highValue.length} high-value pending invoices require review.`,
            icon: ShieldAlert,
            color: "#ef4444",
            path: "/risks"
        });
    }

    if (
        pending.length > 0 &&
        ["ADMIN","APPROVER"].includes(role)
    ) {
        alerts.push({
            id: "approval",
            title: "Pending Approvals",
            message: `${pending.length} invoices are waiting for approval.`,
            icon: Clock,
            color: "#eab308",
            path: "/approvals"
        });
    }

    if (
        unpaid.length > 0 &&
        ["ADMIN","FINANCE"].includes(role)
    ) {
        const amount = unpaid.reduce(
            (sum,i) => sum + Number(i.amount), 0
        );

        alerts.push({
            id: "payment",
            title: "Outstanding Payments",
            message: `${money(amount)} is awaiting payment.`,
            icon: Wallet,
            color: "#b99a60",
            path: "/payments"
        });
    }

    return (
        <div className="notification-wrapper">

            <button
                className="notification-bell"
                aria-label={`Notifications: ${alerts.length} alerts`}
                aria-expanded={open}
                onClick={() => setOpen(!open)}
            >
                <Bell size={21}/>

                {alerts.length > 0 && (
                    <span className="notification-count">
                        {alerts.length}
                    </span>
                )}
            </button>

            {open && (
                <div className="notification-dropdown">

                    <div className="notification-header">
                        <div>
                            <h3>Notifications</h3>
                            <small>
                                {alerts.length} active alerts
                            </small>
                        </div>

                        <button
                            aria-label="Close notifications"
                            onClick={() => setOpen(false)}
                        >
                            <X size={18}/>
                        </button>
                    </div>

                    {alerts.length === 0 ? (
                        <div className="notification-empty">
                            <CheckCircle
                                size={35}
                                color="#22c55e"
                            />
                            <h3>All caught up!</h3>
                            <p>No active alerts.</p>
                        </div>
                    ) : (
                        alerts.map(alert => (
                            <button
                                key={alert.id}
                                className="notification-item"
                                onClick={() => {
                                    navigate(alert.path);
                                    setOpen(false);
                                }}
                            >
                                <alert.icon
                                    size={24}
                                    color={alert.color}
                                />

                                <div>
                                    <strong>
                                        {alert.title}
                                    </strong>
                                    <p>{alert.message}</p>
                                </div>
                            </button>
                        ))
                    )}

                </div>
            )}

        </div>
    );
}
