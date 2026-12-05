import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { Dialogs } from '@/components/Dialogs'
import { MotionSync } from '@/components/MotionSync'
import { Home } from '@/pages/Home'
import { Lobby } from '@/pages/Lobby'
import { Play } from '@/pages/Play'

const Learn = lazy(() => import('@/pages/Learn').then((mod) => ({ default: mod.Learn })))
const LearnGuide = lazy(() => import('@/pages/LearnGuide').then((mod) => ({ default: mod.LearnGuide })))
const LearnLesson = lazy(() => import('@/pages/LearnLesson').then((mod) => ({ default: mod.LearnLesson })))
const LearnRecord = lazy(() => import('@/pages/LearnRecord').then((mod) => ({ default: mod.LearnRecord })))
const MatchReview = lazy(() => import('@/pages/MatchReview').then((mod) => ({ default: mod.MatchReview })))
const CheckersHome = lazy(() => import('@/pages/CheckersHome').then((mod) => ({ default: mod.CheckersHome })))
const CheckersPlay = lazy(() => import('@/pages/CheckersPlay').then((mod) => ({ default: mod.CheckersPlay })))
const CheckersLearn = lazy(() => import('@/pages/CheckersLearn').then((mod) => ({ default: mod.CheckersLearn })))
const CheckersLesson = lazy(() => import('@/pages/CheckersLesson').then((mod) => ({ default: mod.CheckersLesson })))
const CheckersRecord = lazy(() => import('@/pages/CheckersRecord').then((mod) => ({ default: mod.CheckersRecord })))
const CheckersReview = lazy(() => import('@/pages/CheckersReview').then((mod) => ({ default: mod.CheckersReview })))
const XiangqiHome = lazy(() => import('@/pages/XiangqiHome').then((mod) => ({ default: mod.XiangqiHome })))
const XiangqiPlay = lazy(() => import('@/pages/XiangqiPlay').then((mod) => ({ default: mod.XiangqiPlay })))
const XiangqiLearn = lazy(() => import('@/pages/XiangqiLearn').then((mod) => ({ default: mod.XiangqiLearn })))
const XiangqiLesson = lazy(() => import('@/pages/XiangqiLesson').then((mod) => ({ default: mod.XiangqiLesson })))
const XiangqiReview = lazy(() => import('@/pages/XiangqiReview').then((mod) => ({ default: mod.XiangqiReview })))

export function AppRoutes() {
  return (
    <>
      <MotionSync />
      <Suspense fallback={<main className="scene-bg grid h-svh place-items-center text-muted">正在打开…</main>}>
        <Routes>
          <Route path="/" element={<Lobby />} />
          <Route path="/gomoku" element={<Home />} />
          <Route path="/xiangqi" element={<XiangqiHome />} />
          <Route path="/xiangqi/play" element={<XiangqiPlay />} />
          <Route path="/xiangqi/learn" element={<XiangqiLearn />} />
          <Route path="/xiangqi/learn/:id" element={<XiangqiLesson />} />
          <Route path="/xiangqi/review" element={<XiangqiReview />} />
          <Route path="/play" element={<Play />} />
          <Route path="/review" element={<MatchReview />} />
          <Route path="/learn" element={<Learn />} />
          <Route path="/learn/guide" element={<LearnGuide />} />
          <Route path="/learn/lesson/:id" element={<LearnLesson />} />
          <Route path="/learn/record/:id" element={<LearnRecord />} />
          <Route path="/checkers" element={<CheckersHome />} />
          <Route path="/checkers/play" element={<CheckersPlay />} />
          <Route path="/checkers/learn" element={<CheckersLearn />} />
          <Route path="/checkers/learn/:id" element={<CheckersLesson />} />
          <Route path="/checkers/record/:id" element={<CheckersRecord />} />
          <Route path="/checkers/review" element={<CheckersReview />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
      <Dialogs />
    </>
  )
}
