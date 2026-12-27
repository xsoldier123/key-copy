import { lazy, Suspense, useEffect, useState } from 'react'
import { onAuthStateChanged } from 'firebase/auth'
import { auth } from './firebase'
import Auth from './Auth'
const Vault = lazy(() => import('./Vault'))

export default function App() {
  const [user, setUser] = useState()
  useEffect(() => onAuthStateChanged(auth, setUser), [])
  if (user === undefined) return <p className="p-8">Loading…</p>
  return user ? <Suspense fallback={<p className="p-8">Loading…</p>}><Vault key={user.uid} user={user} /></Suspense> : <Auth />
}
