/**
 * Centralized API base URL configuration.
 * - Defaults to relative '/api' (works automatically with Vite local proxy and Vercel serverless functions).
 * - Can be overridden via VITE_API_BASE_URL (e.g. 'https://your-backend.onrender.com/api') when hosting backend separately.
 */
export const API_BASE = (import.meta.env.VITE_API_BASE_URL as string)?.replace(/\/+$/, '') || '/api';
