# 🔗 Guide d'Intégration Frontend-Backend

Ce document explique comment le frontend Angular communique avec le backend Node.js.

## 📡 Configuration de l'API

### Fichier de configuration
Le frontend utilise un fichier centralisé pour la configuration de l'API :
- **Fichier** : `src/app/core/config/api.config.ts`
- **URL par défaut** : `http://localhost:8000`

### Modifier l'URL de l'API

Si votre backend tourne sur un autre port ou une autre adresse, modifiez :

```typescript
// src/app/core/config/api.config.ts
export const API_CONFIG = {
  baseUrl: 'http://localhost:8000', // Changez ici
  // ...
};
```

## 🔐 Authentification

### Flux d'authentification

1. **Login** : L'utilisateur se connecte via `/api/auth/login`
2. **Token JWT** : Le backend retourne un token JWT
3. **Stockage** : Le token est stocké dans `localStorage`
4. **Interception** : Le `TokenInterceptor` ajoute automatiquement le token à toutes les requêtes

### Token Interceptor

Le `TokenInterceptor` est configuré dans `app.config.ts` et :
- Détecte automatiquement le token dans `localStorage`
- Ajoute le header `Authorization: Bearer <token>` à toutes les requêtes HTTP
- Fonctionne pour toutes les routes protégées

### Error Interceptor

L'`ErrorInterceptor` gère automatiquement :
- **401 (Unauthorized)** : Déconnecte l'utilisateur et redirige vers `/auth/login`
- **403 (Forbidden)** : Affiche une erreur dans la console
- Toutes les autres erreurs sont propagées aux composants

## 🛣️ Routes API

### Authentification
- `POST /api/auth/login` - Connexion
- `POST /api/auth/register` - Inscription
- `GET /api/auth/me` - Profil utilisateur

### Admin (`/api/admin/*`)
- Gestion des utilisateurs
- Gestion des événements
- Référentiels

### Director (`/api/director/*`)
- Statistiques
- Emplois du temps
- Conflits
- Rattrapages

### Student (`/api/student/*`)
- Emploi du temps
- Absences
- Notes
- Messages

### Teacher (`/api/teacher/*`)
- Emploi du temps
- Absences
- Rattrapages
- Messages

## 🔄 Services Frontend

### AuthService
- **Fichier** : `src/app/core/auth/services/auth.service.ts`
- **URL** : Configurée directement dans le service (`http://localhost:8000/api/auth`)
- **Fonctions** : `login()`, `register()`, `logout()`, `getCurrentUser()`

### AdminService
- **Fichier** : `src/app/features/admin/services/admin.service.ts`
- **URL** : Utilise `getApiUrl('/api/admin')` depuis `api.config.ts`
- **Fonctions** : `list()`, `get()`, `create()`, `update()`, `remove()`

### DirectorService
- **Fichier** : `src/app/features/director/services/director.service.ts`
- **URL** : Utilise `getApiUrl('/api/director')` depuis `api.config.ts`

### Autres services
Tous les services utilisent maintenant `getApiUrl()` pour une configuration centralisée.

## 🧪 Tester la Connexion

### 1. Vérifier que le backend fonctionne
```bash
curl http://localhost:8000/health
```

### 2. Tester l'authentification
```bash
curl -X POST http://localhost:8000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@iset.tn","password":"admin123"}'
```

### 3. Tester avec le token
```bash
# Récupérer le token depuis la réponse précédente
TOKEN="votre_token_ici"

curl http://localhost:8000/api/auth/me \
  -H "Authorization: Bearer $TOKEN"
```

## 🐛 Dépannage

### Erreur CORS
**Symptôme** : "Access to XMLHttpRequest has been blocked by CORS policy"

**Solution** : Vérifiez que `CORS_ORIGIN` dans `.env` du backend correspond à l'URL du frontend :
```env
CORS_ORIGIN=http://localhost:4200
```

### Token non envoyé
**Symptôme** : Erreur 401 sur toutes les requêtes

**Solution** : 
1. Vérifiez que le token est bien stocké dans `localStorage`
2. Ouvrez la console du navigateur (F12) > Network > Vérifiez les headers de la requête
3. Le header `Authorization: Bearer <token>` doit être présent

### Erreur 401 après connexion
**Symptôme** : Connexion réussie mais redirection vers login

**Solution** :
1. Vérifiez que `JWT_SECRET` dans `.env` du backend n'a pas changé
2. Vérifiez que le token n'est pas expiré (par défaut 7 jours)
3. Videz le `localStorage` et reconnectez-vous

## 📝 Format des Réponses API

### Succès
```json
{
  "user": {
    "id": "1",
    "email": "admin@iset.tn",
    "name": "Administrateur",
    "role": "admin"
  },
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "token_type": "Bearer"
}
```

### Erreur
```json
{
  "error": "Message d'erreur",
  "details": "Détails supplémentaires (en développement)"
}
```

## 🔒 Sécurité

### Headers de sécurité
Le backend utilise `helmet` pour ajouter des headers de sécurité :
- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `X-XSS-Protection: 1; mode=block`

### Validation
- Toutes les entrées sont validées avec `express-validator`
- Les mots de passe sont hashés avec `bcryptjs`
- Les tokens JWT expirent après 7 jours (configurable)

## 🚀 Production

### Variables d'environnement
Avant de déployer en production :

1. **Backend** :
   - Changez `JWT_SECRET` pour une valeur forte et aléatoire
   - Configurez `NODE_ENV=production`
   - Utilisez une base de données de production

2. **Frontend** :
   - Modifiez `api.config.ts` pour pointer vers l'URL de production
   - Build avec `npm run build`
   - Déployez le dossier `dist/frontend`

### CORS en production
Configurez `CORS_ORIGIN` dans `.env` avec l'URL de votre frontend en production :
```env
CORS_ORIGIN=https://votre-domaine.com
```

