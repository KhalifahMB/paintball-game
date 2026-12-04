import React from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import Home from './pages/Home.jsx'
import Game from './pages/Game.jsx'

export default function App() {
  return (
    <div className="min-h-[100dvh] bg-[#BFE6F5] font-body">
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/m/:matchId" element={<Game />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  )
}
