import express from 'express';
import { body, query, validationResult } from 'express-validator';
import pool from '../config/database.js';
import { authenticateToken, requireRole } from '../middleware/auth.js';

const router = express.Router();

// Routes accessibles aux directeurs et admins
router.use(authenticateToken);
router.use(requireRole('director', 'admin'));

/**
 * GET /api/director/stats/:departmentId
 * Statistiques du département
 */
router.get('/stats/:departmentId', async (req, res) => {
  try {
    const { departmentId } = req.params;

    // Compter les étudiants
    const [studentsCount] = await pool.execute(
      `SELECT COUNT(DISTINCT sg.student_id) as total
       FROM student_groups sg
       JOIN groups g ON sg.group_id = g.id
       WHERE g.department_id = ?`,
      [departmentId]
    );

    // Compter les enseignants
    const [teachersCount] = await pool.execute(
      `SELECT COUNT(DISTINCT t.teacher_id) as total
       FROM timetables t
       JOIN groups g ON t.group_id = g.id
       WHERE g.department_id = ?`,
      [departmentId]
    );

    // Compter les matières
    const [subjectsCount] = await pool.execute(
      'SELECT COUNT(*) as total FROM subjects WHERE department_id = ?',
      [departmentId]
    );

    // Compter les groupes
    const [groupsCount] = await pool.execute(
      'SELECT COUNT(*) as total FROM groups WHERE department_id = ?',
      [departmentId]
    );

    // Taux d'absentéisme
    const [absenteeism] = await pool.execute(
      `SELECT 
         COUNT(DISTINCT a.student_id) as absent_students,
         COUNT(DISTINCT sg.student_id) as total_students
       FROM absences a
       JOIN student_groups sg ON a.student_id = sg.student_id
       JOIN groups g ON sg.group_id = g.id
       WHERE g.department_id = ? AND a.date >= DATE_SUB(NOW(), INTERVAL 30 DAY)`,
      [departmentId]
    );

    const absenteeismRate = absenteeism[0].total_students > 0
      ? (absenteeism[0].absent_students / absenteeism[0].total_students) * 100
      : 0;

    // Moyenne des notes
    const [avgGrade] = await pool.execute(
      `SELECT AVG(g.value) as average
       FROM grades g
       JOIN subjects s ON g.subject_id = s.id
       WHERE s.department_id = ?`,
      [departmentId]
    );

    // Nombre de conflits
    const [conflictsCount] = await pool.execute(
      `SELECT COUNT(DISTINCT tc.id) as total
       FROM timetable_conflicts tc
       JOIN conflict_timetables ct ON tc.id = ct.conflict_id
       JOIN timetables t ON ct.timetable_id = t.id
       JOIN groups g ON t.group_id = g.id
       WHERE g.department_id = ?`,
      [departmentId]
    );

    res.json({
      totalStudents: studentsCount[0].total || 0,
      totalTeachers: teachersCount[0].total || 0,
      totalSubjects: subjectsCount[0].total || 0,
      totalGroups: groupsCount[0].total || 0,
      absenteeismRate: parseFloat(absenteeismRate.toFixed(2)),
      averageGrade: avgGrade[0].average ? parseFloat(avgGrade[0].average.toFixed(2)) : 0,
      roomOccupancyRate: 0, // À calculer selon les besoins
      conflictsCount: conflictsCount[0].total || 0
    });
  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({ error: 'Erreur lors de la récupération des statistiques' });
  }
});

/**
 * GET /api/director/timetables
 * Liste des emplois du temps
 */
router.get('/timetables', [
  query('departmentId').optional().isInt(),
  query('groupId').optional().isInt(),
  query('status').optional().isIn(['PROPOSED', 'VALIDATED', 'REJECTED', 'CONFLICT'])
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { departmentId, groupId, status } = req.query;
    let query = `
      SELECT t.id, t.department_id, t.group_id, t.subject_id, t.teacher_id,
             t.day_of_week, t.start_time, t.end_time, t.room_id, t.type, t.status,
             g.name as group_name, s.name as subject_name, 
             u.name as teacher_name, r.name as room_name,
             t.created_at, t.updated_at
      FROM timetables t
      JOIN groups g ON t.group_id = g.id
      JOIN subjects s ON t.subject_id = s.id
      JOIN users u ON t.teacher_id = u.id
      LEFT JOIN rooms r ON t.room_id = r.id
      WHERE 1=1
    `;
    const params = [];

    if (departmentId) {
      query += ' AND t.department_id = ?';
      params.push(departmentId);
    }

    if (groupId) {
      query += ' AND t.group_id = ?';
      params.push(groupId);
    }

    if (status) {
      query += ' AND t.status = ?';
      params.push(status);
    }

    query += ' ORDER BY t.day_of_week, t.start_time';

    const [timetables] = await pool.execute(query, params);

    res.json(timetables.map(t => ({
      id: t.id.toString(),
      departmentId: t.department_id ? t.department_id.toString() : null,
      groupId: t.group_id.toString(),
      groupName: t.group_name,
      subjectId: t.subject_id.toString(),
      subjectName: t.subject_name,
      teacherId: t.teacher_id.toString(),
      teacherName: t.teacher_name,
      dayOfWeek: t.day_of_week,
      startTime: t.start_time,
      endTime: t.end_time,
      roomId: t.room_id ? t.room_id.toString() : null,
      roomName: t.room_name,
      type: t.type,
      status: t.status,
      createdAt: t.created_at,
      updatedAt: t.updated_at
    })));
  } catch (error) {
    console.error('Get timetables error:', error);
    res.status(500).json({ error: 'Erreur lors de la récupération des emplois du temps' });
  }
});

