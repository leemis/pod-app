import "server-only";
import { randomInt } from "node:crypto";

// Song link codes: 10 random letters and digits, about 59 bits (REQ-8 AC2).

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
export const LINK_CODE_LENGTH = 10;
const LINK_CODE = /^[A-Za-z0-9]{10}$/;

export function newLinkCode(): string {
  let code = "";
  for (let i = 0; i < LINK_CODE_LENGTH; i++) code += ALPHABET[randomInt(ALPHABET.length)];
  return code;
}

export function isLinkCode(value: string): boolean {
  return LINK_CODE.test(value);
}
