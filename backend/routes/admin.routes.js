import express from 'express';
import { body, query, validationResult } from 'express-validator';
import pool from '../config/database.js';
import { authenticateToken, requireAdmin } from '../middleware/auth.js';
import { hashPassword } from '../utils/password.js';

const router = express.Router();

// Toutes les routes admin nécessitent une authentification et le rôle admin
router.use(authenticateToken);
router.use(requireAdmin);

/**
 * GET /api/admin/users
 * Liste des utilisateurs avec filtres et pagination
 */
router.get('/users', [
  query('role').optional().isIn(['student', 'teacher', 'director', 'admin']),
  query('search').optional().trim(),
  query('page').optional().isInt({ min: 1 }),
  query('pageSize').optional().isInt({ min: 1, max: 100 })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { role, search, page = 1, pageSize = 20 } = req.query;
    const offset = (page - 1) * pageSize;

    let query = 'SELECT id, email, name, role, active, created_at, updated_at FROM users WHERE 1=1';
    const params = [];

    if (role) {
      query += ' AND role = ?';
      params.push(role);
    }

    if (search) {
      query += ' AND (name LIKE ? OR email LIKE ?)';
      const searchPattern = `%${search}%`;
      params.push(searchPattern, searchPattern);
    }

    // Compter le total
    const countQuery = query.replace('SELECT id, email, name, role, active, created_at, updated_at', 'SELECT COUNT(*) as total');
    const [countResult] = await pool.execute(countQuery, params);
    const total = countResult[0].total;

    // Récupérer les utilisateurs avec pagination
    query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
    params.push(parseInt(pageSize), offset);

    const [users] = await pool.execute(query, params);

    res.json({
      users: users.map(user => ({
        id: user.id.toString(),
        email: user.email,
        name: user.name,
        role: user.role,
        active: user.active,
        createdAt: user.created_at,
        updatedAt: user.updated_at
      })),
      total,
      page: parseInt(page),
      pageSize: parseInt(pageSize)
    });
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ error: 'Erreur lors de la récupération des utilisateurs' });
  }
});

/**
 * GET /api/admin/users/stats
 * Statistiques des utilisateurs par rôle
 */
router.get('/users/stats', async (req, res) => {
  try {
    const [stats] = await pool.execute(
      `SELECT role, COUNT(*) as count 
       FROM users 
       WHERE active = 1 
       GROUP BY role`
    );

    const result = {
      student: 0,
      teacher: 0,
      director: 0,
      admin: 0
    };

    stats.forEach(stat => {
      result[stat.role] = stat.count;
    });

    res.json(result);
  } catch (error) {
    console.error('Get users stats error:', error);
    res.status(500).json({ error: 'Erreur lors de la récupération des statistiques' });
  }
});

/**
 * GET /api/admin/users/:id
 * Récupérer un utilisateur par ID
 */
router.get('/users/:id', async (req, res) => {
  try {
    const [users] = await pool.execute(
      'SELECT id, email, name, role, active, created_at, updated_at FROM users WHERE id = ?',
      [req.params.id]
    );

    if (users.length === 0) {
      return res.status(404).json({ error: 'Utilisateur non trouvé' });
    }

    const user = users[0];
    res.json({
      id: user.id.toString(),
      email: user.email,
      name: user.name,
      role: user.role,
      active: user.active,
      createdAt: user.created_at,
      updatedAt: user.updated_at
    });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ error: 'Erreur lors de la récupération de l\'utilisateur' });
  }
});

/**
 * POST /api/admin/users
 * Créer un nouvel utilisateur
 */
router.post('/users', [
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 6 }),
  body('name').trim().notEmpty(),
  body('role').isIn(['student', 'teacher', 'director', 'admin'])
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { email, password, name, role } = req.body;

    // Vérifier si l'email existe déjà
    const [existingUsers] = await pool.execute(
      'SELECT id FROM users WHERE email = ?',
      [email]
    );

    if (existingUsers.length > 0) {
      return res.status(409).json({ error: 'Cet email est déjà utilisé' });
    }

    // Hasher le mot de passe
    const hashedPassword = await hashPassword(password);

    // Créer l'utilisateur
    const [result] = await pool.execute(
      `INSERT INTO users (email, password, name, role, active, created_at, updated_at)
       VALUES (?, ?, ?, ?, 1, NOW(), NOW())`,
      [email, hashedPassword, name, role]
    );

    // Récupérer l'utilisateur créé
    const [users] = await pool.execute(
      'SELECT id, email, name, role, active, created_at, updated_at FROM users WHERE id = ?',
      [result.insertId]
    );

    const user = users[0];
    res.status(201).json({
      id: user.id.toString(),
      email: user.email,
      name: user.name,
      role: user.role,
      active: user.active,
      createdAt: user.created_at,
      updatedAt: user.updated_at
    });
  } catch (error) {
    console.error('Create user error:', error);
    res.status(500).json({ error: 'Erreur lors de la création de l\'utilisateur' });
  }
});

