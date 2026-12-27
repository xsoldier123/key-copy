import Icon from './Icon'
import { faCheck, faCopy, faKey, faMagnifyingGlass, faPen, faPlus, faRightFromBracket, faTrash, faUser } from '@fortawesome/free-solid-svg-icons'
import Install from './Install'
import { useEffect, useState } from 'react'
import { signOut } from 'firebase/auth'
import { deleteField, doc, getFirestore, onSnapshot, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore'
import { auth, app as firebaseApp } from './firebase'
import Editor from './Editor'

const db = getFirestore(firebaseApp)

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
    { includeMetadataChanges: true },
    snap => {
      const offline = 'You are offline. Connect to load your keys.'
      if (!snap.exists() && snap.metadata.fromCache) return setError(offline)
      setError(e => (e === offline ? '' : e))
      setApps(Object.entries(snap.data() || {}).map(([id, app]) => ({ id, ...app })).sort((a, b) => a.name.localeCompare(b.name)))
    },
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
        <h1 className="flex items-center gap-2 text-2xl font-bold"><img src="/icon.svg" alt="" className="size-8" />Key Copy</h1>
        <div className="flex gap-2"><Install className="ghost" /><button className="ghost" title={user.email} onClick={() => signOut(auth)}><Icon i={faRightFromBracket} /> Log out</button></div>
      </header>
      <div className="mb-4 flex gap-2">
        <div className="relative min-w-0 flex-1"><Icon i={faMagnifyingGlass} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input className="input pl-10" type="search" aria-label="Search" placeholder="Search app name or tag" value={query} onChange={e => setQuery(e.target.value)} /></div>
        <button className="btn shrink-0" disabled={!apps} onClick={() => setEditing({})}><Icon i={faPlus} /> Add app</button>
      </div>
      {error && <p role="alert" className="mb-3 text-red-700">{error}</p>}
      {!apps && !error && <p>Loading…</p>}
      {shown?.length === 0 && <p>{term ? 'No apps or tags match.' : 'No keys yet. Add your first app.'}</p>}
      <ul className="space-y-4">
        {shown?.map(app => (
          <li key={app.id} className="card">
            <div className="flex items-center gap-2">
              <h2 className="min-w-0 flex-1 truncate text-xl font-bold">{app.name}</h2>
              <button className="ghost" onClick={() => setEditing(app)} title="Edit"><Icon i={faPen} /> <span className="max-sm:sr-only">Edit</span></button>
              <button className="ghost text-red-700" onClick={() => remove(app)} title="Delete"><Icon i={faTrash} /> <span className="max-sm:sr-only">Delete</span></button>
            </div>
            {app.accounts.map((account, i) => (
              <section key={account.id} className="mt-3 overflow-hidden rounded-md border-2 border-cobalt/30">
                <div className="flex justify-between gap-3 bg-cobalt/10 px-3 py-2 text-sm">
                  <h3 className="min-w-0 truncate font-bold"><Icon i={faUser} /> {account.label || `Account ${i + 1}`}</h3>
                  <span className="shrink-0">{account.keys.length} {account.keys.length === 1 ? 'key' : 'keys'}</span>
                </div>
                <ul className="divide-y divide-slate-200">
                  {account.keys.map(key => (
                    <li key={key.id} className="flex items-center gap-3 px-3 py-2">
                      <span className="min-w-0 flex-1 truncate"><Icon i={faKey} /> {key.name}</span>
                      <button className="btn w-28 shrink-0" aria-label={`Copy ${key.name} ${account.label}`} onClick={() => copy(key)}><Icon i={copied === key.id ? faCheck : faCopy} /> {copied === key.id ? 'Copied' : 'Copy'}</button>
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
