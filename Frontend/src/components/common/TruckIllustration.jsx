import movingTruckHero from '../../MovingTruck-hero-svg.svg';

export default function TruckIllustration() {
  return (
    <img
      className="hero-illustration"
      src={movingTruckHero}
      alt="RouteFlow delivery truck travelling through the city"
      fetchPriority="high"
    />
  );
}
