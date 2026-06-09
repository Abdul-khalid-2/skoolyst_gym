import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { Permission } from '../database/entity/Permission';
import { RolePermission } from '../database/entity/RolePermission';
import { Role } from '../database/entity/Role';
import { Request, Response } from 'express';

const DEV_DB_URL = 'postgres://postgres:cfn-bhc-777@13.202.63.142:3001/dev.cfn'
const PROD_DB_URL = 'postgres://postgres:cfn-bhc-777@13.202.63.142:3001/skoolystfitnest'
const localDataSource = new DataSource({
    type: 'postgres',
    url: 'postgres://postgres:password@127.0.0.1:3001/skoolystfitnest',
    entities: [Permission, RolePermission, Role],
});

const devDataSource = new DataSource({
    type: 'postgres',
    url: PROD_DB_URL,
    entities: [Permission, RolePermission, Role],
});

export const syncPermissions = async (req: Request, res: Response) => {
    await localDataSource.initialize();
    await devDataSource.initialize();

    // ----------------------------
    // STEP 1: Sync Permissions
    // ----------------------------
    const localPermissionRepo = localDataSource.getRepository(Permission);
    const devPermissionRepo = devDataSource.getRepository(Permission);
    const localPermissions = await localPermissionRepo.find();
    const devPermissions = await devPermissionRepo.find();
    const devPermissionIds = new Set(devPermissions.map(p => p.id));
    const newPermissions = localPermissions.filter(p => !devPermissionIds.has(p.id));
    if (newPermissions.length > 0) {
        console.log(`🔁 Syncing ${newPermissions.length} permission(s) to dev...`);
        await devPermissionRepo.save(newPermissions);
    }

    // ----------------------------
    // STEP 2: Sync RolePermissions
    // ----------------------------
    const localRolePermissionRepo = localDataSource.getRepository(RolePermission);
    const devRolePermissionRepo = devDataSource.getRepository(RolePermission);
    const localRolePermissions = await localRolePermissionRepo.find();
    const devRolePermissions = await devRolePermissionRepo.find();
    const devRolePermissionKeys = new Set(devRolePermissions.map(rp => `${rp.roleId}_${rp.permissionId}`));
    const newRolePermissions = localRolePermissions.filter(rp => {
        const key = `${rp.roleId}_${rp.permissionId}`;
        return !devRolePermissionKeys.has(key);
    });
    if (newRolePermissions.length > 0) {
        console.log(`🔁 Syncing ${newRolePermissions.length} role_permission(s) to dev...`);
        await devRolePermissionRepo.save(newRolePermissions);
    }

    // ----------------------------
    // STEP 3: Raw SQL Sync for SubscriptionPlanPermissions
    // ----------------------------
    const localSppRows = await localDataSource.query(
        `SELECT id, subscription_plan_id, permission_id FROM subscription_plan_permissions`
    );

    const devSppRows = await devDataSource.query(
        `SELECT subscription_plan_id, permission_id FROM subscription_plan_permissions`
    );

    const existingDevKeys = new Set(devSppRows.map((r: any) => `${r.subscription_plan_id}_${r.permission_id}`));

    const newSpp = localSppRows.filter((row: any) => {
        const key = `${row.subscription_plan_id}_${row.permission_id}`;
        return !existingDevKeys.has(key);
    });

    if (newSpp.length > 0) {
        console.log(`🔁 Syncing ${newSpp.length} subscription_plan_permission(s) to dev (via raw SQL)...`);
        const insertValues = newSpp.map((row:any) =>
            `('${row.id}', '${row.subscription_plan_id}', '${row.permission_id}')`
        ).join(',');

        await devDataSource.query(`
            INSERT INTO subscription_plan_permissions (id, subscription_plan_id, permission_id)
            VALUES ${insertValues}
        `);
    }

    console.log('✅ Full Sync Complete.');
    await localDataSource.destroy();
    await devDataSource.destroy();

    res.send({
        status: true,
        message: [
            newPermissions.length > 0
                ? `Synced ${newPermissions.length} permission(s).`
                : 'No new permissions to sync.',
            newRolePermissions.length > 0
                ? `Synced ${newRolePermissions.length} role_permission(s).`
                : 'No new role_permissions to sync.',
            newSpp.length > 0
                ? `Synced ${newSpp.length} subscription_plan_permission(s).`
                : 'No new subscription_plan_permissions to sync.'
        ].join(' ')
    });
};
