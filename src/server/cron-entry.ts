import { startCron } from './cron';

startCron(process.env.DB_PATH ?? '/data/misplantas.db');