/**
 * PATCH /api/admin/users/:id
 * Mettre à jour un utilisateur
 */
router.patch('/users/:id', [
  body('email').optional().isEmail().normalizeEmail(),
  body('name').optional().trim().notEmpty(),
  body('role').optional().isIn(['student', 'teacher', 'director', 'admin']),
  body('active').optional().isBoolean()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { email, name, role, active } = req.body;
    const updates = [];
    const params = [];

    if (email !== undefined) {
      // Vérifier si l'email n'est pas déjà utilisé par un autre utilisateur
      const [existingUsers] = await pool.execute(
        'SELECT id FROM users WHERE email = ? AND id != ?',
        [email, req.params.id]
      );
      if (existingUsers.length > 0) {
        return res.status(409).json({ error: 'Cet email est déjà utilisé' });
      }
      updates.push('email = ?');
      params.push(email);
    }

    if (name !== undefined) {
      updates.push('name = ?');
      params.push(name);
    }

    if (role !== undefined) {
      updates.push('role = ?');
      params.push(role);
    }

    if (active !== undefined) {
      updates.push('active = ?');
      params.push(active);
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: 'Aucune modification à apporter' });
    }

    updates.push('updated_at = NOW()');
    params.push(req.params.id);

    await pool.execute(
      `UPDATE users SET ${updates.join(', ')} WHERE id = ?`,
      params
    );

    // Récupérer l'utilisateur mis à jour
    const [users] = await pool.execute(
      'SELECT id, email, name, role, active, created_at, updated_at FROM users WHERE id = ?',
      [req.params.id]
    );

    if (users.length === 0) {
      return res.status(404).json({ error: 'Utilisateur non trouvé' });
    }

    const user = users[0];
    res.json({
      id: user.id.toString(),
      email: user.email,
      name: user.name,
      role: user.role,
      active: user.active,
      createdAt: user.created_at,
      updatedAt: user.updated_at
    });
  } catch (error) {
    console.error('Update user error:', error);
    res.status(500).json({ error: 'Erreur lors de la mise à jour de l\'utilisateur' });
  }
});

/**
 * PATCH /api/admin/users/:id/role
 * Modifier le rôle d'un utilisateur
 */
router.patch('/users/:id/role', [
  body('role').isIn(['student', 'teacher', 'director', 'admin'])
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    await pool.execute(
      'UPDATE users SET role = ?, updated_at = NOW() WHERE id = ?',
      [req.body.role, req.params.id]
    );

    const [users] = await pool.execute(
      'SELECT id, email, name, role, active, created_at, updated_at FROM users WHERE id = ?',
      [req.params.id]
    );

    if (users.length === 0) {
      return res.status(404).json({ error: 'Utilisateur non trouvé' });
    }

    const user = users[0];
    res.json({
      id: user.id.toString(),
      email: user.email,
      name: user.name,
      role: user.role,
      active: user.active,
      createdAt: user.created_at,
      updatedAt: user.updated_at
    });
  } catch (error) {
    console.error('Update role error:', error);
    res.status(500).json({ error: 'Erreur lors de la modification du rôle' });
  }
});

/**
 * PATCH /api/admin/users/:id/status
 * Activer/Désactiver un compte utilisateur
 */
router.patch('/users/:id/status', [
  body('active').isBoolean()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    await pool.execute(
      'UPDATE users SET active = ?, updated_at = NOW() WHERE id = ?',
      [req.body.active, req.params.id]
    );

    const [users] = await pool.execute(
      'SELECT id, email, name, role, active, created_at, updated_at FROM users WHERE id = ?',
      [req.params.id]
    );

    if (users.length === 0) {
      return res.status(404).json({ error: 'Utilisateur non trouvé' });
    }

    const user = users[0];
    res.json({
      id: user.id.toString(),
      email: user.email,
      name: user.name,
      role: user.role,
      active: user.active,
      createdAt: user.created_at,
      updatedAt: user.updated_at
    });
  } catch (error) {
    console.error('Update status error:', error);
    res.status(500).json({ error: 'Erreur lors de la modification du statut' });
  }
});

