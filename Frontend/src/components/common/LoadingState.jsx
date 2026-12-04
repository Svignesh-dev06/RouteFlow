import Loader from './Loader';

export default function LoadingState({ text = 'Loading data...' }) {
  return <Loader text={text} />;
}