/**
 * POST /api/director/timetables
 * Créer un emploi du temps
 */
router.post('/timetables', [
  body('groupId').isInt(),
  body('subjectId').isInt(),
  body('teacherId').isInt(),
  body('dayOfWeek').isInt({ min: 0, max: 6 }),
  body('startTime').matches(/^([0-1][0-9]|2[0-3]):[0-5][0-9]:[0-5][0-9]$/),
  body('endTime').matches(/^([0-1][0-9]|2[0-3]):[0-5][0-9]:[0-5][0-9]$/),
  body('type').isIn(['COURSE', 'TD', 'TP', 'EXAM']),
  body('roomId').optional().isInt(),
  body('departmentId').optional().isInt()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { groupId, subjectId, teacherId, dayOfWeek, startTime, endTime, type, roomId, departmentId } = req.body;

    // Récupérer le department_id depuis le groupe si non fourni
    let deptId = departmentId;
    if (!deptId) {
      const [groups] = await pool.execute('SELECT department_id FROM groups WHERE id = ?', [groupId]);
      if (groups.length > 0) {
        deptId = groups[0].department_id;
      }
    }

    const [result] = await pool.execute(
      `INSERT INTO timetables 
       (department_id, group_id, subject_id, teacher_id, day_of_week, start_time, end_time, room_id, type, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'PROPOSED', NOW(), NOW())`,
      [deptId, groupId, subjectId, teacherId, dayOfWeek, startTime, endTime, roomId || null, type]
    );

    // Récupérer l'emploi du temps créé
    const [timetables] = await pool.execute(
      `SELECT t.id, t.department_id, t.group_id, t.subject_id, t.teacher_id,
              t.day_of_week, t.start_time, t.end_time, t.room_id, t.type, t.status,
              g.name as group_name, s.name as subject_name, 
              u.name as teacher_name, r.name as room_name,
              t.created_at, t.updated_at
       FROM timetables t
       JOIN groups g ON t.group_id = g.id
       JOIN subjects s ON t.subject_id = s.id
       JOIN users u ON t.teacher_id = u.id
       LEFT JOIN rooms r ON t.room_id = r.id
       WHERE t.id = ?`,
      [result.insertId]
    );

    const timetable = timetables[0];
    res.status(201).json({
      id: timetable.id.toString(),
      departmentId: timetable.department_id ? timetable.department_id.toString() : null,
      groupId: timetable.group_id.toString(),
      groupName: timetable.group_name,
      subjectId: timetable.subject_id.toString(),
      subjectName: timetable.subject_name,
      teacherId: timetable.teacher_id.toString(),
      teacherName: timetable.teacher_name,
      dayOfWeek: timetable.day_of_week,
      startTime: timetable.start_time,
      endTime: timetable.end_time,
      roomId: timetable.room_id ? timetable.room_id.toString() : null,
      roomName: timetable.room_name,
      type: timetable.type,
      status: timetable.status,
      createdAt: timetable.created_at,
      updatedAt: timetable.updated_at
    });
  } catch (error) {
    console.error('Create timetable error:', error);
    res.status(500).json({ error: 'Erreur lors de la création de l\'emploi du temps' });
  }
});

/**
 * GET /api/director/conflicts
 * Liste des conflits d'emploi du temps
 */
router.get('/conflicts', async (req, res) => {
  try {
    const [conflicts] = await pool.execute(
      `SELECT tc.id, tc.type, tc.description, tc.severity, tc.suggested_solution,
              GROUP_CONCAT(ct.timetable_id) as affected_timetables,
              tc.created_at, tc.updated_at
       FROM timetable_conflicts tc
       LEFT JOIN conflict_timetables ct ON tc.id = ct.conflict_id
       GROUP BY tc.id
       ORDER BY tc.severity DESC, tc.created_at DESC`
    );

    res.json(conflicts.map(conflict => ({
      id: conflict.id.toString(),
      type: conflict.type,
      description: conflict.description,
      severity: conflict.severity,
      suggestedSolution: conflict.suggested_solution,
      affectedTimetables: conflict.affected_timetables 
        ? conflict.affected_timetables.split(',').map(id => id.toString())
        : [],
      createdAt: conflict.created_at,
      updatedAt: conflict.updated_at
    })));
  } catch (error) {
    console.error('Get conflicts error:', error);
    res.status(500).json({ error: 'Erreur lors de la récupération des conflits' });
  }
});

