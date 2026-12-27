import Icon from './Icon'
import { faArrowLeft, faCircleQuestion, faPaperPlane, faRightToBracket, faUserPlus } from '@fortawesome/free-solid-svg-icons'
import { faGoogle } from '@fortawesome/free-brands-svg-icons'
import Install from './Install'
import { useState } from 'react'
import { createUserWithEmailAndPassword, sendPasswordResetEmail, signInWithEmailAndPassword, signInWithPopup } from 'firebase/auth'
import { auth, google } from './firebase'

const titles = { login: 'Log in', signup: 'Create account', forgot: 'Reset password' }

export default function Auth() {
  const [mode, setMode] = useState('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)

  const run = async (action, done = '') => {
    setBusy(true); setMsg('')
    try { await action(); setMsg(done) }
    catch (err) { setMsg(err.code?.replace('auth/', '').replaceAll('-', ' ') || err.message) }
    setBusy(false)
  }
  const submit = e => {
    e.preventDefault()
    if (mode === 'login') run(() => signInWithEmailAndPassword(auth, email, password))
    else if (mode === 'signup') run(() => createUserWithEmailAndPassword(auth, email, password))
    else run(() => sendPasswordResetEmail(auth, email), 'If that email has an account, a reset link is on its way.')
  }
  const go = next => { setMsg(''); setMode(next) }

  return (
    <main className="mx-auto max-w-sm px-4 py-16">
      <h1 className="flex items-center gap-2 text-3xl font-bold"><img src="/icon.svg" alt="" className="size-8" />Key Copy</h1>
      <h2 className="mb-6 text-lg">{titles[mode]}</h2>
      <form onSubmit={submit} className="space-y-3">
        <input className="input" type="email" aria-label="Email" placeholder="Email" required value={email} onChange={e => setEmail(e.target.value)} />
        {mode !== 'forgot' && <input className="input" type="password" aria-label="Password" placeholder="Password" required minLength={6} value={password} onChange={e => setPassword(e.target.value)} />}
        <button className="btn w-full" disabled={busy}><Icon i={mode === 'forgot' ? faPaperPlane : mode === 'signup' ? faUserPlus : faRightToBracket} /> {mode === 'forgot' ? 'Send reset link' : titles[mode]}</button>
      </form>
      {mode !== 'forgot' && <button className="ghost mt-3 w-full" disabled={busy} onClick={() => run(() => signInWithPopup(auth, google))}><Icon i={faGoogle} /> Continue with Google</button>}
      {msg && <p role="status" className="mt-3 text-sm">{msg}</p>}
      <div className="mt-6 flex justify-between text-sm text-cobalt">
        <button onClick={() => go(mode === 'login' ? 'signup' : 'login')}><Icon i={mode === 'login' ? faUserPlus : faArrowLeft} /> {mode === 'login' ? 'Create account' : 'Back to log in'}</button>
        {mode === 'login' && <button onClick={() => go('forgot')}><Icon i={faCircleQuestion} /> Forgot password?</button>}
      </div>
      <Install className="ghost mt-6 w-full" />
    </main>
  )
}
