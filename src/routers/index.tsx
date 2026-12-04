import { Navigate, Route, Routes } from 'react-router-dom'
import { Dialogs } from '@/components/Dialogs'
import { MotionSync } from '@/components/MotionSync'
import { Home } from '@/pages/Home'
import { Learn } from '@/pages/Learn'
import { LearnGuide } from '@/pages/LearnGuide'
import { LearnLesson } from '@/pages/LearnLesson'
import { LearnRecord } from '@/pages/LearnRecord'
import { MatchReview } from '@/pages/MatchReview'
import { Play } from '@/pages/Play'

export function AppRoutes() {
  return (
    <>
      <MotionSync />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/play" element={<Play />} />
        <Route path="/review" element={<MatchReview />} />
        <Route path="/learn" element={<Learn />} />
        <Route path="/learn/guide" element={<LearnGuide />} />
        <Route path="/learn/lesson/:id" element={<LearnLesson />} />
        <Route path="/learn/record/:id" element={<LearnRecord />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <Dialogs />
    </>
  )
}
