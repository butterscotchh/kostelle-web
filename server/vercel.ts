import express from 'express';
import { apiRouter } from './routes/api';

const app = express();
app.use(express.json({ limit: '15mb' }));
app.use('/api', apiRouter);
app.use('/', apiRouter);

export default app;
