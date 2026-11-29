import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="d-flex flex-column align-items-center justify-content-center vh-100 bg-light text-center p-4">
      <i className="bi bi-compass fs-1 text-primary mb-2" />
      <h1 className="display-4 fw-bold text-dark">404</h1>
      <p className="text-muted mb-4">The route or page you requested could not be found.</p>
      <div className="d-flex gap-2">
        <Link to="/" className="btn btn-primary btn-sm px-4">Go to Home</Link>
        <Link to="/track" className="btn btn-outline-secondary btn-sm px-4">Track Shipment</Link>
      </div>
    </div>
  );
}
