import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import Logo from '../components/Logo.jsx';

export default function Login() {
  const { signIn, session } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (session) navigate('/', { replace: true });
  }, [session, navigate]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await signIn(email, password);
    } catch (err) {
      setError(err.message === 'Invalid login credentials' ? 'E-mail ou senha inválidos.' : err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-screen">
      <div className="login-box panel">
        <Logo height={40} />
        <p className="muted" style={{ margin: '10px 0 20px' }}>
          Horas, gastos e faturas dos seus projetos, do escritório ao chão de fábrica.
        </p>
        <form onSubmit={handleSubmit}>
          <div className="field">
            <label htmlFor="email">E-mail</label>
            <input
              id="email"
              type="email"
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div className="field">
            <label htmlFor="password">Senha</label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          {error && <p className="error-text">{error}</p>}
          <button type="submit" className="primary block" disabled={loading} style={{ marginTop: 4 }}>
            {loading ? 'Entrando…' : 'Entrar'}
          </button>
        </form>
        <p style={{ margin: '16px 0 0', textAlign: 'center', fontSize: 13 }}>
          <a href="/ajuda" onClick={(e) => { e.preventDefault(); navigate('/ajuda'); }}>
            Manual e dúvidas
          </a>
        </p>
      </div>
    </div>
  );
}
