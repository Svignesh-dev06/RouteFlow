import BrandLoader from './BrandLoader';

export default function Loader({ text = '' }) {
  return (
    <div className="d-flex justify-content-center align-items-center py-5" style={{ minHeight: '70vh', width: '100%' }}>
      <BrandLoader text={text} />
    </div>
  );
}
