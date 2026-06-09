import { map, first } from 'lodash';
import { In } from 'typeorm';
import {allowFilterPerRole, superAdmin} from '../config';
import Context from "../../schema/context";
import moment from "moment";
import {Roles} from "../../database/entity/root/enums";
import {Role} from "../../database/entity/Role";

export async function addQueryBuilderFilters(
    context: any,
    query: any,
    params: any,
    gymIdField?: string,
    createdByIdField?: string
): Promise<{ query: any; params: any }> {
    try {
        params = params || {};

        /**
        * If deactivated, ignore the rest of functionality
        * */
        if (!allowFilterPerRole) {
            return { query, params };
        }

        if (context.auth.roles.find((e:Role) => e.name === Roles.SUPER_ADMIN)) {
            return { query, params };
        }

        /**
        * If current user is not admin, return entire list
        * */
        if (context.auth.customerId && !context.auth.adminId) {
            return { query, params };
        }

        /**
        * Get user role
        * */
        const queryName = query.expressionMap.mainAlias.name;

        /**
        * List of admin Ids of which I have access to their data.
        * */
        const adminIds: string[] = context.auth.adminId ? [context.auth.adminId] : [];
        // list og Gyms to be used for filter
        let gymList: any[] = [];

        // TODO : Add same level scope admin IDS

        if (gymIdField) {

            /**
            * Admins with gyms list
            * */
            if (context.auth.gyms && context.auth.gyms.length > 0) {
                gymList = context.auth.gyms;
            } else {
                /**
                * Admins with brands list
                * */
                if (context.auth.brands && context.auth.brands.length > 0) {
                    /**
                    * Get gymList from vendors service for the given brands
                    * */
                    try {
                        const gyms = await context.gym.repository.find({ where: { brandId: In(context.auth.brands) } });
                        gymList = map(gyms, (gym: any) => {
                            return gym.id;
                        });
                    } catch (error: any) {
                        console.log('Error while getting gyms of the brands : ' + JSON.stringify(error.message));
                    }
                }
            }
        }

        if (gymList.length > 0 && adminIds.length > 0 && gymIdField && createdByIdField) {
            query.andWhere(
                '("' +
                queryName +
                '"."' +
                gymIdField +
                '" IN (:...gymList) OR "' +
                queryName +
                '"."' +
                createdByIdField +
                '" IN (:...adminIds))'
            );
        } else {
            if (gymList.length > 0 && gymIdField) {
                query.andWhere('"' + queryName + '"."' + gymIdField + '" IN (:...gymList)');
            }
            if (adminIds.length > 0 && createdByIdField) {
                query.andWhere('"' + queryName + '"."' + createdByIdField + '" IN (:...adminIds)');
            }
        }
        params.gymList = gymList;
        params.adminIds = adminIds;

        if (gymList.length == 0) {
            query.andWhere('false');
        }

        return { query, params };
    } catch (error: any) {
        console.log('Error adding gymId to query filter : ' + JSON.stringify(error.message));
    }
    return { query, params };
}

export function isPTAdmin(auth: any) {
    try {
        if (!auth) {
            throw new Error('No auth found');
        }
        if (auth.roles.find((e:Role) => e.name === Roles.PT_ADMIN)) {
            return true;
        }
    } catch (error) {
        console.log('isPTAdmin', error);
    }
    return false;
}

export function isSuperAdminOrPlatformTeamAdmin(auth: any) {
    try {
        if (!auth) {
            throw new Error('No auth found');
        }
        if (auth.roles.find((e:Role) => e.name === Roles.SUPER_ADMIN)) {
            return true;
        }
    } catch (error) {
        console.log('isSuperAdminOrPlatformTeamAdmin', error);
    }
    return false;
}

