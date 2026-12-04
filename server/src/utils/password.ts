import bcrypt from "bcrypt";
import { BCRYPT_COST } from "../config/auth";

export const hashPassword = (plain: string) => bcrypt.hash(plain, BCRYPT_COST);

export const verifyPassword = (plain: string, hash: string) =>
  bcrypt.compare(plain, hash);

export const normalizeSecurityAnswer = (answer: string) =>
  answer.trim().toLowerCase();

// Account na milne par bhi compare chalao, taaki response time se email ka pata na chale
export const DUMMY_HASH = bcrypt.hashSync(
  "dummy-password-for-timing",
  BCRYPT_COST,
);
