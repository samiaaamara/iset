import express from 'express';
import { body, validationResult } from 'express-validator';
import pool from '../config/database.js';
import { authenticateToken, requireRole } from '../middleware/auth.js';

const router = express.Router();

// Routes accessibles aux enseignants
router.use(authenticateToken);
router.use(requireRole('teacher'));

/**
 * GET /api/teacher/timetable
 * Emploi du temps de l'enseignant
 */
router.get('/timetable', async (req, res) => {
  try {
    const [timetables] = await pool.execute(
      `SELECT t.id, t.group_id, t.subject_id,
              t.day_of_week, t.start_time, t.end_time, t.room_id, t.type, t.status,
              g.name as group_name, s.name as subject_name, 
              r.name as room_name, r.code as room_code
       FROM timetables t
       JOIN groups g ON t.group_id = g.id
       JOIN subjects s ON t.subject_id = s.id
       LEFT JOIN rooms r ON t.room_id = r.id
       WHERE t.teacher_id = ? AND t.status = 'VALIDATED'
       ORDER BY t.day_of_week, t.start_time`,
      [req.user.id]
    );

    res.json(timetables.map(t => ({
      id: t.id.toString(),
      groupId: t.group_id.toString(),
      groupName: t.group_name,
      subjectId: t.subject_id.toString(),
      subjectName: t.subject_name,
      dayOfWeek: t.day_of_week,
      startTime: t.start_time,
      endTime: t.end_time,
      roomId: t.room_id ? t.room_id.toString() : null,
      roomName: t.room_name,
      roomCode: t.room_code,
      type: t.type,
      status: t.status
    })));
  } catch (error) {
    console.error('Get teacher timetable error:', error);
    res.status(500).json({ error: 'Erreur lors de la récupération de l\'emploi du temps' });
  }
});

/**
 * GET /api/teacher/absences
 * Liste des absences pour les cours de l'enseignant
 */
router.get('/absences', async (req, res) => {
  try {
    const [absences] = await pool.execute(
      `SELECT a.id, a.student_id, a.timetable_id, a.date, a.justified, a.justification,
              u.name as student_name, u.email as student_email,
              s.name as subject_name, g.name as group_name,
              t.day_of_week, t.start_time, t.end_time
       FROM absences a
       JOIN timetables t ON a.timetable_id = t.id
       JOIN users u ON a.student_id = u.id
       JOIN subjects s ON t.subject_id = s.id
       JOIN groups g ON t.group_id = g.id
       WHERE t.teacher_id = ?
       ORDER BY a.date DESC`,
      [req.user.id]
    );

    res.json(absences.map(a => ({
      id: a.id.toString(),
      studentId: a.student_id.toString(),
      studentName: a.student_name,
      studentEmail: a.student_email,
      timetableId: a.timetable_id.toString(),
      date: a.date,
      justified: a.justified,
      justification: a.justification,
      subjectName: a.subject_name,
      groupName: a.group_name,
      dayOfWeek: a.day_of_week,
      startTime: a.start_time,
      endTime: a.end_time
    })));
  } catch (error) {
    console.error('Get teacher absences error:', error);
    res.status(500).json({ error: 'Erreur lors de la récupération des absences' });
  }
});

/**
 * POST /api/teacher/absences
 * Enregistrer une absence
 */
router.post('/absences', [
  body('studentId').isInt(),
  body('timetableId').isInt(),
  body('date').isISO8601().toDate(),
  body('justified').optional().isBoolean(),
  body('justification').optional().trim()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { studentId, timetableId, date, justified = false, justification } = req.body;

    // Vérifier que le cours appartient à l'enseignant
    const [timetables] = await pool.execute(
      'SELECT id FROM timetables WHERE id = ? AND teacher_id = ?',
      [timetableId, req.user.id]
    );

    if (timetables.length === 0) {
      return res.status(403).json({ error: 'Vous n\'êtes pas autorisé à enregistrer une absence pour ce cours' });
    }

    const [result] = await pool.execute(
      `INSERT INTO absences (student_id, timetable_id, date, justified, justification, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, NOW(), NOW())
       ON DUPLICATE KEY UPDATE justified = ?, justification = ?, updated_at = NOW()`,
      [studentId, timetableId, date, justified, justification, justified, justification]
    );

    res.status(201).json({ message: 'Absence enregistrée', id: result.insertId });
  } catch (error) {
    console.error('Create absence error:', error);
    res.status(500).json({ error: 'Erreur lors de l\'enregistrement de l\'absence' });
  }
});

/**
 * GET /api/teacher/makeup
 * Sessions de rattrapage de l'enseignant
 */