export async function accessRulesByRoleHierarchy(context:Context, { gymId, brandId }:any, resourceName?: string) {
    try {
        const auth = context.auth
        if (!auth) {
            throw new Error('No auth found');
        }
        if (isSuperAdminOrPlatformTeamAdmin(auth)) {
            return true;
        }
        if (isGymAdmin(auth)) {
            if (gymId && isItMyOwnGym(auth, { gymId }, resourceName)) {
                return true;
            } else if(brandId && auth.brands.includes(brandId)){
                return true;
            }else {
                return false
            }
        }
        if (isBrandAdmin(auth)) {
            if (brandId && isItMyOwnBrand(auth, { brandId }, resourceName)) {
                return true;
            }
            const myBrands = auth.brands;
            if (gymId && auth.brands && Array.isArray(auth.brands) && auth.brands.length > 0) {
                const data = await context.gym.isGymBelongToOneOfTheBrands(gymId, myBrands);
                if (data) {
                    return true;
                }
            }
        }
        if (gymId && isItMyOwnGym(auth, { gymId }, resourceName)) {
            return true;
        }
        if(gymId && auth.brands && Array.isArray(auth.brands) && auth.brands.length > 0){
            const data = await context.gym.isGymBelongToOneOfTheBrands(gymId, auth.brands);
            if (data) {
                return true;
            }
        }
    } catch (error) {
        console.log('accessRulesByRoleHierarchy', error);
    }
    return false;
}

export function isGymAdmin(auth: any) {
    try {
        if (!auth) {
            throw new Error('No auth found');
        }
        if (auth.roles.find((e:Role) => e.name === Roles.GYM_ADMIN)) {
            return true;
        }
    } catch (error) {
        console.log('isGymAdmin', error);
    }
    return false;
}

export function isBrandAdmin(auth: any) {
    try {
        if (!auth) {
            throw new Error('No auth found');
        }
        if (auth.roles.find((e:Role) => e.name === Roles.BRAND_ADMIN)) {
            return true;
        }
    } catch (error) {
        console.log('isBrandAdmin', error);
    }
    return false;
}

export function isItMyOwnGym(auth: any, { gymId }: any, resourceName?: string) {
    try {
        if (!auth) {
            throw new Error('No auth/gymId found');
        }
        return auth.isAdmin && auth.gyms && Array.isArray(auth.gyms) && auth.gyms.includes(gymId);
    } catch (error) {
        console.log('isItMyOwnGym', error);
    }
    return false;
}

export function isItMyOwnBrand(auth: any, { brandId }: any, resourceName?: string) {
    try {
        if (!auth) {
            throw new Error('No auth/brandId found');
        }
        if (auth.isAdmin) {
            if (auth.brands && Array.isArray(auth.brands) && auth.brands.includes(brandId)) {
                return true;
            }
        }
    } catch (error) {
        console.log('isItMyOwnBrand', error);
    }
    return false;
}

export async function addQueryBuilderFiltersForAdmins(
    context: any,
    query: any,
    params: any
): Promise<{ query: any; params: any }> {
    try {
        params = params || {};
        if (!allowFilterPerRole) {
            return { query, params };
        }
        if (context.auth.roles.find((e:Role) => e.name === Roles.SUPER_ADMIN)) {
            return { query, params };
        }

        const queryName = query.expressionMap.mainAlias.name;
        const adminIds: string[] = context.auth.adminId ? [context.auth.adminId] : [];

        /**
        * Populate admin gyms and brands to be filtered
        * */
        let gymList: any[] = [];
        let brandList: any[] = [];
        if (context.auth.gyms && context.auth.gyms.length > 0) {
            gymList = context.auth.gyms;
        }

        /**
        * Fetch gyms of admin brands
        * */
        if (context.auth.brands && context.auth.brands.length > 0) {
            try {
                brandList = context.auth.brands;
                const gyms = await context.gym.repository.find({ where: { brandId: In(context.auth.brands) } });
                map(gyms, (gym: any) => {
                    gymList.push(gym.id);
                });
            } catch (error: any) {
                console.log('Error while getting gyms of the brands : ' + JSON.stringify(error.message));
            }
        }

        /**
        * Fetch admins related to gym/brand
        * */
        if (gymList.length > 0) {
            const admins = await context.gymAdmin.repository.find({ where: { gymId: In(gymList) } });
            map(admins, (admin: any) => {
                adminIds.push(admin.adminId);
            });
        }
        if (brandList.length > 0) {
            const admins = await context.brandAdmin.repository.find({ where: { brandId: In(brandList) } });
            map(admins, (admin: any) => {
                adminIds.push(admin.adminId);
            });
        }

        if (adminIds.length == 0) {
            query.andWhere('false');
        } else {
            query.andWhere('("' + queryName + '"."id" IN (:...adminIds) )');
        }
        params.adminIds = adminIds
        query.setParameters(params);

        return { query, params };
    } catch (error: any) {
        console.log('Error filtering admins list: ' + JSON.stringify(error.message));
    }

    return { query, params };
}

