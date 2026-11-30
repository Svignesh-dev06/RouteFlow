import { useEffect, useState, useCallback } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { getProviderShipments, updateProviderShipment } from '../../services/providerPortalService';
import { getDrivers } from '../../services/driverService';
import { getVehicles } from '../../services/vehicleService';
import { getRoutes } from '../../services/routeService';
import StatusBadge from '../../components/common/StatusBadge';
import ShipmentTimeline from '../../components/common/ShipmentTimeline';
import Loader from '../../components/common/Loader';
import errorMessage from '../../services/errorMessage';

const STATUS_OPTIONS = [
  { value: 'accepted', label: 'Accepted' },
  { value: 'picked_up', label: 'Picked Up' },
  { value: 'in_transit', label: 'In Transit' },
  { value: 'out_for_delivery', label: 'Out for Delivery' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'cancelled', label: 'Cancelled' },
];

export default function ProviderShipments({ historyOnly = false }) {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [shipments, setShipments] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(searchParams.get('q') || '');
  const [statusFilter, setStatusFilter] = useState('');
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(null);
  const [viewing, setViewing] = useState(null);
  const [form, setForm] = useState({ status: '', driver: '', vehicle: '', route: '', currentLocation: '', note: '' });
  const [saving, setSaving] = useState(false);

  const visibleShipments = shipments.filter((shipment) =>
    (!historyOnly || ['delivered', 'cancelled', 'rejected'].includes(shipment.status))
    && (!statusFilter || shipment.status === statusFilter)
    && (!search.trim() || [
      shipment.trackingId,
      shipment.pickupAddress,
      shipment.deliveryAddress,
      shipment.customer?.name,
    ].some((value) => value?.toLowerCase().includes(search.trim().toLowerCase())))
  );

  const load = useCallback(() => {
    setLoading(true);
    setError('');
    Promise.all([
      getProviderShipments({ status: statusFilter || undefined, search: search || undefined }),
      getDrivers(),
      getVehicles(),
      getRoutes(),
    ])
      .then(([sRes, dRes, vRes, rRes]) => {
        setShipments(sRes.data.data || []);
        setDrivers(dRes.data.data || []);
        setVehicles(vRes.data.data || []);
        setRoutes(rRes.data.data || []);
      })
      .catch((err) => setError(errorMessage(err, 'Failed to load shipments.')))
      .finally(() => setLoading(false));
  }, [statusFilter, search]);

  useEffect(() => {
    let active = true;
    Promise.all([
      getProviderShipments({ status: statusFilter || undefined, search: search || undefined }),
      getDrivers(),
      getVehicles(),
      getRoutes(),
    ])
      .then(([sRes, dRes, vRes, rRes]) => {
        if (!active) return;
        setShipments(sRes.data.data || []);
        setDrivers(dRes.data.data || []);
        setVehicles(vRes.data.data || []);
        setRoutes(rRes.data.data || []);
      })
      .catch((err) => { if (active) setError(errorMessage(err, 'Failed to load shipments.')); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [statusFilter, search]);

  const openManage = (s) => {
    setEditing(s);
    setForm({
      status: s.status === 'pending' ? 'accepted' : s.status,
      driver: s.driver?._id || '',
      vehicle: s.vehicle?._id || '',
      route: s.route?._id || '',
      currentLocation: s.currentLocation || '',
      note: '',
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateProviderShipment(editing._id, {
        status: form.status,
        driver: form.driver || null,
        vehicle: form.vehicle || null,
        route: form.route || null,
        currentLocation: form.currentLocation,
        note: form.note,
      });
      setEditing(null);
      load();
    } catch (err) {
      setError(errorMessage(err, 'Failed to update shipment.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="page-header">
        <h4 className="mb-1">{historyOnly ? 'Shipment History' : 'Assigned Shipments'}</h4>
        <p className="text-muted small mb-0">
          {historyOnly
            ? 'Review completed and closed shipments with their recorded delivery timelines.'
            : 'Assign drivers, vehicles, and routes, and update live delivery progress.'}
        </p>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      <div className="table-card card">
        <div className="card-header d-flex flex-wrap gap-2 justify-content-between align-items-center">
          <strong className="small">Shipments ({visibleShipments.length})</strong>
          <div className="d-flex gap-2 flex-wrap">
            <select className="form-select form-select-sm" style={{ width: 165 }} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="">All Statuses</option>
              {STATUS_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
            <input className="form-control form-control-sm search-box" placeholder="Search tracking or address..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
        </div>

        <div className="table-responsive">
          {loading ? (
            <Loader />
          ) : visibleShipments.length === 0 ? (
            <div className="empty-state">
              <i className="bi bi-box-seam d-block" />
              No shipments found.
            </div>
          ) : (
            <table className="table table-hover mb-0">
              <thead>
                <tr>
                  <th>Tracking ID</th>
                  <th>Customer</th>
                  <th>Pickup → Delivery</th>
                  <th>Driver &amp; Vehicle</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {visibleShipments.map((s) => (
                  <tr key={s._id}>
                    <td><code className="text-primary fw-semibold">{s.trackingId}</code></td>
                    <td className="small">
                      <div className="fw-semibold">{s.customer?.name || '—'}</div>
                      <div className="text-muted">{s.customer?.phone || ''}</div>
                    </td>
                    <td className="small">
                      <div className="text-truncate" style={{ maxWidth: 230 }}>{s.pickupAddress}</div>
                      <div className="text-muted text-truncate" style={{ maxWidth: 230 }}>→ {s.deliveryAddress}</div>
                    </td>
                    <td className="small">
                      <div>{s.driver?.name || <span className="text-muted">No driver</span>}</div>
                      <div className="text-muted">{s.vehicle?.registrationNumber || 'No vehicle'}</div>
                    </td>
                    <td><StatusBadge status={s.status} /></td>
                    <td>
                      <div className="d-flex gap-1">
                        {!historyOnly && (
                          <>
                            {s.status === 'pending' && !s.provider ? (
                              <button className="btn btn-outline-success action-btn" onClick={() => navigate(`/provider/shipments/${s._id}/auto-assign`)}>
                                <i className="bi bi-magic me-1" />Auto-Assign
                              </button>
                            ) : (
                              <button className="btn btn-outline-primary action-btn" onClick={() => openManage(s)}>Dispatch / Update</button>
                            )}
                            {s.status === 'delivered' && !s.deliveryProof ? (
                              <button className="btn btn-outline-info action-btn ms-1" onClick={() => navigate(`/provider/shipments/${s._id}/delivery-proof`)}>
                                <i className="bi bi-file-earmark-text me-1" />Add Proof
                              </button>
                            ) : null}
                            <button className="btn btn-outline-secondary action-btn" onClick={() => setViewing(s)}>Timeline</button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Dispatch & Progress Modal */}
      {editing && (
        <div className="modal show d-block" style={{ background: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-dialog-centered modal-lg">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">Dispatch &amp; Progress: {editing.trackingId}</h5>
                <button className="btn-close" onClick={() => setEditing(null)} />
              </div>
              <form onSubmit={handleSave}>
                <div className="modal-body">
                  <div className="row g-3">
                    <div className="col-md-6">
                      <label className="form-label small fw-semibold">Shipment Status</label>
                      <select className="form-select form-select-sm" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                        {STATUS_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                      </select>
                    </div>
                    <div className="col-md-6">
                      <label className="form-label small fw-semibold">Current Location / Hub</label>
                      <input className="form-control form-control-sm" placeholder="e.g. Pune Transit Hub" value={form.currentLocation} onChange={(e) => setForm({ ...form, currentLocation: e.target.value })} />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label small fw-semibold">Assign Driver</label>
                      <select className="form-select form-select-sm" value={form.driver} onChange={(e) => setForm({ ...form, driver: e.target.value })}>
                        <option value="">— Unassigned —</option>
                        {drivers.map((d) => <option key={d._id} value={d._id}>{d.name} ({d.availability})</option>)}
                      </select>
                    </div>
                    <div className="col-md-4">
                      <label className="form-label small fw-semibold">Assign Vehicle</label>
                      <select className="form-select form-select-sm" value={form.vehicle} onChange={(e) => setForm({ ...form, vehicle: e.target.value })}>
                        <option value="">— Unassigned —</option>
                        {vehicles.map((v) => <option key={v._id} value={v._id}>{v.registrationNumber} ({v.type})</option>)}
                      </select>
                    </div>
                    <div className="col-md-4">
                      <label className="form-label small fw-semibold">Assign Route</label>
                      <select className="form-select form-select-sm" value={form.route} onChange={(e) => setForm({ ...form, route: e.target.value })}>
                        <option value="">— None —</option>
                        {routes.map((r) => <option key={r._id} value={r._id}>{r.name}</option>)}
                      </select>
                    </div>
                    <div className="col-12">
                      <label className="form-label small fw-semibold">Timeline Update Note</label>
                      <textarea className="form-control form-control-sm" rows={2} placeholder="e.g. Dispatched from Bengaluru hub with driver Vikram" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
                    </div>
                  </div>
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => setEditing(null)}>Cancel</button>
                  <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>{saving ? 'Updating...' : 'Save Update'}</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Timeline Modal */}
      {viewing && (
        <div className="modal show d-block" style={{ background: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-dialog-centered modal-lg">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">Timeline: {viewing.trackingId}</h5>
                <button className="btn-close" onClick={() => setViewing(null)} />
              </div>
              <div className="modal-body">
                <ShipmentTimeline status={viewing.status} timeline={viewing.timeline} />
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
