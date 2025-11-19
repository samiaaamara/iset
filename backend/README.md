# Backend API - Plateforme Universitaire ISET Tozeur

Backend Node.js avec Express et MySQL pour la plateforme universitaire.

## 🚀 Installation

### Prérequis
- Node.js (v18 ou supérieur)
- MySQL (v8.0 ou supérieur)
- npm ou yarn

### Étapes d'installation

1. **Installer les dépendances**
```bash
npm install
```

2. **Configurer les variables d'environnement**
```bash
cp .env.example .env
```

Éditez le fichier `.env` et configurez:
- `DB_HOST`: Adresse du serveur MySQL (par défaut: localhost)
- `DB_PORT`: Port MySQL (par défaut: 3306)
- `DB_USER`: Nom d'utilisateur MySQL
- `DB_PASSWORD`: Mot de passe MySQL
- `DB_NAME`: Nom de la base de données (par défaut: university_db)
- `JWT_SECRET`: Clé secrète pour JWT (changez-la en production!)
- `PORT`: Port du serveur API (par défaut: 8000)

3. **Créer la base de données et les tables**
```bash
npm run db:create
```

4. **Initialiser avec des données de test (optionnel)**
```bash
npm run db:seed
```

5. **Démarrer le serveur**
```bash
# Mode développement (avec nodemon)
npm run dev

# Mode production
npm start
```

Le serveur sera accessible sur `http://localhost:8000`

## 📋 Comptes de test (après seed)

- **Admin**: `admin@iset.tn` / `admin123`
- **Directeur**: `director@iset.tn` / `director123`
- **Enseignant**: `teacher@iset.tn` / `teacher123`
- **Étudiant**: `student@iset.tn` / `student123`

## 📡 API Endpoints

### Authentification
- `POST /api/auth/register` - Inscription
- `POST /api/auth/login` - Connexion
- `GET /api/auth/me` - Informations utilisateur connecté

### Admin (`/api/admin/*`)
- `GET /api/admin/users` - Liste des utilisateurs
- `POST /api/admin/users` - Créer un utilisateur
- `GET /api/admin/users/:id` - Détails d'un utilisateur
- `PATCH /api/admin/users/:id` - Modifier un utilisateur
- `PATCH /api/admin/users/:id/role` - Modifier le rôle
- `DELETE /api/admin/users/:id` - Supprimer un utilisateur
- `GET /api/admin/events` - Liste des événements
- `POST /api/admin/events` - Créer un événement
- `GET /api/admin/referentials?type=...` - Référentiels (departments, subjects, groups, rooms)

### Director (`/api/director/*`)
- `GET /api/director/stats/:departmentId` - Statistiques du département
- `GET /api/director/timetables` - Liste des emplois du temps
- `POST /api/director/timetables` - Créer un emploi du temps
- `GET /api/director/conflicts` - Liste des conflits
- `GET /api/director/subjects` - Liste des matières
- `GET /api/director/groups` - Liste des groupes
- `GET /api/director/makeup` - Sessions de rattrapage
- `PATCH /api/director/makeup/:id/approve` - Approuver un rattrapage
- `PATCH /api/director/makeup/:id/reject` - Rejeter un rattrapage

### Student (`/api/student/*`)
- `GET /api/student/timetable` - Emploi du temps
- `GET /api/student/absences` - Liste des absences
- `GET /api/student/grades` - Notes
- `GET /api/student/messages` - Messages reçus
- `PATCH /api/student/messages/:id/read` - Marquer message comme lu
- `GET /api/student/notifications` - Notifications
- `PATCH /api/student/notifications/:id/read` - Marquer notification comme lue

### Teacher (`/api/teacher/*`)
- `GET /api/teacher/timetable` - Emploi du temps
- `GET /api/teacher/absences` - Liste des absences
- `POST /api/teacher/absences` - Enregistrer une absence
- `GET /api/teacher/makeup` - Sessions de rattrapage
- `POST /api/teacher/makeup` - Demander un rattrapage
- `GET /api/teacher/messages` - Messages
- `POST /api/teacher/messages` - Envoyer un message

## 🔐 Authentification

Toutes les routes (sauf `/api/auth/*`) nécessitent un token JWT dans le header:
```
Authorization: Bearer <token>
```

Le token est obtenu lors de la connexion (`/api/auth/login`) et est valide pendant 7 jours par défaut.

## 🗄️ Structure de la base de données

La base de données contient les tables suivantes:
- `users` - Utilisateurs (students, teachers, directors, admins)
- `departments` - Départements
- `subjects` - Matières
- `groups` - Groupes/Classes
- `rooms` - Salles
- `timetables` - Emplois du temps
- `timetable_conflicts` - Conflits d'emploi du temps
- `absences` - Absences
- `grades` - Notes
- `messages` - Messages
- `notifications` - Notifications
- `events` - Événements
- `makeup_sessions` - Sessions de rattrapage
- `student_groups` - Association étudiants-groupes
- `group_subjects` - Association groupes-matières

## 🛠️ Scripts disponibles

- `npm start` - Démarrer le serveur en mode production
- `npm run dev` - Démarrer le serveur en mode développement (avec nodemon)
- `npm run db:create` - Créer la base de données et les tables
- `npm run db:seed` - Initialiser avec des données de test

## 📝 Notes

- Les mots de passe sont hashés avec bcrypt
- Les tokens JWT expirent après 7 jours (configurable dans `.env`)
- Le CORS est configuré pour accepter les requêtes depuis `http://localhost:4200` (frontend Angular)
- En production, changez `JWT_SECRET` et configurez `NODE_ENV=production`

## 🐛 Dépannage

### Erreur de connexion à la base de données
- Vérifiez que MySQL est démarré
- Vérifiez les credentials dans `.env`
- Assurez-vous que la base de données existe

### Erreur "Table already exists"
- C'est normal si vous exécutez plusieurs fois le script de création
- Les tables existantes ne seront pas écrasées

### Port déjà utilisé
- Changez le `PORT` dans `.env`
- Ou arrêtez le processus utilisant le port 8000

## 📞 Support

Pour toute question ou problème, consultez la documentation du frontend ou les logs du serveur.

