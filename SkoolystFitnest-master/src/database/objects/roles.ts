import {ROLES} from "../../shared/config";

export const roles = () => {
    return {
        superAdmin: {
            id: ROLES.SUPER_ADMIN.ID,
            name: ROLES.SUPER_ADMIN.NAME,
            status: 'ACTIVE',
        },
        brandAdmin: {
            id: ROLES.BRAND_ADMIN.ID,
            name: ROLES.BRAND_ADMIN.NAME,
            status: 'ACTIVE',
        },
        gymAdmin: {
            id: ROLES.GYM_ADMIN.ID,
            name: ROLES.GYM_ADMIN.NAME,
            status: 'ACTIVE',
        },
        ptAdmin: {
            id: ROLES.PT_ADMIN.ID,
            name: ROLES.PT_ADMIN.NAME,
            status: 'ACTIVE',
        },
        /*
        // TODO: For later use.
        fitnessManager: {
            id: 'dd2b73bd-7b75-5c45-9c19-97f77e03697e',
            name: 'Fitness Manager',
            status: 'ACTIVE',
        },
        receptionist: {
            id: 'dd2b73bd-7b75-5c45-9c19-97f77e03696a',
            name: 'Receptionist',
            status: 'ACTIVE',
        },
        salesRep: {
            id: 'dd2b73bd-7b75-5c45-9c19-97f77e03696b',
            name: 'Sales Rep',
            status: 'ACTIVE',
        },
        salesManager: {
            id: 'dd2b73bd-7b75-5c45-9c19-97f77e03696c',
            name: 'Sales Manager',
            status: 'ACTIVE',
        },
        devTeam: {
            id: '84bca27a-e34e-48d7-ad18-1bdd4d51efe7',
            name: 'Dev Team',
            status: 'ACTIVE',
        }
         */
    };
};