# ⚡ Démarrage Rapide Backend

## Installation en 5 minutes

### 1. Installer les dépendances
```bash
npm install
```

### 2. Configurer l'environnement
```bash
# Copier le fichier d'exemple
cp env.example.txt .env

# Éditer .env avec vos paramètres MySQL
# DB_USER=root
# DB_PASSWORD=votre_mot_de_passe
```

### 3. Créer la base de données
```bash
npm run db:create
```

### 4. Initialiser avec des données de test
```bash
npm run db:seed
```

### 5. Démarrer le serveur
```bash
npm run dev
```

✅ Le serveur est accessible sur **http://localhost:8000**

## Comptes de test

Après `npm run db:seed`, vous pouvez vous connecter avec :

- **Admin** : `admin@iset.tn` / `admin123`
- **Directeur** : `director@iset.tn` / `director123`
- **Enseignant** : `teacher@iset.tn` / `teacher123`
- **Étudiant** : `student@iset.tn` / `student123`

## Vérification

Ouvrez `http://localhost:8000/health` dans votre navigateur.

Vous devriez voir :
```json
{
  "status": "OK",
  "timestamp": "...",
  "environment": "development"
}
```

## Problèmes courants

### MySQL n'est pas démarré
```bash
# Windows
net start MySQL80

# Linux/Mac
sudo systemctl start mysql
```

### Port 8000 déjà utilisé
Changez `PORT=8000` dans `.env` vers un autre port (ex: `PORT=8001`)

### Erreur de connexion MySQL
Vérifiez vos credentials dans `.env` :
- `DB_USER` : généralement `root`
- `DB_PASSWORD` : votre mot de passe MySQL

