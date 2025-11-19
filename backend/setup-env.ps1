# Script PowerShell pour configurer le fichier .env
Write-Host "🔧 Configuration du fichier .env pour le backend" -ForegroundColor Cyan
Write-Host ""

# Vérifier si .env existe déjà
if (Test-Path ".env") {
    Write-Host "⚠️  Le fichier .env existe déjà." -ForegroundColor Yellow
    $overwrite = Read-Host "Voulez-vous le réécrire ? (o/N)"
    if ($overwrite -ne "o" -and $overwrite -ne "O") {
        Write-Host "❌ Opération annulée." -ForegroundColor Red
        exit
    }
}

Write-Host "📝 Configuration de la base de données MySQL" -ForegroundColor Cyan
Write-Host ""

# Demander les informations MySQL
$dbHost = Read-Host "Host MySQL [localhost]"
if ([string]::IsNullOrWhiteSpace($dbHost)) { $dbHost = "localhost" }

$dbPort = Read-Host "Port MySQL [3306]"
if ([string]::IsNullOrWhiteSpace($dbPort)) { $dbPort = "3306" }

$dbUser = Read-Host "Utilisateur MySQL [root]"
if ([string]::IsNullOrWhiteSpace($dbUser)) { $dbUser = "root" }

Write-Host ""
Write-Host "🔐 Mot de passe MySQL (la saisie sera masquée)" -ForegroundColor Yellow
$securePassword = Read-Host -AsSecureString "Mot de passe MySQL"
$dbPassword = [Runtime.InteropServices.Marshal]::PtrToStringAuto(
    [Runtime.InteropServices.Marshal]::SecureStringToBSTR($securePassword)
)

$dbName = Read-Host "Nom de la base de données [university_db]"
if ([string]::IsNullOrWhiteSpace($dbName)) { $dbName = "university_db" }

Write-Host ""
Write-Host "🔑 Configuration JWT" -ForegroundColor Cyan
$jwtSecret = Read-Host "JWT Secret (laissez vide pour générer un secret aléatoire)"
if ([string]::IsNullOrWhiteSpace($jwtSecret)) {
    $jwtSecret = -join ((48..57) + (65..90) + (97..122) | Get-Random -Count 32 | ForEach-Object {[char]$_})
    Write-Host "✅ Secret JWT généré automatiquement" -ForegroundColor Green
}

# Créer le contenu du fichier .env
$envContent = @"
# Server Configuration
PORT=8000
NODE_ENV=development

# Database Configuration
DB_HOST=$dbHost
DB_PORT=$dbPort
DB_USER=$dbUser
DB_PASSWORD=$dbPassword
DB_NAME=$dbName

# JWT Configuration
JWT_SECRET=$jwtSecret
JWT_EXPIRES_IN=7d

# CORS Configuration
CORS_ORIGIN=http://localhost:4200
"@

# Écrire le fichier .env
$envContent | Out-File -FilePath ".env" -Encoding utf8 -NoNewline

Write-Host ""
Write-Host "✅ Fichier .env créé avec succès !" -ForegroundColor Green
Write-Host ""
Write-Host "📋 Configuration enregistrée :" -ForegroundColor Cyan
Write-Host "   Host: $dbHost"
Write-Host "   Port: $dbPort"
Write-Host "   User: $dbUser"
Write-Host "   Database: $dbName"
Write-Host ""
Write-Host "🧪 Test de la connexion MySQL..." -ForegroundColor Cyan

# Tester la connexion MySQL (optionnel, nécessite mysql client)
try {
    $testResult = mysql -u $dbUser -p"$dbPassword" -h $dbHost -P $dbPort -e "SELECT 1;" 2>&1
    if ($LASTEXITCODE -eq 0) {
        Write-Host "✅ Connexion MySQL réussie !" -ForegroundColor Green
    } else {
        Write-Host "⚠️  Impossible de tester la connexion (mysql client non trouvé)" -ForegroundColor Yellow
        Write-Host "   Vérifiez manuellement vos credentials MySQL" -ForegroundColor Yellow
    }
} catch {
    Write-Host "⚠️  Impossible de tester la connexion (mysql client non trouvé)" -ForegroundColor Yellow
    Write-Host "   Vérifiez manuellement vos credentials MySQL" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "🚀 Prochaines étapes :" -ForegroundColor Cyan
Write-Host "   1. npm run db:create    - Créer la base de données"
Write-Host "   2. npm run db:seed      - Initialiser avec des données de test"
Write-Host "   3. npm run dev         - Démarrer le serveur"
Write-Host ""

