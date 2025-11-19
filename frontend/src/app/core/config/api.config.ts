/**
 * Configuration de l'API
 * Modifiez cette valeur selon votre environnement
 */
export const API_CONFIG = {
  // URL de base de l'API backend
  baseUrl: 'http://localhost:8000',
  
  // Endpoints
  endpoints: {
    auth: '/api/auth',
    admin: '/api/admin',
    director: '/api/director',
    student: '/api/student',
    teacher: '/api/teacher'
  }
};

/**
 * Construire une URL complète pour un endpoint
 */
export function getApiUrl(endpoint: string): string {
  return `${API_CONFIG.baseUrl}${endpoint}`;
}

