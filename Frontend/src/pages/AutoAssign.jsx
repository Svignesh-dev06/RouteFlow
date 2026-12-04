import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { getAutoAssignOptions, autoAssignShipment } from '../services/autoAssignService';
import Loader from '../components/common/Loader';
import StatusBadge from '../components/common/StatusBadge';
import errorMessage from '../services/errorMessage';

const EMPTY_ASSIGN = { providerId: '', driverId: '', vehicleId: '', routeId: '' };

export default function AutoAssign() {
  const navigate = useNavigate();
  const { id: shipmentId } = useParams();

  const [shipment, setShipment] = useState(null);
  const [providers, setProviders] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [form, setForm] = useState(EMPTY_ASSIGN);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    let active = true;
    getAutoAssignOptions(shipmentId)
      .then(({ data }) => {
        if (!active) return;
        const options = data.data;
        setShipment(options.shipment || null);
        setProviders(options.suggestedProviders || []);
        setDrivers(options.availableDrivers || []);
        setVehicles(options.availableVehicles || []);
        setRoutes(options.availableRoutes || []);
      })
      .catch((err) => {
        if (active) setError(errorMessage(err, 'Failed to load assignment options.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [shipmentId]);

  const handleAssign = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      await autoAssignShipment(shipmentId, {
        providerId: form.providerId || null,
        driverId: form.driverId || null,
        vehicleId: form.vehicleId || null,
        routeId: form.routeId || null,
      });
      setSuccess('Shipment auto-assigned successfully!');
      setTimeout(() => navigate('/provider/shipments'), 1500);
    } catch (err) {
      setError(errorMessage(err, 'Failed to auto-assign shipment.'));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Loader text="Loading assignment options..." />;

  if (!shipment) {
    return (
      <div className="text-center py-5">
        <div className="empty-state">
          <i className="bi bi-exclamation-triangle text-warning d-block mb-3" style={{ fontSize: '3rem' }} />
          <h5>Shipment Not Found</h5>
          <p className="text-muted">The requested shipment could not be located.</p>
          <button className="btn btn-primary" onClick={() => navigate('/provider/shipments')}>
            Back to Shipments
          </button>
        
        </div>
      </div>
    );
  }
  return (
    <>
      <div className="page-header d-flex justify-content-between align-items-center">
        <div>
          <h4 className="mb-1">Auto-Assign Shipment</h4>
          <p className="text-muted small mb-0">
            Smart-dispatch {shipment.trackingId} with recommended provider, driver, vehicle, and route.
          </p>
        </div>
        <StatusBadge status={shipment.status} />
      </div>

      {error && <div className="alert alert-danger">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <div className="row g-4">
        <div className="col-lg-4">
          <div className="card h-100">
            <div className="card-header bg-light fw-semibold">Shipment Details</div>
            <div className="card-body">
              <div className="mb-3">
                <label className="form-label small text-muted">Tracking ID</label>
                <code className="text-primary fw-semibold d-block">{shipment.trackingId}</code>
              </div>
              <div className="mb-3">
                <label className="form-label small text-muted">Customer</label>
                <div className="fw-semibold d-block">{shipment.customer?.name || '—'}</div>
                <div className="text-muted small">{shipment.customer?.phone || ''}</div>
              </div>
              <div className="mb-3">
                <label className="form-label small text-muted">Pickup → Delivery</label>
                <div className="small d-block">{shipment.pickupAddress}</div>
                <div className="text-muted small">→ {shipment.deliveryAddress}</div>
              </div>
              <div className="mb-3">
                <label className="form-label small text-muted">Service Type</label>
                <span className="badge bg-secondary text-capitalize">{shipment.serviceType?.replace(/_/g, ' ')}</span>
              </div>
              <div className="mb-3">
                <label className="form-label small text-muted">Weight</label>
                <div className="fw-semibold d-block">{shipment.weightKg} kg</div>
              </div>
              <div className="mb-0">
                <label className="form-label small text-muted">Estimated Cost</label>
                <div className="fw-semibold d-block">₹{shipment.estimatedCost || 0}</div>
              </div>
            </div>
          </div>
        </div>

        <div className="col-lg-8">
          <div className="card h-100">
            <div className="card-header bg-light fw-semibold">Assign Fleet & Route</div>
            <div className="card-body">
              <form onSubmit={handleAssign}>
                <div className="row g-3">
                  <div className="col-md-6">
                    <label className="form-label small fw-semibold">Logistics Provider <span className="text-danger">*</span></label>
                    <select className="form-select form-select-sm" value={form.providerId} onChange={(e) => setForm({ ...form, providerId: e.target.value })}>
                      <option value="">— Select Provider —</option>
                      {providers.map((p) => (
                        <option key={p._id} value={p._id}>{p.companyName} ({p.city}) — ₹{p.baseRatePerKg}/kg</option>
                      ))}
                    </select>
                  </div>
                  <div className="col-md-6">
                    <label className="form-label small fw-semibold">Driver</label>
                    <select className="form-select form-select-sm" value={form.driverId} onChange={(e) => setForm({ ...form, driverId: e.target.value })}>
                      <option value="">— Unassigned —</option>
                      {drivers.map((d) => (
                        <option key={d._id} value={d._id}>{d.name} — {d.availability}</option>
                      ))}
                    </select>
                    <div className="form-text text-muted small">Select an available driver from fleet</div>
                  </div>
                  <div className="col-md-6">
                    <label className="form-label small fw-semibold">Vehicle</label>
                    <select className="form-select form-select-sm" value={form.vehicleId} onChange={(e) => setForm({ ...form, vehicleId: e.target.value })}>
                      <option value="">— Unassigned —</option>
                      {vehicles.map((v) => (
                        <option key={v._id} value={v._id}>{v.registrationNumber} — {v.brand} {v.model} ({v.capacityKg} kg)</option>
                      ))}
                    </select>
                    <div className="form-text text-muted small">Select an active vehicle from fleet</div>
                  </div>
                  <div className="col-md-6">
                    <label className="form-label small fw-semibold">Route</label>
                    <select className="form-select form-select-sm" value={form.routeId} onChange={(e) => setForm({ ...form, routeId: e.target.value })}>
                      <option value="">— None —</option>
                      {routes.map((r) => (
                        <option key={r._id} value={r._id}>{r.name}: {r.source} → {r.destination} ({r.distanceKm} km)</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="mt-4 d-grid gap-2">
                  <button type="submit" className="btn btn-primary btn-lg" disabled={saving || !form.providerId}>
                    {saving ? 'Assigning...' : 'Auto-Assign Shipment'}
                  </button>
                  <button type="button" className="btn btn-outline-secondary" onClick={() => navigate('/provider/shipments')}>Cancel</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}