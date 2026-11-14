import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, ChartColumn, Eye, EyeOff, Lock, Mail, ShieldCheck, Sparkles } from 'lucide-react';
import { useAuth } from '../auth/AuthProvider';
import { errorMessage } from '../lib/api';
import { Button, Field } from '../components/ui';

const demoHints = import.meta.env.DEV || import.meta.env.VITE_DEMO_HINTS === 'true';

export function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const target = (location.state as { from?: string } | null)?.from ?? '/';

  useEffect(() => {
    if (user) navigate(target, { replace: true });
  }, [user, navigate, target]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await login(email.trim(), password);
      navigate(target, { replace: true });
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="login-shell">
      <section className="login-brand">
        <div>
          <div className="login-brand-top">
            <span className="brand-seal" style={{ width: 46, height: 46, borderRadius: 15 }}>
              GHS
            </span>
            <div className="brand-copy">
              <strong style={{ fontSize: 19 }}>UbuntuPay</strong>
              <small>Operations dashboard</small>
            </div>
          </div>

          <div style={{ marginTop: 64 }}>
            <h1>
              Words that move money.
              <br />
              <em>Care</em> that moves people.
            </h1>
            <p className="login-brand-copy">
              The operations room for Ghana's gift-message platform. Monitor payments, protect delivery, care for
              customers and keep every cedi accounted for.
            </p>

            <div className="login-features">
              <div className="login-feature">
                <span>
                  <ShieldCheck size={14} />
                </span>
                Server-verified payments before any message leaves
              </div>
              <div className="login-feature">
                <span>
                  <ChartColumn size={14} />
                </span>
                Transparent commission, fees and refund reporting
              </div>
              <div className="login-feature">
                <span>
                  <Sparkles size={14} />
                </span>
                Send. Celebrate. Connect. — five premium collections
              </div>
            </div>
          </div>
        </div>

        <div className="login-brand-foot">MindsEYE Cr8tive Ltd · Accra, Ghana</div>
      </section>

      <section className="login-panel">
        <div className="login-box">
          <div className="eyebrow">Staff access</div>
          <h2>Welcome back.</h2>
          <p>Sign in with your UbuntuPay staff account to open the operations dashboard.</p>

          <form className="login-form" onSubmit={submit}>
            <Field label="Work email" htmlFor="email">
              <div className="search-input" style={{ minWidth: 0 }}>
                <Mail size={16} />
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@ubuntupay.com"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                />
              </div>
            </Field>

            <Field label="Password" htmlFor="password">
              <div className="search-input" style={{ minWidth: 0 }}>
                <Lock size={16} />
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                />
                <button
                  type="button"
                  className="icon-btn"
                  style={{ border: 0, width: 28, height: 28 }}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword((visible) => !visible)}
                >
                  {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </Field>

            {error ? <div className="login-alert">{error}</div> : null}

            <Button type="submit" loading={busy} icon={busy ? undefined : <ArrowRight size={16} />}>
              Sign in to operations
            </Button>
          </form>

          {demoHints ? (
            <div className="login-demo">
              <strong>Seeded demo staff accounts</strong>
              <br />
              Super admin: <code>admin@ubuntupay.com</code> · <code>UbuntuPay#2026</code>
              <br />
              Support: <code>support@ubuntupay.com</code> · Finance: <code>finance@ubuntupay.com</code> — same password.
              <br />
              Payments are simulated in this environment and labelled as such.
            </div>
          ) : null}

          <div className="login-foot">
            Staff access is role-controlled and audited. Customer accounts cannot open this dashboard.
          </div>
        </div>
      </section>
    </div>
  );
}
