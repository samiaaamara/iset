import bcrypt from 'bcryptjs';

/**
 * Hash un mot de passe
 */
export const hashPassword = async (password) => {
  const salt = await bcrypt.genSalt(10);
  return await bcrypt.hash(password, salt);
};

/**
 * Compare un mot de passe avec un hash
 */
export const comparePassword = async (password, hash) => {
  return await bcrypt.compare(password, hash);
};