/**
 * GET /api/director/subjects
 * Liste des matières
 */
router.get('/subjects', [
  query('departmentId').optional().isInt()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { departmentId } = req.query;
    let query = `
      SELECT s.id, s.name, s.code, s.credits, s.semester, s.department_id,
             s.description, s.prerequisites, d.name as department_name,
             s.created_at, s.updated_at
      FROM subjects s
      LEFT JOIN departments d ON s.department_id = d.id
      WHERE 1=1
    `;
    const params = [];

    if (departmentId) {
      query += ' AND s.department_id = ?';
      params.push(departmentId);
    }

    query += ' ORDER BY s.name';

    const [subjects] = await pool.execute(query, params);

    res.json(subjects.map(s => ({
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
  } catch (error) {
    console.error('Get subjects error:', error);
    res.status(500).json({ error: 'Erreur lors de la récupération des matières' });
  }
});

/**
 * GET /api/director/groups
 * Liste des groupes
 */
router.get('/groups', [
  query('departmentId').optional().isInt()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { departmentId } = req.query;
    let query = `
      SELECT g.id, g.name, g.code, g.department_id, g.semester,
             g.student_count, g.max_capacity, d.name as department_name,
             g.created_at, g.updated_at
      FROM groups g
      LEFT JOIN departments d ON g.department_id = d.id
      WHERE 1=1
    `;
    const params = [];

    if (departmentId) {
      query += ' AND g.department_id = ?';
      params.push(departmentId);
    }

    query += ' ORDER BY g.name';

    const [groups] = await pool.execute(query, params);

    res.json(groups.map(g => ({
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
  } catch (error) {
    console.error('Get groups error:', error);
    res.status(500).json({ error: 'Erreur lors de la récupération des groupes' });
  }
});

/**
 * GET /api/director/makeup
 * Liste des sessions de rattrapage
 */
router.get('/makeup', [
  query('status').optional().isIn(['REQUESTED', 'APPROVED', 'REJECTED', 'COMPLETED'])
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { status } = req.query;
    let query = `
      SELECT ms.id, ms.subject_id, ms.group_id, ms.teacher_id,
             ms.original_date, ms.makeup_date, ms.reason, ms.status,
             ms.room_id, ms.duration,
             s.name as subject_name, g.name as group_name,
             u.name as teacher_name, r.name as room_name,
             ms.created_at, ms.updated_at
      FROM makeup_sessions ms
      JOIN subjects s ON ms.subject_id = s.id
      JOIN groups g ON ms.group_id = g.id
      JOIN users u ON ms.teacher_id = u.id
      LEFT JOIN rooms r ON ms.room_id = r.id
      WHERE 1=1
    `;
    const params = [];

    if (status) {
      query += ' AND ms.status = ?';
      params.push(status);
    }

    query += ' ORDER BY ms.makeup_date DESC';

    const [sessions] = await pool.execute(query, params);

    res.json(sessions.map(ms => ({
      id: ms.id.toString(),
      subjectId: ms.subject_id.toString(),
      subjectName: ms.subject_name,
      groupId: ms.group_id.toString(),
      groupName: ms.group_name,
      teacherId: ms.teacher_id.toString(),
      teacherName: ms.teacher_name,
      originalDate: ms.original_date,
      makeupDate: ms.makeup_date,
      reason: ms.reason,
      status: ms.status,
      roomId: ms.room_id ? ms.room_id.toString() : null,
      roomName: ms.room_name,
      duration: ms.duration,
      createdAt: ms.created_at,
      updatedAt: ms.updated_at
    })));
  } catch (error) {
    console.error('Get makeup sessions error:', error);
    res.status(500).json({ error: 'Erreur lors de la récupération des sessions de rattrapage' });
  }
});

/**
 * PATCH /api/director/makeup/:id/approve
 * Approuver une session de rattrapage
 */
router.patch('/makeup/:id/approve', async (req, res) => {
  try {
    await pool.execute(
      'UPDATE makeup_sessions SET status = "APPROVED", updated_at = NOW() WHERE id = ?',
      [req.params.id]
    );

    res.json({ message: 'Session de rattrapage approuvée' });
  } catch (error) {
    console.error('Approve makeup error:', error);
    res.status(500).json({ error: 'Erreur lors de l\'approbation' });
  }
});

/**
 * PATCH /api/director/makeup/:id/reject
 * Rejeter une session de rattrapage
 */
router.patch('/makeup/:id/reject', async (req, res) => {
  try {
    await pool.execute(
      'UPDATE makeup_sessions SET status = "REJECTED", updated_at = NOW() WHERE id = ?',
      [req.params.id]
    );

    res.json({ message: 'Session de rattrapage rejetée' });
  } catch (error) {
    console.error('Reject makeup error:', error);
    res.status(500).json({ error: 'Erreur lors du rejet' });
  }
});

export default router;

