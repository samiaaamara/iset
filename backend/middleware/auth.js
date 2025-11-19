import jwt from 'jsonwebtoken';
import pool from '../config/database.js';

/**
 * Middleware d'authentification JWT
 */
export const authenticateToken = async (req, res, next) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

    if (!token) {
      return res.status(401).json({ 
        error: 'Token d\'authentification manquant' 
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // Vérifier que l'utilisateur existe toujours en base
    const [users] = await pool.execute(
      'SELECT id, email, name, role, active FROM users WHERE id = ?',
      [decoded.userId]
    );

    if (users.length === 0 || !users[0].active) {
      return res.status(401).json({ 
        error: 'Utilisateur invalide ou désactivé' 
      });
    }

    req.user = users[0];
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Token expiré' });
    }
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({ error: 'Token invalide' });
    }
    return res.status(500).json({ error: 'Erreur d\'authentification' });
  }
};

/**
 * Middleware de vérification de rôle
 */
export const requireRole = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentification requise' });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ 
        error: 'Permissions insuffisantes pour cette action' 
      });
    }

    next();
  };
};

/**
 * Middleware pour vérifier si l'utilisateur est admin ou directeur
 */
export const requireAdminOrDirector = requireRole('admin', 'director');

/**
 * Middleware pour vérifier si l'utilisateur est admin uniquement
 */
export const requireAdmin = requireRole('admin');

