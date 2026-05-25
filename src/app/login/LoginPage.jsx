import { useNavigate } from 'react-router-dom'
import { Card } from '../../components/ui/Card.jsx'
import { Input } from '../../components/ui/Input.jsx'
import Button from '../../components/ui/Button.jsx'

export default function LoginPage() {
  const navigate = useNavigate()

  function handleSubmit(e) {
    e.preventDefault()
    navigate('/dashboard')
  }

  return (
    <Card className="w-full max-w-md">
      <div className="text-center mb-6">
        <div className="mx-auto h-12 w-12 rounded-2xl bg-hero text-white flex items-center justify-center font-bold text-lg mb-3">K</div>
        <h1 className="text-xl font-bold text-navy">Kokomo Admin</h1>
        <p className="text-sm text-text-muted">Sign in to the operations console</p>
      </div>
      <form className="space-y-3" onSubmit={handleSubmit}>
        <Input label="Email" type="email" placeholder="you@kokomoyc.com" required />
        <Input label="Password" type="password" placeholder="••••••••" required />
        <Button variant="primary" className="w-full" type="submit">Sign in</Button>
      </form>
      <p className="text-xs text-text-muted text-center mt-4">Phase 1 stub — auth wires up in Phase 2.</p>
    </Card>
  )
}
