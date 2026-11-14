import { Router } from 'express';
import { requireAuth } from '../../middleware/auth';
import { adminStatsRouter } from './stats';
import { adminUsersRouter } from './users';
import { adminFinanceRouter } from './finance';
import { adminDeliveriesRouter } from './deliveries';
import { adminContentRouter } from './content';
import { adminSupportRouter } from './support';
import { adminAdminsRouter, adminAuditRouter, adminSettingsRouter } from './system';

export const adminRouter = Router();
adminRouter.use(requireAuth);

adminRouter.use('/stats', adminStatsRouter);
adminRouter.use('/users', adminUsersRouter);
adminRouter.use(adminFinanceRouter);
adminRouter.use('/deliveries', adminDeliveriesRouter);
adminRouter.use(adminContentRouter);
adminRouter.use('/support', adminSupportRouter);
adminRouter.use('/audit-logs', adminAuditRouter);
adminRouter.use('/admins', adminAdminsRouter);
adminRouter.use('/settings', adminSettingsRouter);
