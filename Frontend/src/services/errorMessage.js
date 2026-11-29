export default function errorMessage(error, fallback) {
  if (error.response?.data?.message) return error.response.data.message;
  if (error.request) return 'Unable to reach the server. Check that the backend is running.';
  return fallback;
}
