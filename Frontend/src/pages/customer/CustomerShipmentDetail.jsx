import { useEffect, useState, useCallback } from 'react';
import { Link, useParams } from 'react-router-dom';
import { cancelMyShipment, getMyShipmentById } from '../../services/customerPortalService';
import StatusBadge from '../../components/common/StatusBadge';
import ShipmentTimeline from '../../components/common/ShipmentTimeline';
import ShipmentRouteOverview from '../../components/common/ShipmentRouteOverview';
import Loader from '../../components/common/Loader';
import ConfirmModal from '../../components/common/ConfirmModal';
import errorMessage from '../../services/errorMessage';

export default function CustomerShipmentDetail() {
  const { id } = useParams();
  const [shipment, setShipment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showCancel, setShowCancel] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    getMyShipmentById(id)
      .then(({ data }) => setShipment(data.data))
      .catch((err) => setError(errorMessage(err, 'Failed to load shipment details.')))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    getMyShipmentById(id)
      .then(({ data }) => setShipment(data.data))
      .catch((err) => setError(errorMessage(err, 'Failed to load shipment details.')))
      .finally(() => setLoading(false));
  }, [id]);

  const handleCancel = async () => {
    setCancelling(true);
    try {
      await cancelMyShipment(id, 'Cancelled by customer');
      setShowCancel(false);
      load();
    } catch (err) {
      setError(errorMessage(err, 'Unable to cancel shipment.'));
    } finally {
      setCancelling(false);
    }
  };

  if (loading) return <Loader />;
  if (error) return <div className="alert alert-danger">{error}</div>;
  if (!shipment) return null;

  return (
    <>
      <div className="page-header d-flex flex-wrap justify-content-between align-items-center gap-2">
        <div>
          <div className="d-flex align-items-center gap-2">
            <h4 className="mb-0">Shipment {shipment.trackingId}</h4>
            <StatusBadge status={shipment.status} />
          </div>
          <p className="text-muted small mb-0">Booked on {new Date(shipment.createdAt).toLocaleString()}</p>
        </div>
        <div className="d-flex gap-2">
          <Link to="/customer/shipments" className="btn btn-outline-secondary btn-sm">Back to List</Link>
          <Link to={`/track/${shipment.trackingId}`} className="btn btn-outline-primary btn-sm">Public Tracking Link</Link>
          {['pending', 'accepted'].includes(shipment.status) && (
            <button className="btn btn-danger btn-sm" onClick={() => setShowCancel(true)}>Cancel Booking</button>
          )}
        </div>
      </div>

      <div className="row g-4">
        <div className="col-lg-8">
          <div className="rf-card p-4 mb-4">
            <h6 className="fw-bold mb-3">Live Progress &amp; Timeline</h6>
            <ShipmentRouteOverview pickup={shipment.pickupAddress} currentLocation={shipment.currentLocation} delivery={shipment.deliveryAddress} />
            <ShipmentTimeline status={shipment.status} timeline={shipment.timeline} />
          </div>
        </div>

        <div className="col-lg-4">
          <div className="rf-card p-4 mb-4">
            <h6 className="fw-bold pb-2 border-bottom mb-3">Route &amp; Cargo</h6>
            <div className="small d-grid gap-2">
              <div><span className="text-muted d-block">Pickup Address</span><strong>{shipment.pickupAddress}</strong></div>
              <div><span className="text-muted d-block">Delivery Address</span><strong>{shipment.deliveryAddress}</strong></div>
              <hr className="my-1" />
              <div className="d-flex justify-content-between"><span className="text-muted">Service</span><span className="text-capitalize fw-semibold">{shipment.serviceType?.replace(/_/g, ' ')}</span></div>
              <div className="d-flex justify-content-between"><span className="text-muted">Weight</span><span className="fw-semibold">{shipment.weightKg} kg</span></div>
              <div className="d-flex justify-content-between"><span className="text-muted">Estimated Cost</span><span className="fw-bold text-primary">₹{shipment.estimatedCost || 0}</span></div>
              <div className="d-flex justify-content-between"><span className="text-muted">Current Location</span><span>{shipment.currentLocation || 'Origin'}</span></div>
            </div>
          </div>

          <div className="rf-card p-4">
            <h6 className="fw-bold pb-2 border-bottom mb-3">Carrier &amp; Dispatch</h6>
            <div className="small d-grid gap-2">
              <div>
                <span className="text-muted d-block">Logistics Provider</span>
                <strong>{shipment.provider?.companyName || 'Awaiting carrier assignment'}</strong>
                {shipment.provider?.phone && <div className="text-muted">{shipment.provider.phone}</div>}
              </div>
              {shipment.driver && (
                <div>
                  <span className="text-muted d-block">Assigned Driver</span>
                  <strong>{shipment.driver.name}</strong> ({shipment.driver.phone})
                </div>
              )}
              {shipment.vehicle && (
                <div>
                  <span className="text-muted d-block">Assigned Vehicle</span>
                  <strong>{shipment.vehicle.registrationNumber}</strong> &bull; {shipment.vehicle.brand} {shipment.vehicle.model}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <ConfirmModal
        show={showCancel}
        title="Cancel Shipment"
        message="Cancel this shipment booking? This cannot be undone."
        onConfirm={handleCancel}
        onCancel={() => setShowCancel(false)}
        loading={cancelling}
      />
    </>
  );
}
