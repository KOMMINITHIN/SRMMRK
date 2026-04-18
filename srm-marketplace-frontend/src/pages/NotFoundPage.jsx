import { Link } from 'react-router-dom'

export default function NotFoundPage() {
  return (
    <section className="state-panel">
      <h1>404</h1>
      <p>This lane does not exist in SRM Bazaar.</p>
      <Link to="/" className="primary-link">
        Back to home
      </Link>
    </section>
  )
}