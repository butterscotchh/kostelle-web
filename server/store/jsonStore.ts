import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  Invoice,
  Kos,
  NotificationItem,
  RegisteredAccount,
  RentalApplication,
  RoomUnit,
} from '../types';
import { reconcileKosWithRooms } from '../utils/formatters';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function resolveDataDir(): string {
  const relativeDir = path.resolve(__dirname, '../data');
  if (fs.existsSync(relativeDir)) {
    return relativeDir;
  }
  const cwdDir = path.resolve(process.cwd(), 'server/data');
  if (fs.existsSync(cwdDir)) {
    return cwdDir;
  }
  return relativeDir;
}

const DATA_DIR = resolveDataDir();
const TMP_DATA_DIR = path.join(os.tmpdir(), 'kostelle-data');

function readJsonFile<T>(fileName: string, fallback: T): T {
  const tmpPath = path.join(TMP_DATA_DIR, fileName);
  if (fs.existsSync(tmpPath)) {
    try {
      return JSON.parse(fs.readFileSync(tmpPath, 'utf-8')) as T;
    } catch {
      // Fallback to bundled DATA_DIR
    }
  }
  const filePath = path.join(DATA_DIR, fileName);
  try {
    const raw = fs.readFileSync(filePath, 'utf-8');
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJsonFile<T>(fileName: string, data: T): void {
  const serialized = JSON.stringify(data, null, 2);
  const filePath = path.join(DATA_DIR, fileName);
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(filePath, serialized, 'utf-8');
  } catch {
    try {
      fs.mkdirSync(TMP_DATA_DIR, { recursive: true });
      fs.writeFileSync(path.join(TMP_DATA_DIR, fileName), serialized, 'utf-8');
    } catch {
      // Keep in-memory state if filesystem is completely read-only
    }
  }
}

export interface KostelleDatabaseState {
  kosList: Kos[];
  roomUnits: RoomUnit[];
  applications: RentalApplication[];
  invoices: Invoice[];
  notifications: NotificationItem[];
  accounts: Record<string, RegisteredAccount>;
}

const initialRooms = readJsonFile<RoomUnit[]>('rooms.json', []);
const initialKos = reconcileKosWithRooms(readJsonFile<Kos[]>('kos.json', []), initialRooms);

const state: KostelleDatabaseState = {
  kosList: initialKos,
  roomUnits: initialRooms,
  applications: readJsonFile<RentalApplication[]>('applications.json', []),
  invoices: readJsonFile<Invoice[]>('invoices.json', []),
  notifications: readJsonFile<NotificationItem[]>('notifications.json', []),
  accounts: readJsonFile<Record<string, RegisteredAccount>>('accounts.json', {}),
};

export function getDbState(): KostelleDatabaseState {
  return state;
}

export function saveKosList(kosList: Kos[]): Kos[] {
  state.kosList = reconcileKosWithRooms(kosList, state.roomUnits);
  writeJsonFile('kos.json', state.kosList);
  return state.kosList;
}

export function saveRoomUnits(roomUnits: RoomUnit[]): { roomUnits: RoomUnit[]; kosList: Kos[] } {
  state.roomUnits = roomUnits;
  state.kosList = reconcileKosWithRooms(state.kosList, roomUnits);
  writeJsonFile('rooms.json', state.roomUnits);
  writeJsonFile('kos.json', state.kosList);
  return { roomUnits: state.roomUnits, kosList: state.kosList };
}

export function saveApplications(applications: RentalApplication[]): RentalApplication[] {
  state.applications = applications;
  writeJsonFile('applications.json', state.applications);
  return state.applications;
}

export function saveInvoices(invoices: Invoice[]): Invoice[] {
  state.invoices = invoices;
  writeJsonFile('invoices.json', state.invoices);
  return state.invoices;
}

export function saveNotifications(notifications: NotificationItem[]): NotificationItem[] {
  state.notifications = notifications;
  writeJsonFile('notifications.json', state.notifications);
  return state.notifications;
}

export function saveAccounts(
  accounts: Record<string, RegisteredAccount>
): Record<string, RegisteredAccount> {
  state.accounts = accounts;
  writeJsonFile('accounts.json', state.accounts);
  return state.accounts;
}
