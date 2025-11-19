# 🔧 Créer le fichier .env

## Méthode 1 : Script PowerShell (Recommandé)

Exécutez dans PowerShell depuis le dossier `backend` :

```powershell
powershell -ExecutionPolicy Bypass -File setup-env.ps1
```

Le script vous posera des questions interactives pour configurer votre fichier `.env`.

---

## Méthode 2 : Création manuelle

### Étape 1 : Créer le fichier .env

Dans le dossier `backend`, créez un fichier nommé `.env` (sans extension).

### Étape 2 : Copier ce contenu

Ouvrez le fichier `.env` et copiez-collez ce contenu :

```env
# Server Configuration
PORT=8000
NODE_ENV=development

# Database Configuration
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=VOTRE_MOT_DE_PASSE_MYSQL_ICI
DB_NAME=university_db

# JWT Configuration
JWT_SECRET=changez_cette_cle_secrete_en_production_123456789
JWT_EXPIRES_IN=7d

# CORS Configuration
CORS_ORIGIN=http://localhost:4200
```

### Étape 3 : Modifier les valeurs

**IMPORTANT** : Remplacez `VOTRE_MOT_DE_PASSE_MYSQL_ICI` par votre vrai mot de passe MySQL.

Si vous n'avez pas de mot de passe MySQL, laissez `DB_PASSWORD=` vide.

---

## 🔍 Trouver votre mot de passe MySQL

### Si vous avez installé MySQL récemment :
- Le mot de passe peut être celui que vous avez défini lors de l'installation
- Ou il peut être vide (pas de mot de passe)

### Si vous ne vous souvenez pas :
1. Essayez de vous connecter à MySQL :
   ```powershell
   mysql -u root -p
   ```
2. Si ça fonctionne, votre mot de passe est correct
3. Si ça ne fonctionne pas, vous devrez peut-être réinitialiser MySQL

### Si MySQL n'a pas de mot de passe :
Dans le fichier `.env`, mettez :
```env
DB_PASSWORD=
```

---

## ✅ Vérifier la configuration

Après avoir créé le fichier `.env`, testez la connexion :

```powershell
npm run db:create
```

Si vous voyez "✅ Connexion à la base de données MySQL réussie", c'est bon !

---

## 🐛 Problèmes courants

### Erreur : "Access denied for user 'root'@'localhost'"

**Causes possibles :**
1. Mauvais mot de passe dans `.env`
2. MySQL n'est pas démarré
3. L'utilisateur 'root' n'existe pas

**Solutions :**
1. Vérifiez le mot de passe dans `.env`
2. Démarrez MySQL :
   ```powershell
   net start MySQL80
   ```
3. Essayez de vous connecter manuellement :
   ```powershell
   mysql -u root -p
   ```

### Erreur : "Can't connect to MySQL server"

**Causes possibles :**
1. MySQL n'est pas démarré
2. Mauvais host ou port

**Solutions :**
1. Démarrez MySQL :
   ```powershell
   net start MySQL80
   ```
2. Vérifiez le port dans `.env` (par défaut 3306)

### MySQL n'a pas de mot de passe

Si votre installation MySQL n'a pas de mot de passe pour root, dans `.env` :
```env
DB_PASSWORD=
```
(Laissez vide après le signe =)

---

## 📝 Exemple de fichier .env fonctionnel

```env
PORT=8000
NODE_ENV=development

DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=university_db

JWT_SECRET=ma_cle_secrete_super_longue_et_aleatoire_123456789
JWT_EXPIRES_IN=7d

CORS_ORIGIN=http://localhost:4200
```

**Note** : Dans cet exemple, `DB_PASSWORD` est vide (pas de mot de passe MySQL).

