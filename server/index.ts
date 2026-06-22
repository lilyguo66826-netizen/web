import { createProductionDatabase, seedAdminUser } from './db.js';
import { createApp } from './http.js';

const PORT = Number(process.env.PORT ?? 4174);
const ADMIN_USERNAME = process.env.ADMIN_USERNAME ?? 'admin';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD ?? 'admin123';

const db = createProductionDatabase();
seedAdminUser(db, {
  username: ADMIN_USERNAME,
  password: ADMIN_PASSWORD,
});

createApp(db).listen(PORT, () => {
  console.log(`Cloud storage table API listening on http://localhost:${PORT}`);
});
