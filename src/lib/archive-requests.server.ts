import { createHash, randomBytes } from "node:crypto";
import { getSql } from "@/lib/db";

export const ARCHIVE_ROLES = [
  "University",
  "Newsroom",
  "Library or archive",
  "Legislature",
] as const;

export type ArchiveRole = (typeof ARCHIVE_ROLES)[number];

export function isArchiveRole(value: unknown): value is ArchiveRole {
  return typeof value === "string" && ARCHIVE_ROLES.includes(value as ArchiveRole);
}

export type ArchiveRequestStatus = {
  institution: string;
  status: string;
  submittedAt: string;
};

export function hashArchiveReceiptCode(code: string): string {
  return createHash("sha256").update(code).digest("hex");
}

export async function createArchiveRequest(input: {
  institution: string;
  email: string;
  role: ArchiveRole;
}): Promise<{ receiptCode: string }> {
  const institution = input.institution.trim();
  const email = input.email.trim();
  if (
    institution.length < 2 ||
    institution.length > 160 ||
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    !isArchiveRole(input.role)
  ) {
    throw new Error("Enter a valid institution, work email, and role.");
  }

  const receiptCode = randomBytes(24).toString("base64url");
  const sql = await getSql();
  await sql.query(
    `insert into archive_requests (receipt_hash, institution, email, role)
     values ($1, $2, $3, $4)`,
    [hashArchiveReceiptCode(receiptCode), institution, email, input.role],
  );
  return { receiptCode };
}

export async function getArchiveRequestStatus(code: string): Promise<ArchiveRequestStatus | null> {
  if (!/^[A-Za-z0-9_-]{32}$/.test(code)) return null;
  const sql = await getSql();
  const rows = await sql.query<ArchiveRequestStatus>(
    `select institution, status, submitted_at as "submittedAt"
     from archive_requests
     where receipt_hash = $1`,
    [hashArchiveReceiptCode(code)],
  );
  return rows[0] ?? null;
}
