import { Routes, Route } from 'react-router'
import Home from './pages/Home'
import Login from "./pages/Login"
import Dashboard from "./pages/Dashboard"
import Workspace from "./pages/Workspace"
import Compete from "./pages/Compete"
import NotFound from "./pages/NotFound"

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<Login />} />
      <Route path="/dashboard" element={<Dashboard />} />
      <Route path="/project/:id" element={<Workspace />} />
      <Route path="/compete" element={<Compete />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}
