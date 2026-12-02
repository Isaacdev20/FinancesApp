import { PixelOceanBackground } from './components/PixelOceanBackground.tsx'

export default function App() {
  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
  }

  return (
    <>
      <PixelOceanBackground />

      <main>
        <div id="backgroundLogin">
          <form id="loginBox" onSubmit={handleSubmit}>
            <div className="login-header">
              <span className="login-badge" aria-hidden="true">
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
                  <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                </svg>
              </span>
              <h1>Login de Usuário</h1>
              <p className="login-subtitle">Acesse seu painel de finanças</p>
            </div>

            <div className="input-group">
              <label htmlFor="email">E-mail</label>
              <input
                type="email"
                id="email"
                name="email"
                placeholder="seu@email.com"
                autoComplete="email"
                required
              />
            </div>

            <div className="input-group">
              <label htmlFor="senha">Senha</label>
              <input
                type="password"
                id="senha"
                name="senha"
                placeholder="••••••••"
                autoComplete="current-password"
                required
              />
            </div>

            <button type="submit" id="buttonLogin">
              Entrar
            </button>
          </form>
        </div>
      </main>
    </>
  )
}
