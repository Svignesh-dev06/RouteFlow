export default function ShipmentRouteOverview({ pickup, currentLocation, delivery }) {
  const stops = [
    { label: 'Pickup', location: pickup || 'Pickup not provided', icon: 'bi-circle-fill', state: 'origin' },
    {
      label: currentLocation ? 'Last reported location' : 'Current location',
      location: currentLocation || 'No location update reported',
      icon: 'bi-truck',
      state: 'current',
    },
    { label: 'Delivery', location: delivery || 'Delivery not provided', icon: 'bi-geo-alt-fill', state: 'destination' },
  ];

  return (
    <div className="shipment-route-overview" aria-label="Shipment route overview">
      <div className="route-overview-caption">
        <span className="fw-semibold">Route overview</span>
        <span className="small text-muted">Reported locations · not to scale</span>
      </div>
      <div className="route-overview-line" aria-hidden="true">
        <span className="route-overview-dash" />
      </div>
      <div className="route-overview-stops">
        {stops.map((stop) => (
          <div className={`route-overview-stop ${stop.state}`} key={stop.state}>
            <span className="route-overview-marker">
              <i className={`bi ${stop.icon}`} />
            </span>
            <span className="route-overview-label">{stop.label}</span>
            <span className="route-overview-location">{stop.location}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