/**
 * POST /api/admin/users/:id/reset-password
 * Réinitialiser le mot de passe d'un utilisateur
 */
router.post('/users/:id/reset-password', [
  body('password').isLength({ min: 6 })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const hashedPassword = await hashPassword(req.body.password);
    await pool.execute(
      'UPDATE users SET password = ?, updated_at = NOW() WHERE id = ?',
      [hashedPassword, req.params.id]
    );

    res.status(204).send();
  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({ error: 'Erreur lors de la réinitialisation du mot de passe' });
  }
});

/**
 * DELETE /api/admin/users/:id
 * Supprimer un utilisateur
 */
router.delete('/users/:id', async (req, res) => {
  try {
    const [result] = await pool.execute('DELETE FROM users WHERE id = ?', [req.params.id]);
    
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Utilisateur non trouvé' });
    }

    res.status(204).send();
  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({ error: 'Erreur lors de la suppression de l\'utilisateur' });
  }
});

/**
 * GET /api/admin/events
 * Liste des événements
 */
router.get('/events', async (req, res) => {
  try {
    const [events] = await pool.execute(
      `SELECT e.id, e.title, e.description, e.date, e.location, 
              e.created_by, u.name as created_by_name,
              e.created_at, e.updated_at
       FROM events e
       LEFT JOIN users u ON e.created_by = u.id
       ORDER BY e.date DESC, e.created_at DESC`
    );

    res.json(events.map(event => ({
      id: event.id.toString(),
      title: event.title,
      description: event.description,
      date: event.date,
      location: event.location,
      createdBy: event.created_by ? event.created_by.toString() : null,
      createdByName: event.created_by_name,
      createdAt: event.created_at,
      updatedAt: event.updated_at
    })));
  } catch (error) {
    console.error('Get events error:', error);
    res.status(500).json({ error: 'Erreur lors de la récupération des événements' });
  }
});

/**
 * POST /api/admin/events
 * Créer un événement
 */
router.post('/events', [
  body('title').trim().notEmpty(),
  body('date').isISO8601().toDate(),
  body('description').optional(),
  body('location').optional().trim()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { title, description, date, location } = req.body;

    const [result] = await pool.execute(
      `INSERT INTO events (title, description, date, location, created_by, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, NOW(), NOW())`,
      [title, description || null, date, location || null, req.user.id]
    );

    const [events] = await pool.execute(
      `SELECT e.id, e.title, e.description, e.date, e.location, 
              e.created_by, u.name as created_by_name,
              e.created_at, e.updated_at
       FROM events e
       LEFT JOIN users u ON e.created_by = u.id
       WHERE e.id = ?`,
      [result.insertId]
    );

    const event = events[0];
    res.status(201).json({
      id: event.id.toString(),
      title: event.title,
      description: event.description,
      date: event.date,
      location: event.location,
      createdBy: event.created_by ? event.created_by.toString() : null,
      createdByName: event.created_by_name,
      createdAt: event.created_at,
      updatedAt: event.updated_at
    });
  } catch (error) {
    console.error('Create event error:', error);
    res.status(500).json({ error: 'Erreur lors de la création de l\'événement' });
  }
});

/**
 * PUT /api/admin/events/:id
 * Mettre à jour un événement
 */
router.put('/events/:id', [
  body('title').optional().trim().notEmpty(),
  body('date').optional().isISO8601().toDate(),
  body('description').optional(),
  body('location').optional().trim()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { title, description, date, location } = req.body;
    const updates = [];
    const params = [];

    if (title !== undefined) {
      updates.push('title = ?');
      params.push(title);
    }
    if (description !== undefined) {
      updates.push('description = ?');
      params.push(description);
    }
    if (date !== undefined) {
      updates.push('date = ?');
      params.push(date);
    }
    if (location !== undefined) {
      updates.push('location = ?');
      params.push(location);
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: 'Aucune modification à apporter' });
    }

    updates.push('updated_at = NOW()');
    params.push(req.params.id);

    await pool.execute(
      `UPDATE events SET ${updates.join(', ')} WHERE id = ?`,
      params
    );

    const [events] = await pool.execute(
      `SELECT e.id, e.title, e.description, e.date, e.location, 
              e.created_by, u.name as created_by_name,
              e.created_at, e.updated_at
       FROM events e
       LEFT JOIN users u ON e.created_by = u.id
       WHERE e.id = ?`,
      [req.params.id]
    );

    if (events.length === 0) {
      return res.status(404).json({ error: 'Événement non trouvé' });
    }

    const event = events[0];
    res.json({
      id: event.id.toString(),
      title: event.title,
      description: event.description,
      date: event.date,
      location: event.location,
      createdBy: event.created_by ? event.created_by.toString() : null,
      createdByName: event.created_by_name,
      createdAt: event.created_at,
      updatedAt: event.updated_at
    });
  } catch (error) {
    console.error('Update event error:', error);
    res.status(500).json({ error: 'Erreur lors de la mise à jour de l\'événement' });
  }
});

