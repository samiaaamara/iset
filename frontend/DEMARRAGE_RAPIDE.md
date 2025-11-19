# 🚀 Guide de Démarrage Rapide

Guide complet pour démarrer le projet frontend + backend.

## 📋 Prérequis

- **Node.js** (v18 ou supérieur) - [Télécharger](https://nodejs.org/)
- **MySQL** (v8.0 ou supérieur) - [Télécharger](https://dev.mysql.com/downloads/)
- **npm** ou **yarn** (inclus avec Node.js)

## 🔧 Installation et Configuration

### 1. Backend (Node.js + Express + MySQL)

#### Étape 1 : Installer les dépendances
```bash
cd backend
npm install
```

#### Étape 2 : Configurer la base de données
1. Créez un fichier `.env` dans le dossier `backend/` :
```bash
cp env.example.txt .env
```

2. Éditez le fichier `.env` et configurez vos paramètres MySQL :
```env
PORT=8000
NODE_ENV=development

DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=votre_mot_de_passe_mysql
DB_NAME=university_db

JWT_SECRET=changez_cette_cle_secrete_en_production
JWT_EXPIRES_IN=7d

CORS_ORIGIN=http://localhost:4200
```

#### Étape 3 : Créer la base de données
```bash
npm run db:create
```

Cette commande va :
- Créer la base de données `university_db`
- Créer toutes les tables nécessaires

#### Étape 4 : Initialiser avec des données de test (optionnel)
```bash
npm run db:seed
```

Cette commande crée des comptes de test :
- **Admin**: `admin@iset.tn` / `admin123`
- **Directeur**: `director@iset.tn` / `director123`
- **Enseignant**: `teacher@iset.tn` / `teacher123`
- **Étudiant**: `student@iset.tn` / `student123`

#### Étape 5 : Démarrer le serveur backend
```bash
npm run dev
```

Le serveur sera accessible sur `http://localhost:8000`

✅ **Vérification** : Ouvrez `http://localhost:8000/health` dans votre navigateur. Vous devriez voir :
```json
{
  "status": "OK",
  "timestamp": "...",
  "environment": "development"
}
```

---

### 2. Frontend (Angular)

#### Étape 1 : Installer les dépendances
```bash
cd frontend
npm install
```

#### Étape 2 : Vérifier la configuration API
Le frontend est déjà configuré pour communiquer avec `http://localhost:8000`.

Si vous changez le port du backend, modifiez le fichier :
- `src/app/core/config/api.config.ts`

#### Étape 3 : Démarrer le serveur de développement
```bash
npm start
```

Le frontend sera accessible sur `http://localhost:4200`

---

## 🧪 Test de la Connexion

### Test 1 : Vérifier que le backend fonctionne

1. Ouvrez votre navigateur
2. Allez sur `http://localhost:8000/health`
3. Vous devriez voir une réponse JSON avec `"status": "OK"`

### Test 2 : Tester l'authentification

1. Ouvrez le frontend : `http://localhost:4200`
2. Cliquez sur "Login" ou allez sur `/auth/login`
3. Utilisez un compte de test :
   - Email : `admin@iset.tn`
   - Mot de passe : `admin123`
4. Vous devriez être redirigé vers le dashboard admin

### Test 3 : Vérifier les requêtes API

Ouvrez la console du navigateur (F12) et vérifiez :
- Les requêtes HTTP vers `http://localhost:8000/api/*`
- Aucune erreur CORS
- Le token JWT est bien envoyé dans les headers

---

## 🐛 Dépannage

### Problème : Erreur de connexion à la base de données

**Symptômes** : Le backend ne démarre pas, erreur "ER_ACCESS_DENIED" ou "ECONNREFUSED"

**Solutions** :
1. Vérifiez que MySQL est démarré :
   ```bash
   # Windows
   net start MySQL80
   
   # Linux/Mac
   sudo systemctl start mysql
   ```

2. Vérifiez les credentials dans `.env` :
   - `DB_USER` : généralement `root`
   - `DB_PASSWORD` : votre mot de passe MySQL
   - `DB_HOST` : `localhost` si MySQL est local

3. Testez la connexion MySQL manuellement :
   ```bash
   mysql -u root -p
   ```

### Problème : Erreur CORS

**Symptômes** : Erreur dans la console "Access to XMLHttpRequest has been blocked by CORS policy"

**Solutions** :
1. Vérifiez que `CORS_ORIGIN` dans `.env` du backend correspond à l'URL du frontend
2. Vérifiez que le backend est bien démarré
3. Vérifiez que les deux serveurs tournent (frontend sur 4200, backend sur 8000)

### Problème : Token invalide ou expiré

**Symptômes** : Erreur 401 "Token invalide" ou redirection vers login

**Solutions** :
1. Déconnectez-vous et reconnectez-vous
2. Vérifiez que `JWT_SECRET` dans `.env` n'a pas changé
3. Videz le localStorage du navigateur (F12 > Application > Local Storage > Clear)

### Problème : Port déjà utilisé

**Symptômes** : "Port 8000 is already in use" ou "Port 4200 is already in use"

**Solutions** :
1. Trouvez le processus qui utilise le port :
   ```bash
   # Windows
   netstat -ano | findstr :8000
   
   # Linux/Mac
   lsof -i :8000
   ```

2. Arrêtez le processus ou changez le port dans `.env` (backend) ou `angular.json` (frontend)

### Problème : Les tables n'existent pas

**Symptômes** : Erreur "Table 'users' doesn't exist"

**Solutions** :
1. Réexécutez le script de création :
   ```bash
   npm run db:create
   ```

2. Vérifiez que la base de données existe :
   ```sql
   SHOW DATABASES;
   USE university_db;
   SHOW TABLES;
   ```

---

## 📝 Commandes Utiles

### Backend
```bash
# Démarrer en mode développement (avec auto-reload)
npm run dev

# Démarrer en mode production
npm start

# Créer la base de données
npm run db:create

# Initialiser avec des données de test
npm run db:seed
```

### Frontend
```bash
# Démarrer le serveur de développement
npm start

# Build pour la production
npm run build

# Lancer les tests
npm test
```

---

## 🔐 Comptes de Test (après db:seed)

| Rôle | Email | Mot de passe |
|------|-------|--------------|
| Admin | `admin@iset.tn` | `admin123` |
| Directeur | `director@iset.tn` | `director123` |
| Enseignant | `teacher@iset.tn` | `teacher123` |
| Étudiant | `student@iset.tn` | `student123` |

---

## 📚 Documentation

- **Backend** : Voir `backend/README.md`
- **Frontend** : Voir `frontend/README.md`
- **Authentification** : Voir `frontend/GUIDE_UTILISATION.md`

---

## ✅ Checklist de Démarrage

- [ ] MySQL installé et démarré
- [ ] Node.js installé (v18+)
- [ ] Backend : `npm install` exécuté
- [ ] Backend : Fichier `.env` créé et configuré
- [ ] Backend : `npm run db:create` exécuté avec succès
- [ ] Backend : `npm run db:seed` exécuté (optionnel)
- [ ] Backend : `npm run dev` démarre sans erreur
- [ ] Backend : `http://localhost:8000/health` répond
- [ ] Frontend : `npm install` exécuté
- [ ] Frontend : `npm start` démarre sans erreur
- [ ] Frontend : `http://localhost:4200` s'affiche
- [ ] Connexion avec un compte de test fonctionne

---

## 🎉 C'est Prêt !

Une fois toutes les étapes complétées, vous pouvez :
1. Vous connecter avec un compte de test
2. Naviguer dans les différents dashboards selon votre rôle
3. Tester les fonctionnalités (création d'utilisateurs, gestion des emplois du temps, etc.)

**Bon développement ! 🚀**