export async function addQueryBuilderFilterWithAuth({auth}:any,query:any,brandIdField:string) {
    if (isSuperAdminOrPlatformTeamAdmin(auth)) {
        return query;
    }
    query.andWhere(`(${brandIdField} IN (:...brandList))`, {brandList: auth.brands});
    return query
}

export async function addQueryBuilderFiltersForBrands(
    context: any,
    query: any,
    params: any,
    brandIdField: string
): Promise<{ query: any; params: any }> {
    try {
        params = params || {};

        if (!allowFilterPerRole) {
            return { query, params };
        }
        if (context.auth.roles.find((e:Role) => e.name === Roles.SUPER_ADMIN)) {
            return { query, params };
        }
        if (context.auth.customerId && !context.auth.adminId) {
            return { query, params };
        }

        const queryName = query.expressionMap.mainAlias.name;

        /**
         * List of admin Ids of which I have access to their data.
         * */
        const adminIds: string[] = context.auth.adminId ? [context.auth.adminId] : [];
        let brandList: any[] = [];


        /**
         * Admins with gyms list
         * */
        if (context.auth.gyms && context.auth.gyms.length > 0) {
            const gyms = await context.gym.repository.find({ where: { id: In(context.auth.gyms) } });
            brandList = map(gyms, (gym: any) => {
                return gym.brandId;
            });
        } else {
            /**
             * Admins with brands list
             * */
            if (context.auth.roles.find((e:Role) => e.name === Roles.BRAND_ADMIN) && context.auth.brands && context.auth.brands.length > 0) {
                try {
                    brandList = context.auth.brands || [];
                } catch (error: any) {
                    console.log('Error while getting gyms of the brands : ' + JSON.stringify(error.message));
                }
            }
        }

        if (brandList.length > 0) {
            query.andWhere('("' + queryName + '"."' + brandIdField + '" IN (:...brandList))');
        }
        params.brandList = brandList;
        params.adminIds = adminIds;

        if (brandList.length == 0) {
            query.andWhere('(false)');
        }

        return { query, params };
    } catch (error: any) {
        console.log('Error filtering brands by user role: ' + JSON.stringify(error.message));
    }

    return { query, params };
}

export function isSuperAdminOrTeamAdmin(auth: any) {
    try {
        if (!auth) {
            throw new Error('No auth found');
        }
        if (auth.roles.find((e:Role) => e.name === Roles.SUPER_ADMIN)) {
            return true;
        }
    } catch (error) {
        console.log('isSuperAdminOrTeamAdmin', error);
    }
    return false;
}

export function isItMyOwnResource(auth: any, resourceCreatedById?: string) {
    try {
        if (!auth) {
            throw new Error('No auth found');
        }
        const adminId = auth.adminId;
        if(adminId === resourceCreatedById) {
            return true;
        }
        return false;
    } catch (error) {
        console.log(error);
    }
    return false;
}

