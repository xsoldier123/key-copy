import { useEffect, useState } from 'react'
import { signOut } from 'firebase/auth'
import { deleteField, doc, onSnapshot, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore'
import { auth, db } from './firebase'
import Editor from './Editor'

export default function Vault({ user }) {
  const [apps, setApps] = useState(null)
  const [query, setQuery] = useState('')
  const [editing, setEditing] = useState(null)
  const [copied, setCopied] = useState('')
  const [error, setError] = useState('')
  // One document per user. Each field in it is one app.
  const appsDoc = () => doc(db, 'key-copy', 'users', user.uid, 'apps')

  useEffect(() => onSnapshot(
    appsDoc(),
    snap => setApps(Object.entries(snap.data() || {}).map(([id, app]) => ({ id, ...app })).sort((a, b) => a.name.localeCompare(b.name))),
    err => setError(err.message),
  ), [user.uid])

  const save = async ({ id, ...data }) => {
    if (apps.some(a => a.id !== id && a.name.toLowerCase() === data.name.toLowerCase()))
      throw new Error('This app already exists. Edit it to add an account or key.')
    await setDoc(appsDoc(), { [id || Date.now().toString(36)]: { ...data, updatedAt: serverTimestamp() } }, { merge: true })
    setEditing(null)
  }
  const remove = app => {
    if (confirm(`Delete ${app.name} and all its keys?`))
      updateDoc(appsDoc(), { [app.id]: deleteField() }).catch(err => setError(err.message))
  }
  const copy = async key => {
    try {
      await navigator.clipboard.writeText(key.value)
      setCopied(key.id)
      setTimeout(() => setCopied(c => (c === key.id ? '' : c)), 1500)
    } catch { setError('Copy was blocked. Open the app on localhost or HTTPS.') }
  }

  const term = query.trim().toLowerCase()
  const shown = apps?.filter(a => [a.name, ...a.tags].some(t => t.toLowerCase().includes(term)))

  return (
    <main className="mx-auto max-w-2xl p-4">
      <header className="mb-4 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Key Copy</h1>
        <button className="ghost" title={user.email} onClick={() => signOut(auth)}>Log out</button>
      </header>
      <div className="mb-4 flex gap-2">
        <input className="input" type="search" aria-label="Search" placeholder="Search app name or tag" value={query} onChange={e => setQuery(e.target.value)} />
        <button className="btn shrink-0" disabled={!apps} onClick={() => setEditing({})}>Add app</button>
      </div>
      {error && <p role="alert" className="mb-3 text-red-700">{error}</p>}
      {!apps && !error && <p>Loading…</p>}
      {shown?.length === 0 && <p>{term ? 'No apps or tags match.' : 'No keys yet. Add your first app.'}</p>}
      <ul className="space-y-4">
        {shown?.map(app => (
          <li key={app.id} className="card">
            <div className="flex items-center gap-2">
              <h2 className="min-w-0 flex-1 truncate text-xl font-bold">{app.name}</h2>
              <button className="ghost" onClick={() => setEditing(app)}>Edit</button>
              <button className="ghost text-red-700" onClick={() => remove(app)}>Delete</button>
            </div>
            {app.accounts.map((account, i) => (
              <section key={account.id} className="mt-3 overflow-hidden rounded-md border-2 border-cobalt/30">
                <div className="flex justify-between gap-3 bg-cobalt/10 px-3 py-2 text-sm">
                  <h3 className="min-w-0 truncate font-bold">{account.label || `Account ${i + 1}`}</h3>
                  <span className="shrink-0">{account.keys.length} {account.keys.length === 1 ? 'key' : 'keys'}</span>
                </div>
                <ul className="divide-y divide-slate-200">
                  {account.keys.map(key => (
                    <li key={key.id} className="flex items-center gap-3 px-3 py-2">
                      <span className="min-w-0 flex-1 truncate">{key.name}</span>
                      <button className="btn w-24 shrink-0" aria-label={`Copy ${key.name} ${account.label}`} onClick={() => copy(key)}>{copied === key.id ? 'Copied' : 'Copy'}</button>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </li>
        ))}
      </ul>
      {editing && <Editor app={editing} onSave={save} onClose={() => setEditing(null)} />}
    </main>
  )
}
