import pool from '../config/database.js';
import { hashPassword } from '../utils/password.js';

/**
 * Script de seed pour initialiser la base de données avec des données de test
 */
const seedDatabase = async () => {
  try {
    console.log('🌱 Début du seed de la base de données...');

    // Créer un admin par défaut
    const adminPassword = await hashPassword('admin123');
    await pool.execute(
      `INSERT INTO users (email, password, name, role, active, created_at, updated_at)
       VALUES ('admin@iset.tn', ?, 'Administrateur', 'admin', 1, NOW(), NOW())
       ON DUPLICATE KEY UPDATE updated_at = NOW()`,
      [adminPassword]
    );
    console.log('✅ Admin créé: admin@iset.tn / admin123');

    // Créer un directeur par défaut
    const directorPassword = await hashPassword('director123');
    await pool.execute(
      `INSERT INTO users (email, password, name, role, active, created_at, updated_at)
       VALUES ('director@iset.tn', ?, 'Directeur', 'director', 1, NOW(), NOW())
       ON DUPLICATE KEY UPDATE updated_at = NOW()`,
      [directorPassword]
    );
    console.log('✅ Directeur créé: director@iset.tn / director123');

    // Créer un enseignant par défaut
    const teacherPassword = await hashPassword('teacher123');
    const [teacherResult] = await pool.execute(
      `INSERT INTO users (email, password, name, role, active, created_at, updated_at)
       VALUES ('teacher@iset.tn', ?, 'Enseignant Test', 'teacher', 1, NOW(), NOW())
       ON DUPLICATE KEY UPDATE updated_at = NOW()`,
      [teacherPassword]
    );
    console.log('✅ Enseignant créé: teacher@iset.tn / teacher123');

    // Créer un étudiant par défaut
    const studentPassword = await hashPassword('student123');
    const [studentResult] = await pool.execute(
      `INSERT INTO users (email, password, name, role, active, created_at, updated_at)
       VALUES ('student@iset.tn', ?, 'Étudiant Test', 'student', 1, NOW(), NOW())
       ON DUPLICATE KEY UPDATE updated_at = NOW()`,
      [studentPassword]
    );
    console.log('✅ Étudiant créé: student@iset.tn / student123');

    // Créer un département
    const [deptResult] = await pool.execute(
      `INSERT INTO departments (name, code, description, head_of_department, created_at, updated_at)
       VALUES ('Informatique', 'INFO', 'Département d\'Informatique', 'Directeur INFO', NOW(), NOW())
       ON DUPLICATE KEY UPDATE updated_at = NOW()`
    );
    console.log('✅ Département créé: Informatique');

    // Récupérer l'ID du département
    const [departments] = await pool.execute('SELECT id FROM departments WHERE code = "INFO"');
    const departmentId = departments[0].id;

    // Créer des matières
    const subjects = [
      { name: 'Programmation Web', code: 'WEB', credits: 4, semester: 1 },
      { name: 'Base de Données', code: 'BDD', credits: 3, semester: 1 },
      { name: 'Algorithmique', code: 'ALGO', credits: 5, semester: 1 }
    ];

    for (const subject of subjects) {
      await pool.execute(
        `INSERT INTO subjects (name, code, credits, semester, department_id, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, NOW(), NOW())
         ON DUPLICATE KEY UPDATE updated_at = NOW()`,
        [subject.name, subject.code, subject.credits, subject.semester, departmentId]
      );
    }
    console.log(`✅ ${subjects.length} matières créées`);

    // Créer un groupe
    const [groupResult] = await pool.execute(
      `INSERT INTO groups (name, code, department_id, semester, student_count, max_capacity, created_at, updated_at)
       VALUES ('L3 Info G1', 'L3-INFO-G1', ?, 1, 25, 30, NOW(), NOW())
       ON DUPLICATE KEY UPDATE updated_at = NOW()`,
      [departmentId]
    );
    console.log('✅ Groupe créé: L3 Info G1');

    // Récupérer l'ID du groupe
    const [groups] = await pool.execute('SELECT id FROM groups WHERE code = "L3-INFO-G1"');
    const groupId = groups[0].id;

    // Récupérer l'ID de l'étudiant
    const [students] = await pool.execute('SELECT id FROM users WHERE email = "student@iset.tn"');
    const studentId = students[0].id;

    // Associer l'étudiant au groupe
    await pool.execute(
      `INSERT INTO student_groups (student_id, group_id)
       VALUES (?, ?)
       ON DUPLICATE KEY UPDATE student_id = student_id`,
      [studentId, groupId]
    );
    console.log('✅ Étudiant associé au groupe');

    // Créer une salle
    await pool.execute(
      `INSERT INTO rooms (name, code, capacity, type, is_available, department_id, created_at, updated_at)
       VALUES ('Amphithéâtre A', 'AMPHI-A', 100, 'AMPHITHEATER', 1, ?, NOW(), NOW())
       ON DUPLICATE KEY UPDATE updated_at = NOW()`,
      [departmentId]
    );
    console.log('✅ Salle créée: Amphithéâtre A');

    // Créer un événement
    await pool.execute(
      `INSERT INTO events (title, description, date, location, created_at, updated_at)
       VALUES ('Rentrée Universitaire', 'Cérémonie de rentrée pour tous les étudiants', CURDATE() + INTERVAL 7 DAY, 'Amphithéâtre A', NOW(), NOW())
       ON DUPLICATE KEY UPDATE updated_at = NOW()`
    );
    console.log('✅ Événement créé: Rentrée Universitaire');

    console.log('✅ Seed terminé avec succès!');
    console.log('\n📋 Comptes de test créés:');
    console.log('   Admin:    admin@iset.tn / admin123');
    console.log('   Directeur: director@iset.tn / director123');
    console.log('   Enseignant: teacher@iset.tn / teacher123');
    console.log('   Étudiant:  student@iset.tn / student123');

    process.exit(0);
  } catch (error) {
    console.error('❌ Erreur lors du seed:', error);
    process.exit(1);
  }
};

seedDatabase();

