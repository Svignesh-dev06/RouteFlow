export default function FreightRoutePreview() {
  return (
    <div className="hero-route-preview" role="img" aria-label="A clear shipment journey from pickup through transit to delivery">
      <div className="route-preview-heading">
        <div>
          <span className="route-preview-kicker">ROUTEFLOW NETWORK</span>
          <h2>Every shipment, in view.</h2>
        </div>
        <span className="route-preview-icon"><i className="bi bi-broadcast-pin" /></span>
      </div>

      <div className="route-preview-map" aria-hidden="true">
        <svg viewBox="0 0 560 250" preserveAspectRatio="xMidYMid meet">
          <path className="route-map-grid" d="M0 50h560M0 100h560M0 150h560M0 200h560M70 0v250M140 0v250M210 0v250M280 0v250M350 0v250M420 0v250M490 0v250" />
          <path className="route-map-road" d="M48 193c83-13 105-93 186-83s81 65 145 38 93-91 137-83" />
          <path className="route-map-line" d="M48 193c83-13 105-93 186-83s81 65 145 38 93-91 137-83" />
          <circle className="route-map-node" cx="48" cy="193" r="8" />
          <circle className="route-map-node route-map-node-active" cx="379" cy="148" r="9" />
          <circle className="route-map-node route-map-node-destination" cx="516" cy="65" r="8" />
          <circle className="route-map-pulse" cx="379" cy="148" r="16" />
        </svg>
        <span className="route-map-label route-map-origin">Pickup</span>
        <span className="route-map-label route-map-current">In transit</span>
        <span className="route-map-label route-map-destination">Delivery</span>
      </div>

      <div className="route-preview-footer">
        <span><i className="bi bi-shield-check" /> Verified carrier network</span>
        <span><i className="bi bi-clock-history" /> Milestone updates</span>
      </div>
    </div>
  );
}
