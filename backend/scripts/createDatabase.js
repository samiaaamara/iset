import mysql from 'mysql2/promise';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Script pour créer la base de données et les tables
 */
const createDatabase = async () => {
  try {
    console.log('📦 Création de la base de données...');

    // Connexion sans spécifier la base de données
    const connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      port: process.env.DB_PORT || 3306,
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || ''
    });

    // Lire le fichier SQL
    const sqlPath = path.join(__dirname, '../database/schema.sql');
    const sql = fs.readFileSync(sqlPath, 'utf8');

    // Exécuter le script SQL
    const statements = sql.split(';').filter(stmt => stmt.trim().length > 0);

    for (const statement of statements) {
      if (statement.trim()) {
        try {
          await connection.query(statement);
        } catch (error) {
          // Ignorer les erreurs de "table already exists"
          if (!error.message.includes('already exists') && !error.message.includes('Duplicate')) {
            console.warn('⚠️  Avertissement:', error.message);
          }
        }
      }
    }

    await connection.end();

    console.log('✅ Base de données créée avec succès!');
    console.log('📋 Vous pouvez maintenant exécuter: npm run db:seed');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Erreur lors de la création de la base de données:', error.message);
    process.exit(1);
  }
};

createDatabase();

