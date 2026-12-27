import Icon from './Icon'
import { faEye, faEyeSlash, faFloppyDisk, faPlus, faTrash, faUserPlus, faXmark } from '@fortawesome/free-solid-svg-icons'
import { useState } from 'react'

const uid = () => Math.random().toString(36).slice(2, 10)
const newKey = () => ({ id: uid(), name: '', value: '' })
const newAccount = () => ({ id: uid(), label: '', keys: [newKey()] })

export default function Editor({ app, onSave, onClose }) {
  const [name, setName] = useState(app.name || '')
  const [tags, setTags] = useState(app.tags?.join(', ') || '')
  const [accounts, setAccounts] = useState(() => app.accounts || [newAccount()])
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const patch = (id, change) => setAccounts(list => list.map(a => a.id === id ? { ...a, ...(typeof change === 'function' ? change(a) : change) } : a))
  const setKey = (aid, kid, field, value) => patch(aid, a => ({ keys: a.keys.map(k => k.id === kid ? { ...k, [field]: value } : k) }))

  const submit = async e => {
    e.preventDefault()
    setBusy(true); setError('')
    try {
      await onSave({
        id: app.id,
        name: name.trim(),
        tags: [...new Set(tags.split(',').map(t => t.trim().toLowerCase()).filter(Boolean))],
        accounts: accounts.map(a => ({ ...a, label: a.label.trim(), keys: a.keys.map(k => ({ ...k, name: k.name.trim() })) })),
      })
    } catch (err) { setError(err.message); setBusy(false) }
  }

  return (
    <div className="fixed inset-0 z-10 overflow-y-auto bg-ink/60 p-4">
      <form onSubmit={submit} className="card mx-auto max-w-lg space-y-3">
        <h2 className="text-lg font-bold">{app.id ? 'Edit app' : 'Add app'}</h2>
        <input className="input" aria-label="App name" placeholder="App name (Gemini, ElevenLabs, ImgBB)" required pattern=".*\S.*" value={name} onChange={e => setName(e.target.value)} />
        <input className="input" aria-label="Tags" placeholder="Tags, comma separated (ai, voice)" value={tags} onChange={e => setTags(e.target.value)} />
        {accounts.map(a => (
          <fieldset key={a.id} className="space-y-2 rounded-md border border-slate-300 p-3">
            <input className="input" aria-label="Account" placeholder="Account name, email or number (optional)" value={a.label} onChange={e => patch(a.id, { label: e.target.value })} />
            {a.keys.map(k => (
              <div key={k.id} className="flex items-center gap-2">
                <div className="grid flex-1 gap-2 sm:grid-cols-2">
                  <input className="input" aria-label="Key name" placeholder="Key name (API key)" required pattern=".*\S.*" value={k.name} onChange={e => setKey(a.id, k.id, 'name', e.target.value)} />
                  <input className="input" aria-label="Secret code" placeholder="Secret code" type={show ? 'text' : 'password'} autoComplete="new-password" required value={k.value} onChange={e => setKey(a.id, k.id, 'value', e.target.value)} />
                </div>
                {a.keys.length > 1 && <button type="button" aria-label="Remove key" onClick={() => patch(a.id, x => ({ keys: x.keys.filter(y => y.id !== k.id) }))}><Icon i={faXmark} /></button>}
              </div>
            ))}
            <div className="flex justify-between text-sm">
              <button type="button" className="text-cobalt" onClick={() => patch(a.id, x => ({ keys: [...x.keys, newKey()] }))}><Icon i={faPlus} /> Add key</button>
              {accounts.length > 1 && <button type="button" className="text-red-700" onClick={() => setAccounts(list => list.filter(x => x.id !== a.id))}><Icon i={faTrash} /> Remove account</button>}
            </div>
          </fieldset>
        ))}
        <button type="button" className="ghost w-full" onClick={() => setAccounts(list => [...list, newAccount()])}><Icon i={faUserPlus} /> Add account</button>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={show} onChange={e => setShow(e.target.checked)} /> <Icon i={show ? faEye : faEyeSlash} /> Show secrets</label>
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        <div className="flex justify-end gap-2">
          <button type="button" className="ghost" onClick={onClose}><Icon i={faXmark} /> Cancel</button>
          <button className="btn" disabled={busy}><Icon i={faFloppyDisk} /> {busy ? 'Saving…' : 'Save'}</button>
        </div>
      </form>
    </div>
  )
}