export function getGymIdFromAdmin(context: any, admin2?: string) {
    let gymID = null;
    // get user role

    try {
        // auth user has one gym at least!
        if (context.auth.gyms && context.auth.gyms.length > 0) {
            // send first gym!
            return context.auth.gyms[0];
        }
        // auth user has a brand
        if (context.auth.brands && context.auth.brands.length > 0) {
            //  -- Not supposed to add for specific gym in currrent system  --
        }

        // given admin2 has one gym only, admin2, will help in case an admin is creating something
        // instead of a different Admin(E.G : case of Lead, with fields createdBy and LeadCreatedBy !)
        if (admin2) {
            // TODO : Check admin 2 gyms !
        }
    } catch (error) {
        console.log('Error getGymIdFromAdmin : ' + JSON.stringify(error));
    }

    return gymID;
}

export async function addQueryBuilderFiltersForInstructors(
    context: any,
    query: any,
    params: any,
    instructorIdField: string
): Promise<{ query: any; params: any }> {
    try {
        params = params || {};

        // if this is deactivated, ignore the rest of functionality
        if (!allowFilterPerRole) {
            return { query, params };
        }
        // super admin : no filters to be added
        if (context.auth.roles.find((e:Role) => e.name === Roles.PT_ADMIN)) {
            // get db query name
            const queryName = query.expressionMap.mainAlias.name;
            let instructorList: any[] = [context.auth.instructorId];

            // update query and params
            if (instructorList.length > 0) {
                query.andWhere('("' + queryName + '"."' + instructorIdField + '" IN (:...instructorList))');
            }
            params.instructorList = instructorList;

            if (instructorList.length == 0) {
                query.andWhere('(false)');
            }
        }
        return { query, params };
    } catch (error: any) {
        console.log('Error filtering instructors by user role: ' + JSON.stringify(error.message));
    }

    return { query, params };
}

export async function addRawSQLFilters(
    context: any,
    modelName: string,
    gymIdField?: string,
    createdByIdField?: string
): Promise<string> {
    try {
        // if this is deactivated, ignore the rest of functionality
        if (!allowFilterPerRole) {
            return 'true';
        }
        // get user role
        // super admin : no filters to be added
        if (context.auth.roles.find((e:Role) => e.name === Roles.SUPER_ADMIN)) {
            return 'true';
        }

        // if the current user isn't admin (final user), return whole list
        if (context.auth.customerId && !context.auth.adminId) {
            return 'true';
        }

        // list of admin Ids of which I have access to their data !
        const adminIds: string[] = context.auth.adminId ? [context.auth.adminId] : [];
        // list og Gyms to be used for filter
        let gymList: any[] = [];

        // TODO : Add same level scope admin IDS

        if (gymIdField) {
            // admins with gyms list
            if (context.auth.gyms && context.auth.gyms.length > 0) {
                gymList = context.auth.gyms;
            } else {
                // admins with brands list
                if (context.auth.brands && context.auth.brands.length > 0) {
                    // get gymList from vendors service for the given brands
                    try {
                        const gyms = await context.gym.repository.find({ where: { brandId: In(context.auth.brands) } });
                        gymList = map(gyms, (gym: any) => {
                            return gym.id;
                        });
                    } catch (error: any) {
                        console.log('Error while getting gyms of the brands : ' + JSON.stringify(error.message));
                    }
                }
            }
        }

        // update query and params
        if (gymList.length > 0 && adminIds.length > 0 && gymIdField && createdByIdField) {
            return (
                '("' +
                modelName +
                '"."' +
                gymIdField +
                '" IN (' +
                map(gymList, (g: any) => "'" + g + "'").join(',') +
                ') OR "' +
                modelName +
                '"."' +
                createdByIdField +
                '" IN (' +
                map(adminIds, (a: any) => "'" + a + "'").join(',') +
                '))'
            );
        } else {
            if (gymList.length > 0 && gymIdField) {
                if(modelName !== 'i'){
                    return (
                        '"' + modelName + '"."' + gymIdField + '" IN (' + map(gymList, (g: any) => "'" + g + "'").join(',') + ')'
                    );
                }else{
                    return (
                        '("sc"."instructor_id" IS NULL OR'  +
                        '"' + modelName + '"."' + gymIdField + '" IN (' + map(gymList, (g: any) => "'" + g + "'").join(',') + '))'
                    );
                }
            }
            if (adminIds.length > 0 && createdByIdField) {
                return (
                    '"' +
                    modelName +
                    '"."' +
                    createdByIdField +
                    '" IN (' +
                    map(adminIds, (a: any) => "'" + a + "'").join(',') +
                    ')'
                );
            }
        }
    } catch (error: any) {
        console.log('Error adding gymId to raw SQL filter : ' + JSON.stringify(error.message));
    }

    return 'false';
}

