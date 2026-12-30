import { useState } from 'react'
import { Navigate, Route, Routes, useNavigate } from 'react-router-dom'
import AppShell from '../components/AppShell'
import { WaitOverlay } from '../components/WaitScreen'
import Overview from './Overview'
import Reviews from './Reviews'
import Rules from './Rules'
import ReviewDetail from './ReviewDetail'
import Repositories from './Repositories'
import { DataSourceContext } from '../lib/dataSource'
import { beat } from '../lib/motion'
import { createDemoSource, demoUser } from '../lib/demoSource'

/** The real app screens, running on sample data under /demo. */
export default function DemoApp({ runMs }: { runMs?: number }) {
  const [source] = useState(() => createDemoSource(runMs))
  const [leaving, setLeaving] = useState(false)
  const navigate = useNavigate()

  const exit = async () => {
    setLeaving(true)
    await beat()
    navigate('/')
  }

  return (
    <DataSourceContext.Provider value={source}>
      <Routes>
        <Route
          element={
            <AppShell
              user={demoUser}
              signOutLabel="Exit demo"
              extraLink={{ to: '/walkthrough', label: 'Walkthrough' }}
              onSignOut={exit}
              notice="Demo with sample data only. Nothing is sent to GitHub or an AI model."
            />
          }
        >
          <Route path="dashboard" element={<Overview />} />
          <Route path="reviews" element={<Reviews />} />
          <Route path="rules" element={<Rules />} />
          <Route path="reviews/:id" element={<ReviewDetail />} />
          <Route path="repositories" element={<Repositories />} />
        </Route>
        <Route path="*" element={<Navigate to="/demo/dashboard" replace />} />
      </Routes>
      {leaving && <WaitOverlay title="Leaving the demo" />}
    </DataSourceContext.Provider>
  )
}
