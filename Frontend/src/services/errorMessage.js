export default function errorMessage(error, fallback) {
  if (error.response?.data?.message) return error.response.data.message;
  if (error.request) {
    return 'Unable to reach the API. Check the backend deployment, VITE_API_URL, and CORS_ORIGIN.';
  }
  return fallback;
}
