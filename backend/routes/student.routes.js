import express from 'express';
import pool from '../config/database.js';
import { authenticateToken, requireRole } from '../middleware/auth.js';

const router = express.Router();

// Routes accessibles aux étudiants
router.use(authenticateToken);
router.use(requireRole('student'));

/**
 * GET /api/student/timetable
 * Emploi du temps de l'étudiant
 */
router.get('/timetable', async (req, res) => {
  try {
    // Récupérer les groupes de l'étudiant
    const [studentGroups] = await pool.execute(
      'SELECT group_id FROM student_groups WHERE student_id = ?',
      [req.user.id]
    );

    if (studentGroups.length === 0) {
      return res.json([]);
    }

    const groupIds = studentGroups.map(sg => sg.group_id);

    const [timetables] = await pool.execute(
      `SELECT t.id, t.group_id, t.subject_id, t.teacher_id,
              t.day_of_week, t.start_time, t.end_time, t.room_id, t.type, t.status,
              g.name as group_name, s.name as subject_name, 
              u.name as teacher_name, r.name as room_name, r.code as room_code
       FROM timetables t
       JOIN groups g ON t.group_id = g.id
       JOIN subjects s ON t.subject_id = s.id
       JOIN users u ON t.teacher_id = u.id
       LEFT JOIN rooms r ON t.room_id = r.id
       WHERE t.group_id IN (${groupIds.map(() => '?').join(',')}) AND t.status = 'VALIDATED'
       ORDER BY t.day_of_week, t.start_time`,
      groupIds
    );

    res.json(timetables.map(t => ({
      id: t.id.toString(),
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
      roomCode: t.room_code,
      type: t.type,
      status: t.status
    })));
  } catch (error) {
    console.error('Get student timetable error:', error);
    res.status(500).json({ error: 'Erreur lors de la récupération de l\'emploi du temps' });
  }
});

/**
 * GET /api/student/absences
 * Liste des absences de l'étudiant
 */
router.get('/absences', async (req, res) => {
  try {
    const [absences] = await pool.execute(
      `SELECT a.id, a.timetable_id, a.date, a.justified, a.justification,
              t.subject_id, s.name as subject_name,
              t.day_of_week, t.start_time, t.end_time
       FROM absences a
       JOIN timetables t ON a.timetable_id = t.id
       JOIN subjects s ON t.subject_id = s.id
       WHERE a.student_id = ?
       ORDER BY a.date DESC`,
      [req.user.id]
    );

    res.json(absences.map(a => ({
      id: a.id.toString(),
      timetableId: a.timetable_id.toString(),
      date: a.date,
      justified: a.justified,
      justification: a.justification,
      subjectId: a.subject_id.toString(),
      subjectName: a.subject_name,
      dayOfWeek: a.day_of_week,
      startTime: a.start_time,
      endTime: a.end_time
    })));
  } catch (error) {
    console.error('Get student absences error:', error);
    res.status(500).json({ error: 'Erreur lors de la récupération des absences' });
  }
});

/**
 * GET /api/student/grades
 * Notes de l'étudiant
 */
router.get('/grades', async (req, res) => {
  try {
    const [grades] = await pool.execute(
      `SELECT g.id, g.subject_id, g.teacher_id, g.value, g.coefficient,
              g.type, g.date, g.comment,
              s.name as subject_name, u.name as teacher_name
       FROM grades g
       JOIN subjects s ON g.subject_id = s.id
       JOIN users u ON g.teacher_id = u.id
       WHERE g.student_id = ?
       ORDER BY g.date DESC`,
      [req.user.id]
    );

    res.json(grades.map(grade => ({
      id: grade.id.toString(),
      subjectId: grade.subject_id.toString(),
      subjectName: grade.subject_name,
      teacherId: grade.teacher_id.toString(),
      teacherName: grade.teacher_name,
      value: parseFloat(grade.value),
      coefficient: parseFloat(grade.coefficient),
      type: grade.type,
      date: grade.date,
      comment: grade.comment
    })));
  } catch (error) {
    console.error('Get student grades error:', error);
    res.status(500).json({ error: 'Erreur lors de la récupération des notes' });
  }
});

/**
 * GET /api/student/messages
 * Messages reçus par l'étudiant
 */
router.get('/messages', async (req, res) => {
  try {
    const [messages] = await pool.execute(
      `SELECT m.id, m.sender_id, m.subject, m.content, m.read, m.created_at,
              u.name as sender_name, u.email as sender_email
       FROM messages m
       JOIN users u ON m.sender_id = u.id
       WHERE m.receiver_id = ?
       ORDER BY m.created_at DESC`,
      [req.user.id]
    );

    res.json(messages.map(m => ({
      id: m.id.toString(),
      senderId: m.sender_id.toString(),
      senderName: m.sender_name,
      senderEmail: m.sender_email,
      subject: m.subject,
      content: m.content,
      read: m.read,
      createdAt: m.created_at
    })));
  } catch (error) {
    console.error('Get student messages error:', error);
    res.status(500).json({ error: 'Erreur lors de la récupération des messages' });
  }
});

/**
 * PATCH /api/student/messages/:id/read
 * Marquer un message comme lu
 */
router.patch('/messages/:id/read', async (req, res) => {
  try {
    await pool.execute(
      'UPDATE messages SET read = 1 WHERE id = ? AND receiver_id = ?',
      [req.params.id, req.user.id]
    );

    res.json({ message: 'Message marqué comme lu' });
  } catch (error) {
    console.error('Mark message read error:', error);
    res.status(500).json({ error: 'Erreur lors de la mise à jour du message' });
  }
});

/**
 * GET /api/student/notifications
 * Notifications de l'étudiant
 */
router.get('/notifications', async (req, res) => {
  try {
    const [notifications] = await pool.execute(
      `SELECT id, title, content, type, read, created_at
       FROM notifications
       WHERE user_id = ?
       ORDER BY created_at DESC
       LIMIT 50`,
      [req.user.id]
    );

    res.json(notifications.map(n => ({
      id: n.id.toString(),
      title: n.title,
      content: n.content,
      type: n.type,
      read: n.read,
      createdAt: n.created_at
    })));
  } catch (error) {
    console.error('Get student notifications error:', error);
    res.status(500).json({ error: 'Erreur lors de la récupération des notifications' });
  }
});

/**
 * PATCH /api/student/notifications/:id/read
 * Marquer une notification comme lue
 */
router.patch('/notifications/:id/read', async (req, res) => {
  try {
    await pool.execute(
      'UPDATE notifications SET read = 1 WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.id]
    );

    res.json({ message: 'Notification marquée comme lue' });
  } catch (error) {
    console.error('Mark notification read error:', error);
    res.status(500).json({ error: 'Erreur lors de la mise à jour de la notification' });
  }
});

export default router;

