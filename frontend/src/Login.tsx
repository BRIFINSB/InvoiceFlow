import React, { useState, useRef } from 'react';
import './login.css';

type LoginUser = {
    token: string;
    username: string;
    fullName: string;
    role: string;
    expiresIn: number;
};

export default function Login({
    onLogin
}: {
    onLogin: (user: LoginUser) => void
}) {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [sound, setSound] = useState(true);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState(false);

    const audioRef = useRef<AudioContext | null>(null);
    const videoRef = useRef<HTMLVideoElement>(null);

    function playSound(type = 'key') {
        if (!sound) return;

        try {
            const audio = audioRef.current ||
                (audioRef.current = new AudioContext());

            if (audio.state === 'suspended') {
    void audio.resume();
}

            const duration = type === 'key' ? 0.045 : 0.075;
            const length = Math.floor(audio.sampleRate * duration);
            const buffer = audio.createBuffer(
                1, length, audio.sampleRate
            );

            const data = buffer.getChannelData(0);

            for (let i = 0; i < length; i++) {
                data[i] =
                    (Math.random() * 2 - 1) *
                    Math.exp(-i / (length * 0.13));
            }

            const source = audio.createBufferSource();
            source.buffer = buffer;

            const filter = audio.createBiquadFilter();
            filter.type = 'lowpass';
            filter.frequency.value =
                type === 'key' ? 1600 : 950;

            const gain = audio.createGain();
            gain.gain.value = 0.45;

            source.connect(filter);
            filter.connect(gain);
            gain.connect(audio.destination);

            source.start();

        } catch {
            // Sound unavailable: continue normally.
        }
    }

    function moveVideo(e: React.MouseEvent<HTMLElement>) {
        if (window.matchMedia(
            '(prefers-reduced-motion: reduce)'
        ).matches) return;

        const rect = e.currentTarget.getBoundingClientRect();

        const x = (e.clientX - rect.left - rect.width / 2) / 60;
        const y = (e.clientY - rect.top - rect.height / 2) / 60;

        if (videoRef.current) {
            videoRef.current.style.transform =
                `scale(1.05) translate(${x}px, ${y}px)`;
        }
    }

    async function handleLogin(e: React.FormEvent) {
        e.preventDefault();

        if (busy) return;

        playSound('click');
        setBusy(true);
        setError('');

        try {
            const response = await fetch('/api/auth/login', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    username: username.trim(),
                    password
                })
            });

            if (response.status === 429) {
                throw new Error(
                    'Too many login attempts. Please try again later.'
                );
            }

            if (response.status === 400) {
                throw new Error(
                    'Invalid login input. Check your credentials.'
                );
            }

            if (response.status === 401) {
                throw new Error(
                    'Incorrect username or password.'
                );
            }

            if (!response.ok) {
                throw new Error(
                    'Unable to sign in. Please try again.'
                );
            }

            const user: LoginUser = await response.json();

            if (!user.token) {
                throw new Error('Invalid login response.');
            }

            setPassword('');
            setSuccess(true);

            setTimeout(() => {
                onLogin(user);
            }, 450);

        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : 'Connection failed.'
            );

            setBusy(false);
        }
    }

    return (
        <div className={
            `if-login ${success ? 'if-login-success' : ''}`
        }>

            <section
                className="if-visual"
                onMouseMove={moveVideo}
                onMouseLeave={() => {
                    if (videoRef.current) {
                        videoRef.current.style.transform =
                            'scale(1.05)';
                    }
                }}
            >

                <video
                    ref={videoRef}
                    className="if-video"
                    autoPlay
                    loop
                    muted
                    playsInline
                    preload="auto"
                >
                    <source
                        src="/media/workspace.mp4"
                        type="video/mp4"
                    />
                </video>

                <div className="if-video-overlay" />

                <div className="if-brand">
                    InvoiceFlow<span>.</span>
                </div>

                <div className="if-visual-content">

                    <div className="if-eyebrow">
                        FINANCIAL OPERATIONS PLATFORM
                    </div>

                    <h1>
                        Clarity in every
                        <br />
                        transaction.
                    </h1>

                    <p>
                        Intelligent workflows.
                        Confident decisions.
                    </p>

                    <div className="if-visual-footer">
                        CAPTURE / ANALYSE / APPROVE
                    </div>

                </div>

            </section>

            <section className="if-auth">

                <div className="if-auth-top">

                    <span>ENTERPRISE EDITION</span>

                    <button
                        type="button"
                        className="if-sound"
                        onClick={() => setSound(!sound)}
                        aria-pressed={sound}
                    >
                        Sound {sound ? 'ON' : 'OFF'}
                    </button>

                </div>

                <div className="if-auth-content">

                    <div className="if-eyebrow">
                        SECURE WORKSPACE
                    </div>

                    <h2>Sign in</h2>

                    <p className="if-description">
                        Enter your organisation credentials
                        to access your workspace.
                    </p>

                    <form onSubmit={handleLogin}>

                        <div className="if-field">

                            <label htmlFor="if-username">
                                Username
                            </label>

                            <input
                                id="if-username"
                                type="text"
                                placeholder="Enter your username"
                                autoComplete="username"
                                value={username}
                                disabled={busy}
                                onFocus={() => playSound('click')}
                                onChange={e => {
                                    setUsername(e.target.value);
                                    playSound();
                                }}
                                required
                            />

                        </div>

                        <div className="if-field">

                            <label htmlFor="if-password">
                                Password
                            </label>

                            <div className="if-password-wrap">

                                <input
                                    id="if-password"
                                    type={
                                        showPassword
                                            ? 'text'
                                            : 'password'
                                    }
                                    placeholder="Enter your password"
                                    autoComplete="current-password"
                                    value={password}
                                    disabled={busy}
                                    onFocus={() => playSound('click')}
                                    onChange={e => {
                                        setPassword(e.target.value);
                                        playSound();
                                    }}
                                    required
                                />

                                <button
                                    type="button"
                                    className="if-show"
                                    onClick={() => {
                                        setShowPassword(!showPassword);
                                        playSound('click');
                                    }}
                                >
                                    {showPassword ? 'Hide' : 'Show'}
                                </button>

                            </div>

                        </div>

                        {error && (
                            <div
                                className="if-error"
                                role="alert"
                            >
                                {error}
                            </div>
                        )}

                        <button
                            className="if-submit"
                            disabled={busy}
                            type="submit"
                        >

                            <span>
                                {success
                                    ? 'Access granted'
                                    : busy
                                        ? 'Authenticating...'
                                        : 'Continue'}
                            </span>

                            <span>
                                {busy && !success ? '...' : '→'}
                            </span>

                        </button>

                    </form>

                    <div className="if-support">
                        <p>Having trouble signing in?</p>
                        <span>Contact your administrator.</span>
                    </div>

                </div>

                <footer className="if-footer">

                    <span>© 2026 InvoiceFlow</span>

                    <span>Authorised personnel only.</span>

                </footer>

            </section>

        </div>
    );
}
