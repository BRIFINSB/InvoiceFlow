import React from "react";
import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid,
    Tooltip, ResponsiveContainer, PieChart, Pie,
    Cell, Legend
} from "recharts";

import {
    Wallet, IndianRupee, Clock, TrendingUp,
    Download
} from "lucide-react";

type Invoice = {
    invoiceId: string;
    companyName: string;
    amount: number;
    status: string;
    paymentStatus: string;
};

type Props = {
    rows: Invoice[];
    theme: "dark" | "light";
    onExport: () => void;
};

export default function Analytics({
    rows, theme, onExport
}: Props) {

    const dark = theme === "dark";

    const money = (n: number) =>
        n.toLocaleString("en-IN", {
            style: "currency",
            currency: "INR",
            maximumFractionDigits: 2
        });

    const total = rows.reduce(
        (sum, i) => sum + Number(i.amount), 0
    );

    const paid = rows
        .filter(i => i.paymentStatus === "PAID")
        .reduce((sum, i) => sum + Number(i.amount), 0);

    const outstanding = rows
        .filter(i =>
            i.status === "APPROVED" &&
            i.paymentStatus === "UNPAID"
        )
        .reduce((sum, i) => sum + Number(i.amount), 0);

    const approvedValue = rows
        .filter(i => i.status === "APPROVED")
        .reduce((sum, i) => sum + Number(i.amount), 0);

    const rate = approvedValue > 0
        ? (paid / approvedValue) * 100
        : 0;

    const companyMap = new Map<string, number>();

    rows.forEach(i => {
        companyMap.set(
            i.companyName,
            (companyMap.get(i.companyName) || 0)
            + Number(i.amount)
        );
    });

    const companies = Array.from(companyMap,
        ([name, value]) => ({name, value})
    ).sort((a,b) => b.value - a.value);

    const paymentData = [
        {name: "Paid", value: paid, color: "#22c55e"},
        {name: "Outstanding", value: outstanding, color: "#d4b77e"}
    ].filter(i => i.value > 0);

    const approvalData = [
        {
            name: "Pending",
            value: rows.filter(i => i.status === "PENDING").length,
            color: "#eab308"
        },
        {
            name: "Approved",
            value: rows.filter(i => i.status === "APPROVED").length,
            color: "#22c55e"
        },
        {
            name: "Rejected",
            value: rows.filter(i => i.status === "REJECTED").length,
            color: "#ef4444"
        }
    ].filter(i => i.value > 0);

    const textColor = dark ? "#c9c1b4" : "#444750";
    const gridColor = dark ? "#393329" : "#e5e7eb";

    const tooltipStyle = {
        backgroundColor: dark ? "#1c1c20" : "#ffffff",
        border: `1px solid ${gridColor}`,
        borderRadius: "10px",
        color: textColor
    };

    const cards = [
        {
            label: "Total Invoice Value",
            value: money(total),
            icon: Wallet
        },
        {
            label: "Payments Recorded",
            value: money(paid),
            icon: IndianRupee
        },
        {
            label: "Outstanding Amount",
            value: money(outstanding),
            icon: Clock
        },
        {
            label: "Payment Completion",
            value: rate.toFixed(2) + "%",
            icon: TrendingUp
        }
    ];

    return (
        <section className="analytics-page">

            <div className="analytics-header">
                <div>
                    <small>INVOICEFLOW INTELLIGENCE</small>
                    <h1>Financial Analytics</h1>
                    <p>Monitor invoice performance and payments.</p>
                </div>

                <button onClick={onExport}>
                    <Download size={16}/> Export CSV
                </button>
            </div>

            <div className="metrics">
                {cards.map(card => (
                    <div className="panel" key={card.label}>
                        <div className="analytics-card-label">
                            <small>{card.label}</small>
                            <card.icon size={21}/>
                        </div>
                        <h2>{card.value}</h2>
                    </div>
                ))}
            </div>

            <div className="panel">
                <h2>Company-wise Invoice Value</h2>

                {companies.length === 0 ? (
                    <p>No invoice data available.</p>
                ) : (
                    <ResponsiveContainer width="100%" height={320}>
                        <BarChart data={companies}>
                            <CartesianGrid
                                stroke={gridColor}
                                strokeDasharray="4 4"
                                vertical={false}
                            />
                            <XAxis
                                dataKey="name"
                                tick={{fill:textColor,fontSize:12}}
                            />
                            <YAxis
                                width={80}
                                tick={{fill:textColor,fontSize:11}}
                            />
                            <Tooltip
                                contentStyle={tooltipStyle}
                                itemStyle={{color:textColor}}
                                formatter={v => money(Number(v))}
                            />
                            <Bar
                                dataKey="value"
                                name="Invoice Value"
                                fill="#c6a66b"
                                radius={[7,7,0,0]}
                            />
                        </BarChart>
                    </ResponsiveContainer>
                )}
            </div>

            <div className="analytics-grid">

                <div className="panel">
                    <h2>Payment Distribution</h2>

                    {paymentData.length === 0 ? (
                        <p>No approved payment data.</p>
                    ) : (
                        <ResponsiveContainer width="100%" height={290}>
                            <PieChart>
                                <Pie
                                    data={paymentData}
                                    dataKey="value"
                                    nameKey="name"
                                    innerRadius={65}
                                    outerRadius={100}
                                    paddingAngle={3}
                                    stroke="none"
                                >
                                    {paymentData.map(i => (
                                        <Cell key={i.name} fill={i.color}/>
                                    ))}
                                </Pie>
                                <Tooltip
                                    contentStyle={tooltipStyle}
                                    itemStyle={{color:textColor}}
                                    formatter={v => money(Number(v))}
                                />
                                <Legend/>
                            </PieChart>
                        </ResponsiveContainer>
                    )}
                </div>

                <div className="panel">
                    <h2>Approval Distribution</h2>

                    {approvalData.length === 0 ? (
                        <p>No invoice data available.</p>
                    ) : (
                        <ResponsiveContainer width="100%" height={290}>
                            <PieChart>
                                <Pie
                                    data={approvalData}
                                    dataKey="value"
                                    nameKey="name"
                                    innerRadius={65}
                                    outerRadius={100}
                                    paddingAngle={3}
                                    stroke="none"
                                >
                                    {approvalData.map(i => (
                                        <Cell key={i.name} fill={i.color}/>
                                    ))}
                                </Pie>
                                <Tooltip
                                    contentStyle={tooltipStyle}
                                    itemStyle={{color:textColor}}
                                />
                                <Legend/>
                            </PieChart>
                        </ResponsiveContainer>
                    )}
                </div>

            </div>

            <div className="panel">
                <h2>Company Financial Summary</h2>

                <table>
                    <thead>
                        <tr>
                            <th>Rank</th>
                            <th>Company</th>
                            <th>Invoice Value</th>
                            <th>Value Share</th>
                        </tr>
                    </thead>

                    <tbody>
                        {companies.map((c,i) => (
                            <tr key={c.name}>
                                <td>{i+1}</td>
                                <td>{c.name}</td>
                                <td>{money(c.value)}</td>
                                <td>
                                    {total > 0
                                        ? (c.value/total*100).toFixed(2)
                                        : "0.00"}%
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

        </section>
    );
}
