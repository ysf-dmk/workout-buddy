import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { useAuth } from './auth/AuthContext.jsx'
import AppShell from './components/AppShell.jsx'
import { Loading } from './components/ui.jsx'
import { Login, Register, Welcome } from './pages/Auth.jsx'
import Onboarding from './pages/Onboarding.jsx'
import Today from './pages/Today.jsx'
import Train from './pages/Train.jsx'
import ActiveWorkout from './pages/ActiveWorkout.jsx'
import { History, WorkoutDetail, WorkoutSummary } from './pages/History.jsx'
import { ExerciseProgress, Progress } from './pages/Progress.jsx'
import { ExerciseDetail, Library } from './pages/Library.jsx'
import Nutrition from './pages/Nutrition.jsx'
import { Buddy, BuddyWorkout } from './pages/Buddy.jsx'
import Notifications from './pages/Notifications.jsx'
import Coach from './pages/Coach.jsx'
import Settings from './pages/Settings.jsx'
import More from './pages/More.jsx'
import NotFound from './pages/NotFound.jsx'

const Admin = lazy(() => import('./pages/Admin.jsx'))

function RequireAuth ({ children, needsProfile = true }) {
  const { status, profile } = useAuth()
  const location = useLocation()
  if (status === 'loading') return <Loading />
  if (status === 'guest') return <Navigate to='/welcome' replace state={{ from: location.pathname }} />
  if (needsProfile && !profile) return <Navigate to='/onboarding' replace />
  return children
}

function GuestOnly ({ children }) {
  const { status } = useAuth()
  if (status === 'loading') return <Loading />
  if (status === 'ready') return <Navigate to='/' replace />
  return children
}

export default function App () {
  const { user } = useAuth()
  return (
    <Routes>
      <Route path='/welcome' element={<GuestOnly><Welcome /></GuestOnly>} />
      <Route path='/login' element={<GuestOnly><Login /></GuestOnly>} />
      <Route path='/register' element={<GuestOnly><Register /></GuestOnly>} />
      <Route path='/onboarding' element={<RequireAuth needsProfile={false}><Onboarding /></RequireAuth>} />
      <Route element={<RequireAuth><AppShell /></RequireAuth>}>
        <Route index element={<Today />} />
        <Route path='train' element={<Train />} />
        <Route path='workout' element={<ActiveWorkout />} />
        <Route path='history' element={<History />} />
        <Route path='history/:id' element={<WorkoutDetail />} />
        <Route path='history/:id/summary' element={<WorkoutSummary />} />
        <Route path='progress' element={<Progress />} />
        <Route path='progress/:exerciseId' element={<ExerciseProgress />} />
        <Route path='library' element={<Library />} />
        <Route path='library/:id' element={<ExerciseDetail />} />
        <Route path='nutrition' element={<Nutrition />} />
        <Route path='buddy' element={<Buddy />} />
        <Route path='buddy/workouts/:id' element={<BuddyWorkout />} />
        <Route path='notifications' element={<Notifications />} />
        <Route path='coach' element={<Coach />} />
        <Route path='settings' element={<Settings />} />
        <Route path='more' element={<More />} />
        {user?.role === 'admin' && <Route path='admin' element={<Suspense fallback={<Loading />}><Admin /></Suspense>} />}
        <Route path='*' element={<NotFound />} />
      </Route>
    </Routes>
  )
}
