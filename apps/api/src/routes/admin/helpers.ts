import type { Prisma } from '@prisma/client';

export function dateRange(from?: string, to?: string, defaultDays = 30): { from: Date; to: Date } {
  const end = to ? new Date(to) : new Date();
  const start = from ? new Date(from) : new Date(end.getTime() - defaultDays * 86400000);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    const safeEnd = new Date();
    return { from: new Date(safeEnd.getTime() - defaultDays * 86400000), to: safeEnd };
  }
  return { from: start, to: end };
}

export function dayKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function buildDaySeries(days: number): string[] {
  const keys: string[] = [];
  const today = new Date();
  for (let offset = days - 1; offset >= 0; offset -= 1) {
    keys.push(dayKey(new Date(today.getTime() - offset * 86400000)));
  }
  return keys;
}

export function transactionWhere(query: {
  status?: string;
  simulated?: boolean;
  search?: string;
  from?: string;
  to?: string;
  network?: string;
  email?: string;
}): Prisma.TransactionWhereInput {
  const { from, to } = dateRange(query.from, query.to, 3650);
  return {
    ...(query.status ? { status: query.status as never } : {}),
    ...(query.simulated !== undefined ? { isSimulated: query.simulated } : {}),
    ...(query.network ? { network: query.network as never } : {}),
    ...(query.email ? { email: { contains: query.email, mode: 'insensitive' } } : {}),
    ...(query.from || query.to ? { createdAt: { gte: from, lte: to } } : {}),
    ...(query.search
      ? {
          OR: [
            { reference: { contains: query.search, mode: 'insensitive' } },
            { phone: { contains: query.search } },
            { email: { contains: query.search, mode: 'insensitive' } },
            { user: { fullName: { contains: query.search, mode: 'insensitive' } } },
            { user: { email: { contains: query.search, mode: 'insensitive' } } },
            { message: { reference: { contains: query.search, mode: 'insensitive' } } },
            { message: { subject: { contains: query.search, mode: 'insensitive' } } },
          ],
        }
      : {}),
  };
}

export function messageWhere(query: {
  status?: string;
  simulated?: boolean;
  search?: string;
}): Prisma.MessageWhereInput {
  return {
    paidAt: { not: null },
    ...(query.status ? { status: query.status as never } : {}),
    ...(query.simulated !== undefined ? { isSimulated: query.simulated } : {}),
    ...(query.search
      ? {
          OR: [
            { reference: { contains: query.search, mode: 'insensitive' } },
            { subject: { contains: query.search, mode: 'insensitive' } },
            { recipientFullName: { contains: query.search, mode: 'insensitive' } },
            { recipientPhone: { contains: query.search } },
            { user: { fullName: { contains: query.search, mode: 'insensitive' } } },
            { user: { email: { contains: query.search, mode: 'insensitive' } } },
            { deliveryReference: { contains: query.search, mode: 'insensitive' } },
          ],
        }
      : {}),
  };
}

export function toCsv(rows: Array<Record<string, unknown>>, columns: string[]): string {
  const escape = (value: unknown): string => {
    const text = value === null || value === undefined ? '' : String(value);
    return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  const lines = [columns.join(',')];
  for (const row of rows) lines.push(columns.map((column) => escape(row[column])).join(','));
  return `${lines.join('\r\n')}\r\n`;
}
