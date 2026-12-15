import express from 'express';
import { apiRouter } from '../server/routes/api';

const app = express();
app.use(express.json({ limit: '15mb' }));
app.use('/api', apiRouter);

export default app;
