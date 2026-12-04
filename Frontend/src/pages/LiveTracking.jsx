import { useEffect, useMemo, useState, useCallback } from 'react';
import { getAdminShipments } from '../services/adminService';
import { getMyShipments } from '../services/customerPortalService';
import { getProviderShipments } from '../services/providerPortalService';
import { initSocket, joinShipmentRoom, getSocket, isSocketAvailable } from '../services/socketService';
import { useAuth } from '../context/useAuth';
import errorMessage from '../services/errorMessage';
import Loader from '../components/common/Loader';
import StatusBadge from '../components/common/StatusBadge';
import ShipmentTimeline from '../components/common/ShipmentTimeline';
import ShipmentRouteOverview from '../components/common/ShipmentRouteOverview';
import PageHeader from '../components/common/PageHeader';

const TERMINAL_STATUSES = ['delivered', 'cancelled', 'rejected'];
const SHIPMENT_REQUESTS = {
  customer: getMyShipments,
  provider: getProviderShipments,
  admin: getAdminShipments,
  manager: getAdminShipments,
};
const STALE_THRESHOLD_MS = 2 * 60 * 60 * 1000;

export default function LiveTracking() {
  const { user } = useAuth();
  const [shipments, setShipments] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [liveUpdates, setLiveUpdates] = useState({});
  const [socketConnected, setSocketConnected] = useState(false);
  const request = SHIPMENT_REQUESTS[user?.role];

  const loadShipments = useCallback(() => {
    let active = true;
    if (!request) return undefined;
    request()
      .then(({ data }) => {
        if (active) setShipments(data.data || []);
      })
      .catch((err) => {
        if (active) setError(errorMessage(err, 'Unable to load shipment tracking data.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [request]);

  useEffect(() => loadShipments(), [loadShipments]);

  useEffect(() => {
    if (!user?._id) return;
    const socket = initSocket(user._id);
    if (!socket) return;

    const onConnect = () => setSocketConnected(true);
    const onDisconnect = () => setSocketConnected(false);

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('connect_error', onDisconnect);

    socket.on('shipment-status-changed', (data) => {
      setLiveUpdates((prev) => ({
        ...prev,
        [data.shipmentId]: { ...prev[data.shipmentId], status: data.status, message: data.message, time: new Date() },
      }));
      loadShipments();
    });

    socket.on('location-updated', (data) => {
      setLiveUpdates((prev) => ({
        ...prev,
        [data.shipmentId]: { ...prev[data.shipmentId], currentLocation: data.currentLocation, time: new Date() },
      }));
      setShipments((prev) =>
        prev.map((s) => (s._id === data.shipmentId ? { ...s, currentLocation: data.currentLocation } : s))
      );
    });

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('connect_error', onDisconnect);
      socket.off('shipment-status-changed');
      socket.off('location-updated');
    };
  }, [user?._id, loadShipments]);

  const joinShipment = useCallback((shipmentId) => {
    const socket = getSocket();
    if (socket) joinShipmentRoom(socket, shipmentId);
  }, []);

  useEffect(() => {
    if (selectedId) joinShipment(selectedId);
  }, [selectedId, joinShipment]);

  const activeShipments = useMemo(
    () => shipments.filter((shipment) => !TERMINAL_STATUSES.includes(shipment.status)),
    [shipments]
  );

  const filteredShipments = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return activeShipments;
    return activeShipments.filter((shipment) =>
      [
        shipment.trackingId,
        shipment.currentLocation,
        shipment.pickupAddress,
        shipment.deliveryAddress,
        shipment.customer?.name,
        shipment.provider?.companyName,
      ].some((value) => value?.toLowerCase().includes(query))
    );
  }, [activeShipments, search]);

  const selectedShipment =
    filteredShipments.find((shipment) => shipment._id === selectedId) ||
    filteredShipments[0] ||
    null;

  const lastTimelineEvent = selectedShipment?.timeline?.[selectedShipment.timeline.length - 1];
  const lastTimestamp = liveUpdates[selectedShipment?._id]?.time || lastTimelineEvent?.timestamp || selectedShipment?.updatedAt;
  const parsedTime = lastTimestamp ? new Date(lastTimestamp).getTime() : NaN;
  const lastUpdatedText = Number.isFinite(parsedTime) ? new Date(parsedTime).toLocaleString() : 'No timestamps recorded';
  const [renderNow] = useState(() => Date.now());
  const isStale = Number.isFinite(parsedTime) && renderNow - parsedTime > STALE_THRESHOLD_MS;

  if (!request) {
    return <div className="alert alert-warning" role="alert">Shipment tracking is unavailable for this account.</div>;
  }
  if (loading) return <Loader text="Loading shipment locations..." />;

  const socketActive = socketConnected || isSocketAvailable();

  return (
    <>
      <PageHeader
        eyebrow="Dispatch Visibility"
        title="Live Shipment Tracking"
        subtitle="Monitor active shipments using carrier and driver reported checkpoints."
        actions={
          <div className="d-flex flex-wrap align-items-center gap-2">
            <span className={`badge ${socketActive ? 'bg-success-subtle text-success' : 'bg-secondary-subtle text-secondary'} px-3 py-2`}>
              <i className={`bi ${socketActive ? 'bi-broadcast' : 'bi-arrow-repeat'} me-1`} />
              {socketActive ? 'Socket.IO Connected' : 'Standard Sync (No Live Socket)'}
            </span>
            <div className="tracking-count-chip">
              <span className="tracking-live-dot" />
              {activeShipments.length} active
            </div>
          </div>
        }
      />

      {error && <div className="alert alert-danger" role="alert">{error}</div>}

      <div className="live-tracking-layout">
        <section className="table-card live-tracking-list" aria-label="Active shipments">
          <div className="card-header">
            <div className="fw-bold small mb-2">Active Shipments</div>
            <div className="input-group input-group-sm">
              <span className="input-group-text"><i className="bi bi-search text-muted" /></span>
              <input
                type="search"
                className="form-control"
                placeholder="Search ID, location or route"
                aria-label="Search active shipments"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
          </div>
          {filteredShipments.length === 0 ? (
            <div className="empty-state">
              <i className="bi bi-radar" />
              {activeShipments.length === 0 ? 'There are no active shipments to track.' : 'No shipments match your search.'}
            </div>
          ) : (
            <div className="live-tracking-items">
              {filteredShipments.map((shipment) => (
                <button
                  type="button"
                  key={shipment._id}
                  className={`live-tracking-item${selectedShipment?._id === shipment._id ? ' active' : ''}`}
                  onClick={() => setSelectedId(shipment._id)}
                >
                  <span className="d-flex justify-content-between align-items-center gap-2">
                    <strong>{shipment.trackingId}</strong>
                    <StatusBadge status={shipment.status} />
                  </span>
                  <span className="live-tracking-route">
                    <span className="text-truncate">{shipment.pickupAddress || 'Pickup not provided'}</span>
                    <span className="text-truncate">→ {shipment.deliveryAddress || 'Delivery not provided'}</span>
                  </span>
                  <span className="small text-muted text-truncate">
                    <i className="bi bi-geo-alt me-1" />
                    {shipment.currentLocation || 'Awaiting checkpoint'}
                    {liveUpdates[shipment._id] && (
                      <span className="badge bg-success text-white ms-2" style={{ fontSize: '0.6rem' }}>Live</span>
                    )}
                  </span>
                </button>
              ))}
            </div>
          )}
        </section>

        <div className="live-tracking-detail">
          {!selectedShipment ? (
            <div className="rf-card empty-state">
              <i className="bi bi-map" />
              Select an active shipment to inspect its latest reported route and timeline.
            </div>
          ) : (
            <>
              <section className="rf-card p-4 mb-3">
                <div className="d-flex flex-wrap justify-content-between align-items-start gap-3 mb-3">
                  <div>
                    <div className="small text-muted">Tracking Number</div>
                    <h5 className="fw-bold mb-1">{selectedShipment.trackingId}</h5>
                    <div className="small text-muted">
                      Carrier: {selectedShipment.provider?.companyName || 'Pending carrier assignment'}
                    </div>
                  </div>
                  <div className="text-end">
                    <StatusBadge status={selectedShipment.status} />
                    <div className="small text-muted mt-1">Updated: {lastUpdatedText}</div>
                  </div>
                </div>

                {isStale && (
                  <div className="alert alert-warning py-2 small d-flex align-items-center gap-2 mb-3">
                    <i className="bi bi-exclamation-triangle-fill" />
                    <span>
                      Stale location warning: No location or status update has been reported for over 2 hours.
                    </span>
                  </div>
                )}

                <ShipmentRouteOverview
                  pickup={selectedShipment.pickupAddress}
                  currentLocation={selectedShipment.currentLocation}
                  delivery={selectedShipment.deliveryAddress}
                />

                {/* Authorized Vehicle & Driver Info */}
                {(selectedShipment.vehicle || selectedShipment.driver) && (
                  <div className="row g-3 mt-2">
                    {selectedShipment.vehicle && (
                      <div className="col-md-6">
                        <div className="p-3 rounded border small" style={{ background: 'var(--color-surface-subtle)' }}>
                          <div className="text-muted text-uppercase fw-bold" style={{ fontSize: '0.68rem' }}>Assigned Vehicle</div>
                          <div className="fw-semibold mt-1">
                            {selectedShipment.vehicle.registrationNumber} &bull; {selectedShipment.vehicle.brand} {selectedShipment.vehicle.model}
                          </div>
                          <div className="text-muted text-capitalize">{selectedShipment.vehicle.type}</div>
                        </div>
                      </div>
                    )}
                    {selectedShipment.driver && (
                      <div className="col-md-6">
                        <div className="p-3 rounded border small" style={{ background: 'var(--color-surface-subtle)' }}>
                          <div className="text-muted text-uppercase fw-bold" style={{ fontSize: '0.68rem' }}>Assigned Driver</div>
                          <div className="fw-semibold mt-1">{selectedShipment.driver.name}</div>
                          <div className="text-muted">{selectedShipment.driver.phone || 'Contact via provider'}</div>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <div className="tracking-update-note mt-3">
                  <i className="bi bi-info-circle me-2" />
                  Location reflects the latest verified carrier or driver report—no synthetic GPS coordinates are fabricated.
                </div>
              </section>

              <section className="rf-card p-4">
                <div className="d-flex justify-content-between align-items-center gap-2 mb-2">
                  <h6 className="fw-bold mb-0">Shipment Timeline</h6>
                  <span className="small text-muted">Last event: {lastUpdatedText}</span>
                </div>
                <ShipmentTimeline status={selectedShipment.status} timeline={selectedShipment.timeline} />
              </section>
            </>
          )}
        </div>
      </div>
    </>
  );
}
