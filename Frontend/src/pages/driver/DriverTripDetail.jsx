import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  getDriverTripById,
  updateDriverTripStatus,
  uploadDriverDeliveryProof,
} from '../../services/driverPortalService';
import PageHeader from '../../components/common/PageHeader';
import StatusBadge from '../../components/common/StatusBadge';
import ShipmentRouteOverview from '../../components/common/ShipmentRouteOverview';
import ShipmentTimeline from '../../components/common/ShipmentTimeline';
import LoadingState from '../../components/common/LoadingState';
import ErrorState from '../../components/common/ErrorState';
import errorMessage from '../../services/errorMessage';

export default function DriverTripDetail() {
  const { id } = useParams();
  const [trip, setTrip] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [locationInput, setLocationInput] = useState('');
  const [noteInput, setNoteInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const load = () => {
    setLoading(true);
    getDriverTripById(id)
      .then(({ data }) => {
        setTrip(data.data);
        setLocationInput(data.data?.currentLocation || '');
      })
      .catch((err) => setError(errorMessage(err, 'Failed to load trip details.')))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    let active = true;
    getDriverTripById(id)
      .then(({ data }) => {
        if (!active) return;
        setTrip(data.data);
        setLocationInput(data.data?.currentLocation || '');
      })
      .catch((err) => { if (active) setError(errorMessage(err, 'Failed to load trip details.')); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id]);

  const handleTransition = async (nextStatus, customNote) => {
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      const { data } = await updateDriverTripStatus(id, {
        status: nextStatus,
        currentLocation: locationInput,
        note: customNote || noteInput,
      });
      setTrip(data.data);
      setNoteInput('');
      setSuccess(`Trip updated${nextStatus ? ` to ${nextStatus.replace(/_/g, ' ')}` : ''}.`);
    } catch (err) {
      setError(errorMessage(err, 'Failed to update trip.'));
    } finally {
      setSaving(false);
    }
  };

  const handlePodUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const formData = new FormData();
    formData.append('deliveryProof', file);
    setUploading(true);
    setError('');
    setSuccess('');
    try {
      await uploadDriverDeliveryProof(id, formData);
      setSuccess('Proof of delivery uploaded and trip marked as Delivered.');
      e.target.value = '';
      load();
    } catch (err) {
      setError(errorMessage(err, 'Failed to upload proof of delivery.'));
    } finally {
      setUploading(false);
    }
  };

  if (loading) return <LoadingState text="Loading trip console..." />;
  if (!trip) return <ErrorState message={error || 'Trip not found'} />;

  return (
    <>
      <PageHeader
        eyebrow="Trip Console"
        title={`Trip ${trip.trackingId}`}
        subtitle={`Carrier: ${trip.provider?.companyName || 'Assigned Provider'} · Cargo: ${trip.weightKg} kg`}
        actions={
          <div className="d-flex align-items-center gap-2">
            <StatusBadge status={trip.status} />
            <Link to="/driver/trips" className="btn btn-outline-secondary btn-sm">Back to Trips</Link>
          </div>
        }
      />

      <ErrorState message={error} />
      {success && <div className="alert alert-success py-2 small">{success}</div>}

      <div className="row g-4">
        <div className="col-lg-7">
          <div className="rf-card p-4 mb-4">
            <h6 className="fw-bold mb-3">Route &amp; Milestones</h6>
            <ShipmentRouteOverview
              pickup={trip.pickupAddress}
              currentLocation={trip.currentLocation}
              delivery={trip.deliveryAddress}
            />

            {/* Primary Mobile-Friendly Step Actions */}
            <div className="d-flex flex-wrap gap-2 mt-4">
              {trip.status === 'accepted' && (
                <button type="button" className="btn btn-primary" disabled={saving} onClick={() => handleTransition('picked_up', 'Pickup verified by driver')}>
                  <i className="bi bi-box-seam me-1" />Confirm Pickup
                </button>
              )}
              {trip.status === 'picked_up' && (
                <button type="button" className="btn btn-primary" disabled={saving} onClick={() => handleTransition('in_transit', 'Departed pickup facility')}>
                  <i className="bi bi-play-fill me-1" />Start Trip
                </button>
              )}
              {trip.status === 'in_transit' && (
                <button type="button" className="btn btn-primary" disabled={saving} onClick={() => handleTransition('out_for_delivery', 'Out for final delivery')}>
                  <i className="bi bi-truck me-1" />Mark Out for Delivery
                </button>
              )}
              {['in_transit', 'out_for_delivery', 'picked_up'].includes(trip.status) && (
                <button type="button" className="btn btn-success" disabled={saving} onClick={() => handleTransition('delivered', 'Delivery confirmed by driver')}>
                  <i className="bi bi-check2-circle me-1" />Confirm Delivery
                </button>
              )}
            </div>
          </div>

          {/* Checkpoint / Location Form */}
          <div className="rf-card p-4 mb-4">
            <h6 className="fw-bold mb-3">Post Checkpoint / Status Update</h6>
            <div className="row g-3">
              <div className="col-md-6">
                <label className="form-label">Current Location / Highway Hub</label>
                <input
                  className="form-control"
                  value={locationInput}
                  onChange={(e) => setLocationInput(e.target.value)}
                  placeholder="e.g. NH48 Toll Plaza, Hubli"
                />
              </div>
              <div className="col-md-6">
                <label className="form-label">Driver Note</label>
                <input
                  className="form-control"
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  placeholder="Checkpoint or traffic note"
                />
              </div>
              <div className="col-12">
                <button type="button" className="btn btn-outline-primary btn-sm" disabled={saving} onClick={() => handleTransition(undefined, noteInput)}>
                  <i className="bi bi-geo-alt me-1" />Save Location Checkpoint
                </button>
              </div>
            </div>
          </div>

          {/* Proof of Delivery */}
          <div className="rf-card p-4">
            <h6 className="fw-bold mb-2">Proof of Delivery (POD)</h6>
            <p className="text-muted small mb-3">
              Upload a signed delivery receipt or photo (JPEG, PNG, PDF up to 10MB).
            </p>
            <input
              type="file"
              accept=".jpg,.jpeg,.png,.pdf"
              className="form-control form-control-sm"
              onChange={handlePodUpload}
              disabled={uploading}
            />
            {trip.deliveryProof?.originalName && (
              <div className="mt-2 small text-success fw-semibold">
                <i className="bi bi-file-earmark-check me-1" />
                Uploaded: {trip.deliveryProof.originalName}
              </div>
            )}
          </div>
        </div>

        <div className="col-lg-5">
          <div className="rf-card p-4 mb-4">
            <h6 className="fw-bold pb-2 border-bottom mb-3">Contacts &amp; Equipment</h6>
            <div className="small d-grid gap-2">
              <div><span className="text-muted d-block">Customer</span><strong>{trip.customer?.name || '—'}</strong> ({trip.customer?.phone || 'N/A'})</div>
              <div><span className="text-muted d-block">Assigned Vehicle</span><strong>{trip.vehicle ? `${trip.vehicle.registrationNumber} · ${trip.vehicle.brand} ${trip.vehicle.model}` : 'Not assigned'}</strong></div>
              <div><span className="text-muted d-block">Assigned Route</span><strong>{trip.route ? `${trip.route.name} (${trip.route.distanceKm} km)` : 'Standard dispatch'}</strong></div>
              <div><span className="text-muted d-block">Description</span><span>{trip.description || 'Commercial cargo'}</span></div>
            </div>
          </div>

          <div className="rf-card p-4">
            <ShipmentTimeline status={trip.status} timeline={trip.timeline} />
          </div>
        </div>
      </div>
    </>
  );
}