/**
 * DELETE /api/admin/events/:id
 * Supprimer un événement
 */
router.delete('/events/:id', async (req, res) => {
  try {
    const [result] = await pool.execute('DELETE FROM events WHERE id = ?', [req.params.id]);
    
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Événement non trouvé' });
    }

    res.status(204).send();
  } catch (error) {
    console.error('Delete event error:', error);
    res.status(500).json({ error: 'Erreur lors de la suppression de l\'événement' });
  }
});

/**
 * GET /api/admin/referentials
 * Liste des référentiels (départements, matières, groupes, salles)
 */
router.get('/referentials', [
  query('type').isIn(['departments', 'subjects', 'groups', 'rooms'])
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { type } = req.query;

    switch (type) {
      case 'departments':
        const [departments] = await pool.execute(
          'SELECT id, name, code, description, head_of_department, created_at, updated_at FROM departments ORDER BY name'
        );
        return res.json(departments.map(d => ({
          id: d.id.toString(),
          name: d.name,
          code: d.code,
          description: d.description,
          headOfDepartment: d.head_of_department,
          createdAt: d.created_at,
          updatedAt: d.updated_at
        })));

      case 'subjects':
        const [subjects] = await pool.execute(
          `SELECT s.id, s.name, s.code, s.credits, s.semester, s.department_id, 
                  s.description, s.prerequisites, d.name as department_name,
                  s.created_at, s.updated_at
           FROM subjects s
           LEFT JOIN departments d ON s.department_id = d.id
           ORDER BY s.name`
        );
        return res.json(subjects.map(s => ({
          id: s.id.toString(),
          name: s.name,
          code: s.code,
          credits: s.credits,
          semester: s.semester,
          departmentId: s.department_id ? s.department_id.toString() : null,
          departmentName: s.department_name,
          description: s.description,
          prerequisites: s.prerequisites ? JSON.parse(s.prerequisites) : [],
          createdAt: s.created_at,
          updatedAt: s.updated_at
        })));

      case 'groups':
        const [groups] = await pool.execute(
          `SELECT g.id, g.name, g.code, g.department_id, g.semester, 
                  g.student_count, g.max_capacity, d.name as department_name,
                  g.created_at, g.updated_at
           FROM groups g
           LEFT JOIN departments d ON g.department_id = d.id
           ORDER BY g.name`
        );
        return res.json(groups.map(g => ({
          id: g.id.toString(),
          name: g.name,
          code: g.code,
          departmentId: g.department_id ? g.department_id.toString() : null,
          departmentName: g.department_name,
          semester: g.semester,
          studentCount: g.student_count,
          maxCapacity: g.max_capacity,
          createdAt: g.created_at,
          updatedAt: g.updated_at
        })));

      case 'rooms':
        const [rooms] = await pool.execute(
          `SELECT r.id, r.name, r.code, r.capacity, r.type, r.equipment, 
                  r.is_available, r.department_id, d.name as department_name,
                  r.created_at, r.updated_at
           FROM rooms r
           LEFT JOIN departments d ON r.department_id = d.id
           ORDER BY r.name`
        );
        return res.json(rooms.map(r => ({
          id: r.id.toString(),
          name: r.name,
          code: r.code,
          capacity: r.capacity,
          type: r.type,
          equipment: r.equipment ? JSON.parse(r.equipment) : [],
          isAvailable: r.is_available,
          departmentId: r.department_id ? r.department_id.toString() : null,
          departmentName: r.department_name,
          createdAt: r.created_at,
          updatedAt: r.updated_at
        })));

      default:
        return res.status(400).json({ error: 'Type de référentiel invalide' });
    }
  } catch (error) {
    console.error('Get referentials error:', error);
    res.status(500).json({ error: 'Erreur lors de la récupération des référentiels' });
  }
});

export default router;