export async function addRawSQLFilterForBrands(
    context: any,
    modelName: string,
    brandIdField?: string,
    createdByIdField?: string
): Promise<string> {
    try {
        // if this is deactivated, ignore the rest of functionality
        if (!allowFilterPerRole) {
            return 'true';
        }
        // get user role
        // super admin : no filters to be added
        if (context.auth.roles.find((e:Role) => e.name === Roles.SUPER_ADMIN)) {
            return 'true';
        }

        // if the current user isn't admin (final user), return whole list
        if (context.auth.customerId && !context.auth.adminId) {
            return 'true';
        }

        // list of admin Ids of which I have access to their data !
        const adminIds: string[] = context.auth.adminId ? [context.auth.adminId] : [];
        // list og Gyms to be used for filter
        let brandList: any[] = [];

        // TODO : Add same level scope admin IDS

        if (brandIdField) {
            if (context.auth.brands && context.auth.brands.length > 0) {
                brandList = context.auth.brands;
            }
        }

        // update query and params
        if (brandList.length > 0 && adminIds.length > 0 && brandIdField && createdByIdField) {
            return (
                '("' +
                modelName +
                '"."' +
                brandIdField +
                '" IN (' +
                map(brandList, (g: any) => "'" + g + "'").join(',') +
                ') OR "' +
                modelName +
                '"."' +
                createdByIdField +
                '" IN (' +
                map(adminIds, (a: any) => "'" + a + "'").join(',') +
                '))'
            );
        } else {
            // if (brandList.length > 0 && brandIdField) {
            //     return (
            //         '("sc"."instructor_id" IS NULL OR'  +
            //         '"' + modelName + '"."' + brandIdField + '" IN (' + map(brandList, (g: any) => "'" + g + "'").join(',') + '))'
            //     );
            // }
            if (brandList.length > 0 && brandIdField) {
                return (
                    '"' + modelName + '"."' + brandIdField + '" IN (' +
                    map(brandList, (g: any) => "'" + g + "'").join(',') + ')'
                );
            }
            if (adminIds.length > 0 && createdByIdField) {
                return (
                    '"' +
                    modelName +
                    '"."' +
                    createdByIdField +
                    '" IN (' +
                    map(adminIds, (a: any) => "'" + a + "'").join(',') +
                    ')'
                );
            }
        }
    } catch (error: any) {
        console.log('Error adding gymId to raw SQL filter : ' + JSON.stringify(error.message));
    }

    return 'false';
}

export function getCurrentInstructorIdForFilter(context: any) {
    try {
        const role:any = first(context.auth.roles)
        if (!allowFilterPerRole || role.name === Roles.SUPER_ADMIN ) {
            return null;
        }
        // PT
        if (role.name === Roles.PT_ADMIN) {
            return context.auth.instructorId;
        }
    } catch (error: any) {
        console.log(error);
    }

    return null;
}

export const validateGracePeriod = (period: number) => {
    let grantPermission: boolean = false;
    const daysPassed = moment().diff(moment().startOf("month"), "days");
    if(!period || daysPassed <= period){
        grantPermission = true;
    }
    return grantPermission;
}