import { useEffect, useMemo, useState, useCallback } from 'react';
import { getAdminShipments } from '../services/adminService';
import { getMyShipments } from '../services/customerPortalService';
import { getProviderShipments } from '../services/providerPortalService';
import { initSocket, joinShipmentRoom, updateLocation, getSocket, disconnectSocket } from '../services/socketService';
import { useAuth } from '../context/useAuth';
import errorMessage from '../services/errorMessage';
import Loader from '../components/common/Loader';
import StatusBadge from '../components/common/StatusBadge';
import ShipmentTimeline from '../components/common/ShipmentTimeline';
import ShipmentRouteOverview from '../components/common/ShipmentRouteOverview';

const TERMINAL_STATUSES = ['delivered', 'cancelled', 'rejected'];
const SHIPMENT_REQUESTS = {
  customer: getMyShipments,
  provider: getProviderShipments,
  admin: getAdminShipments,
  manager: getAdminShipments,
};

export default function LiveTracking() {
  const { user } = useAuth();
  const [shipments, setShipments] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [liveUpdates, setLiveUpdates] = useState({});
  const request = SHIPMENT_REQUESTS[user?.role];

  const loadShipments = useCallback(() => {
    let active = true;
    if (!request) return;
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

  useEffect(() => {
    const cleanup = loadShipments();
    return cleanup;
  }, [loadShipments]);

  // Socket.io real-time connection
  useEffect(() => {
    if (!user?._id) return;

    const socket = initSocket(user._id);

    // Listen for shipment status changes
    socket.on('shipment-status-changed', (data) => {
      setLiveUpdates((prev) => ({
        ...prev,
        [data.shipmentId]: { ...prev[data.shipmentId], status: data.status, message: data.message, time: new Date() },
      }));
      // Refresh shipment list to reflect status change
      loadShipments();
    });

    // Listen for location updates
    socket.on('location-updated', (data) => {
      setLiveUpdates((prev) => ({
        ...prev,
        [data.shipmentId]: { ...prev[data.shipmentId], currentLocation: data.currentLocation, time: new Date() },
      }));
      // Update shipment in list
      setShipments((prev) => prev.map((s) => {
        if (s._id === data.shipmentId) {
          return { ...s, currentLocation: data.currentLocation };
        }
        return s;
      }));
    });

    return () => {
      socket.off('shipment-status-changed');
      socket.off('location-updated');
      // Don't disconnect on cleanup - socket persists across page navigation
    };
  }, [user?._id, loadShipments]);

  const joinShipment = useCallback((shipmentId) => {
    const socket = getSocket();
    if (socket) joinShipmentRoom(socket, shipmentId);
  }, []);

  const handleLocationUpdate = useCallback((shipmentId, location) => {
    const socket = getSocket();
    if (socket) {
      updateLocation(socket, { shipmentId, latitude: 0, longitude: 0, currentLocation: location });
    }
  }, []);

  // Join socket room when a shipment is selected
  useEffect(() => {
    if (selectedId) {
      joinShipment(selectedId);
    }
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
  const selectedShipment = filteredShipments.find((shipment) => shipment._id === selectedId)
    || filteredShipments[0]
    || null;
  const lastTimelineEvent = selectedShipment?.timeline?.[selectedShipment.timeline.length - 1];
  const lastUpdated = lastTimelineEvent?.timestamp && Number.isFinite(new Date(lastTimelineEvent.timestamp).getTime())
    ? new Date(lastTimelineEvent.timestamp).toLocaleString()
    : '';

  if (!request) {
    return <div className="alert alert-warning" role="alert">Shipment tracking is unavailable for this account.</div>;
  }
  if (loading) return <Loader text="Loading shipment locations..." />;

  return (
    <>
      <div className="page-header d-flex flex-wrap justify-content-between align-items-end gap-3">
        <div>
          <h4>Live Shipment Tracking</h4>
          <p className="text-muted small">Follow active shipments using their latest carrier-reported location and status history.</p>
        </div>
        <div className="tracking-count-chip">
          <span className="tracking-live-dot" />
          {activeShipments.length} active shipments
        </div>
      </div>

      {error && <div className="alert alert-danger" role="alert">{error}</div>}

      <div className="live-tracking-layout">
        <section className="table-card live-tracking-list" aria-label="Active shipments">
          <div className="card-header">
            <div className="fw-bold">Active shipments</div>
            <div className="input-group input-group-sm mt-3">
              <span className="input-group-text bg-white"><i className="bi bi-search text-muted" /></span>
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
                    <span>{shipment.pickupAddress || 'Pickup not provided'}</span>
                    <i className="bi bi-arrow-down-short" />
                    <span>{shipment.deliveryAddress || 'Delivery not provided'}</span>
                  </span>
                  <span className="small text-muted text-truncate">
                    <i className="bi bi-geo-alt me-1" />
                    {shipment.currentLocation || 'No location update reported'}
                    {liveUpdates[shipment._id] && (
                      <span className="badge bg-success text-white ms-1" style={{ fontSize: '0.6rem' }}>Live</span>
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
                <div className="d-flex flex-wrap justify-content-between align-items-start gap-3 mb-4">
                  <div>
                    <div className="small text-muted">Tracking number</div>
                    <h5 className="fw-bold mb-1">{selectedShipment.trackingId}</h5>
                    <div className="small text-muted">
                      {selectedShipment.provider?.companyName || 'Carrier assignment pending'}
                    </div>
                  </div>
                  <StatusBadge status={selectedShipment.status} />
                </div>
                <ShipmentRouteOverview
                  pickup={selectedShipment.pickupAddress}
                  currentLocation={selectedShipment.currentLocation}
                  delivery={selectedShipment.deliveryAddress}
                />
                <div className="tracking-update-note mt-3">
                  <i className="bi bi-info-circle me-2" />
                  {liveUpdates[selectedShipment._id] ? (
                    <>
                      <span className="badge bg-success text-white me-2" style={{ fontSize: '0.65rem' }}>Live Update</span>
                      Last update: {new Date(liveUpdates[selectedShipment._id].time).toLocaleTimeString()}
                    </>
                  ) : (
                    'Location is shown exactly as reported by the shipment record. GPS coordinates are not available here.'
                  )}
                </div>
              </section>

              <section className="rf-card p-4">
                <div className="d-flex justify-content-between align-items-center gap-2 mb-2">
                  <h6 className="fw-bold mb-0">Shipment timeline</h6>
                  <span className="small text-muted">
                    {lastUpdated
                      ? `Last event: ${lastUpdated}`
                      : 'No updates recorded'}
                  </span>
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