router.get('/makeup', async (req, res) => {
  try {
    const [sessions] = await pool.execute(
      `SELECT ms.id, ms.subject_id, ms.group_id,
              ms.original_date, ms.makeup_date, ms.reason, ms.status,
              ms.room_id, ms.duration,
              s.name as subject_name, g.name as group_name,
              r.name as room_name
       FROM makeup_sessions ms
       JOIN subjects s ON ms.subject_id = s.id
       JOIN groups g ON ms.group_id = g.id
       LEFT JOIN rooms r ON ms.room_id = r.id
       WHERE ms.teacher_id = ?
       ORDER BY ms.makeup_date DESC`,
      [req.user.id]
    );

    res.json(sessions.map(ms => ({
      id: ms.id.toString(),
      subjectId: ms.subject_id.toString(),
      subjectName: ms.subject_name,
      groupId: ms.group_id.toString(),
      groupName: ms.group_name,
      originalDate: ms.original_date,
      makeupDate: ms.makeup_date,
      reason: ms.reason,
      status: ms.status,
      roomId: ms.room_id ? ms.room_id.toString() : null,
      roomName: ms.room_name,
      duration: ms.duration
    })));
  } catch (error) {
    console.error('Get teacher makeup sessions error:', error);
    res.status(500).json({ error: 'Erreur lors de la récupération des sessions de rattrapage' });
  }
});

/**
 * POST /api/teacher/makeup
 * Demander une session de rattrapage
 */
router.post('/makeup', [
  body('subjectId').isInt(),
  body('groupId').isInt(),
  body('originalDate').isISO8601().toDate(),
  body('makeupDate').isISO8601().toDate(),
  body('reason').trim().notEmpty(),
  body('roomId').optional().isInt(),
  body('duration').optional().isInt({ min: 30, max: 240 })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { subjectId, groupId, originalDate, makeupDate, reason, roomId, duration = 90 } = req.body;

    const [result] = await pool.execute(
      `INSERT INTO makeup_sessions 
       (subject_id, group_id, teacher_id, original_date, makeup_date, reason, status, room_id, duration, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, 'REQUESTED', ?, ?, NOW(), NOW())`,
      [subjectId, groupId, req.user.id, originalDate, makeupDate, reason, roomId || null, duration]
    );

    res.status(201).json({ 
      message: 'Demande de session de rattrapage créée',
      id: result.insertId 
    });
  } catch (error) {
    console.error('Create makeup session error:', error);
    res.status(500).json({ error: 'Erreur lors de la création de la session de rattrapage' });
  }
});

/**
 * GET /api/teacher/messages
 * Messages de l'enseignant
 */
router.get('/messages', async (req, res) => {
  try {
    const [messages] = await pool.execute(
      `SELECT m.id, m.sender_id, m.receiver_id, m.subject, m.content, m.read, m.created_at,
              u.name as other_user_name, u.email as other_user_email,
              CASE WHEN m.sender_id = ? THEN 'sent' ELSE 'received' END as direction
       FROM messages m
       JOIN users u ON (m.sender_id = ? AND u.id = m.receiver_id) OR (m.receiver_id = ? AND u.id = m.sender_id)
       WHERE m.sender_id = ? OR m.receiver_id = ?
       ORDER BY m.created_at DESC`,
      [req.user.id, req.user.id, req.user.id, req.user.id, req.user.id]
    );

    res.json(messages.map(m => ({
      id: m.id.toString(),
      senderId: m.sender_id.toString(),
      receiverId: m.receiver_id.toString(),
      otherUserName: m.other_user_name,
      otherUserEmail: m.other_user_email,
      subject: m.subject,
      content: m.content,
      read: m.read,
      direction: m.direction,
      createdAt: m.created_at
    })));
  } catch (error) {
    console.error('Get teacher messages error:', error);
    res.status(500).json({ error: 'Erreur lors de la récupération des messages' });
  }
});

/**
 * POST /api/teacher/messages
 * Envoyer un message
 */
router.post('/messages', [
  body('receiverId').isInt(),
  body('subject').optional().trim(),
  body('content').trim().notEmpty()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { receiverId, subject, content } = req.body;

    const [result] = await pool.execute(
      `INSERT INTO messages (sender_id, receiver_id, subject, content, read, created_at, updated_at)
       VALUES (?, ?, ?, ?, 0, NOW(), NOW())`,
      [req.user.id, receiverId, subject || null, content]
    );

    res.status(201).json({ 
      message: 'Message envoyé',
      id: result.insertId 
    });
  } catch (error) {
    console.error('Send message error:', error);
    res.status(500).json({ error: 'Erreur lors de l\'envoi du message' });
  }
});

export default router;

