import BaseModel from '../baseModel';
import {Admin as AdminEntity} from '../../database/entity/Admin';
import {AdminRole as AdminRoleEntity} from '../../database/entity/AdminRole';
import {BrandAdmin as BrandAdminEntity} from '../../database/entity/BrandAdmin';
import {GymAdmin as GymAdminEntity} from '../../database/entity/GymAdmin';
import {v4 as uuidv4} from "uuid";
import moment from "moment";
import {createLoaders} from './loaders';
import {AdminFilter, IInstructorAdminAccount, InviteParams} from "./interfaces";
import {accessRulesByRoleHierarchy, addQueryBuilderFiltersForAdmins, isSuperAdminOrPlatformTeamAdmin} from "../../shared/directives/DataRoleUtils";
import {PagingInterface, QueryParamFilter} from "../../interfaces";
import {GlobalStatusType} from "../root/enum";
import {AdminError, AdminType} from "./enum";
import {createPasswordFromString, cryptoRandomString, isValidPassword, sendEmail} from '../../shared/lib/util';
import {isEmpty, uniq, map, first} from 'lodash';
import {Role} from "../../database/entity/Role";
import {Roles, Status} from "../../database/entity/root/enums";
import {Brackets, MoreThanOrEqual, Not} from "typeorm";
import {basePath, UPLOAD_DIR, adminPlatformUrl} from "../../shared/config";
import {hash} from "bcrypt";
import {OtpError} from "../otp/enum";
import {PERMISSIONS} from "../../shared/permissions";
export default class Admin extends BaseModel {
    repository: any;
    connection: any;
    loaders: any;

    constructor(connection: any, context: any) {
        super(connection, connection.getRepository(AdminEntity), context);
        this.loaders = createLoaders(this);
    }

    /**
    * List of admins based on admin role.
    * */
    async index(paging:PagingInterface, params:AdminFilter) {
        let { query } = await this.mainQuery('admin',params);
        query.orderBy('admin.firstName', 'ASC').orderBy('admin.lastName', 'ASC');
        query = await this.resolveParamsToFilters(query, params);
        return this.paginator(query, paging);
    }

    /**
    * Retrieve an admin based on admin role.
    * */
    async show(id:string) {
        const { query } = await this.mainQuery('admin' )
        const admin:AdminEntity = await query.leftJoinAndSelect('admin.createdBy', 'createdBy')
            .leftJoinAndSelect('admin.lastUpdatedBy', 'lastUpdatedBy')
            .andWhere('admin.id = :id', { id }).getOne()
        if(!admin) return this.successResponse([])
        const _admin:any = {...admin}
        _admin.roleId = first(admin!.roles)!.id;
        _admin.gymId = admin.gyms?.length ? first(admin.gyms)?.id || null : null;
        _admin.brandId = admin.brands?.length ? first(admin.brands)?.id || null : null;
        return this.successResponse(_admin)
    }

    async adminByEmail(email:string) {
        const user = await this.repository.findOneBy({ email  })
        if (!user || user.status === GlobalStatusType.INACTIVE) {
            console.log("simple case user is null");
            return null;
        }

        /**
         * By-pass super-admin and platform team users.
         * */
        if (isSuperAdminOrPlatformTeamAdmin(this.context.auth)) {
            return user;
        }

        /**
         * Verify BRAND status
         * */
        if (user.adminType === AdminType.BRAND) {
            const { brand } = await this.context.brandAdmin.findOneBy({ id:user.id, relations: { brand: true } })
            if (brand.status === GlobalStatusType.ACTIVE) {
                return user;
            }
            return null;
        }
        return user;
    }

    /**
     * Query filters
     * */
    async resolveParamsToFilters(query:any, params:AdminFilter) {
        if (params.searchText) {
            params.searchText = `%${params.searchText.replace(/\+/g,'').trim()}%`;
            query.andWhere(
                new Brackets((qb) => {
                    qb.where(`(admin.first_name ILIKE '${params.searchText}')`)
                        .orWhere(`(admin.last_name ILIKE '${params.searchText}')`)
                        .orWhere(`(admin.first_name || ' ' || admin.last_name ILIKE '${params.searchText}')`)
                        .orWhere(`(admin.last_name || ' ' || admin.first_name ILIKE '${params.searchText}')`)
                        .orWhere(`(admin.email ILIKE '${params.searchText}')`)
                        .orWhere(`(admin.phone_code || '' || admin.phone_number ILIKE '${params.searchText}')`)
                })
            );
        }
        if (params.status) {
            query.andWhere('admin.status = :status',{status: params.status});
        }
        if (params.roleId) {
            query.andWhere('roles.id = :roleId', {roleId:params.roleId});
        }
        if (params.gymId) {
            const gym = await this.context.gym.getById(params.gymId)
            query.andWhere(
                new Brackets((qb) => {
                    qb.where(`(gyms.id = '${params.gymId}')`)
                        .orWhere(`(brands.id = '${gym.brandId}')`)
                })
            );
        }

        /**
        * Set isAdmin to true for admins only
        * */
        query.andWhere('admin.is_admin = true');
        return query;
    }

    /**
     * This method serves as a scope.
     * */
    mainQuery(alias:string, params:any = {}):Promise<QueryParamFilter> {
        let query = this.repository.createQueryBuilder(alias);
        query.innerJoinAndSelect(alias+'.roles','roles')
        query.leftJoinAndSelect(alias+'.gyms','gyms')
        query.leftJoinAndSelect(alias+'.brands','brands')
        return addQueryBuilderFiltersForAdmins(this.context, query, params);
    }

    async saveValidate(input:any){
        let errors:any = [], errorMessage= '', data:any = {}
        const obj = { gymId: input?.gymId, brandId: input?.brandId, }
        if (!(await accessRulesByRoleHierarchy(this.context, obj))) {
            return this.formatErrors([AdminError.NOT_ALLOWED], 'Permission denied')
        }


        if(input.id){
            const admin = await this.show(input.id)
            if(admin?.data){
                data.existingEntity = await this.getById(input.id)
                const email = await this.repository.findOneBy({ email: input.email.toLowerCase(), id: Not(input.id) })
                if(email){
                    return this.formatErrors([AdminError.DUPLICATE_EMAIL], 'Email already registered.')
                }
            }else{
                return this.formatErrors([AdminError.INVALID_ID], 'Admin not found')
            }
        }else{
            const email = await this.repository.findOneBy({ email: input.email.toLowerCase() })
            if(email){
                return this.formatErrors([AdminError.DUPLICATE_EMAIL], 'Email already registered.')
            }
        }
        data.role = await this.context.role.getById(input.roleId)
        if(!data.role){
            return this.formatErrors([AdminError.ROLES_REQUIRED], 'Role not found')
        }

        if(input.biometricUserId && input.gymId){
            const query = await this.repository.createQueryBuilder('a')
                .innerJoinAndSelect('a.gyms','gyms')
                .where(`gyms.id = '${input.gymId}' AND a.biometric_user_id = '${input.biometricUserId}'`)
            if(input.id){
                query.andWhere(`a.id != '${input.id}'`)
            }
            const adminCount = await query.getCount()
            if(adminCount){
                return this.formatErrors([AdminError.INVALID_ID], 'Biometric ID already taken for admin')
            }
            const customerCount = await this.context.customer.repository.findOneBy({
                gymId:input.gymId,
                biometricUserId:input.biometricUserId
            })

            if(customerCount){
                return this.formatErrors([AdminError.INVALID_ID], 'Biometric ID already taken for customer')
            }
        }
        return { errors, data, errorMessage };
    }

    async save(input:any){
        try{
            const {errors, data, errorMessage} = await this.saveValidate(input);
            if (errors.length > 0) {
                return this.formatErrors(errors,errorMessage)
            }
            const emailObj = {to: '', subject: 'Welcome to ', template: 'invitation', logo: '', data: {}}
            const admin:AdminEntity = data.existingEntity || new AdminEntity();
            const isBrandLevel = data.role.name === Roles.BRAND_ADMIN
            const transaction = await this.connection.manager.transaction(async (transactionalEntityManager: any) => {
                admin.firstName = input.firstName
                admin.lastName = input.lastName
                admin.email = input.email.toLowerCase();
                admin.adminType = isBrandLevel ? AdminType.BRAND : AdminType.BRANCH
                admin.phoneCode = input.phoneCode;
                if(!data.existingEntity){
                    admin.inviteLink = uuidv4();
                    admin.inviteExpiry = new Date(moment().add('1', 'day').toISOString())
                }
                admin.phoneNumber = input.phoneNumber;
                admin.status = input.status;
                admin.gender = input.gender;
                admin.biometricUserId = input.biometricUserId;
                admin.createdById = admin.createdById || this.context.adminId;
                admin.lastUpdatedById = input.id ? this.context.adminId : null
                await transactionalEntityManager.save(admin);

                emailObj.to = admin.email
                emailObj.data = { firstName: admin.firstName ,role: data.role.name, adminPlatformUrl: adminPlatformUrl+'/invitation/'+admin.inviteLink }

                if(isBrandLevel){
                    await Promise.all([
                        await this.saveBrandAdmin(transactionalEntityManager,input.brandId,admin.id),
                        this.deleteGymAdmin(transactionalEntityManager, admin.id),
                        this.saveRoles(transactionalEntityManager, [data.role], admin.id),
                    ])
                    if(!data.existingEntity){
                        const brand = await this.context.brand.repository.findOneBy({id:input.brandId})
                        emailObj.logo = brand.logo ? basePath+'/uploads'+UPLOAD_DIR.BRANDS+brand.logo : ''
                        emailObj.subject = emailObj.subject+' '+brand.name
                    }
                }else{
                    await Promise.all([
                        await this.saveGymAdmin(transactionalEntityManager,input.gymId,admin.id),
                        this.deleteBrandAdmin(transactionalEntityManager, admin.id),
                        this.saveRoles(transactionalEntityManager, [data.role], admin.id)
                    ])
                    if(!data.existingEntity){
                        const gym = await this.context.gym.repository.findOneBy({id:input.gymId})
                        emailObj.logo = gym.logo ? basePath+'/uploads'+UPLOAD_DIR.GYM+gym.logo : ''
                        emailObj.subject = emailObj.subject+' '+gym.name
                    }
                }
                if(!data.existingEntity){
                    await sendEmail(emailObj)
                }
            })
            if (transaction && transaction.error && transaction.error.length > 0) {
                return this.errorResponse(transaction.error)
            }
            return this.successResponse(admin)
        }catch (e:any) {
            console.log(e)
            return this.errorResponse(e.message)
        }
    }

    async generatePassword() {
        const string = cryptoRandomString(8);
        const hash = await createPasswordFromString(string);
        return {string, hash};
    }

    async saveInstructor(transactionalEntityManager:any, input:IInstructorAdminAccount) {
        try {
            const existingEntity = await this.repository.findOne({where: {instructorId: input.id}});
            const admin:AdminEntity = existingEntity || new AdminEntity();
            admin.firstName = input.firstName;
            admin.lastName = input.lastName;
            admin.email = input.email.toLowerCase();
            admin.phoneCode = input.phoneCode;
            admin.phoneNumber = input.phoneNumber;
            if(!existingEntity){
                admin.inviteLink = uuidv4();
                admin.inviteExpiry = new Date(moment().add('1', 'day').toISOString())
            }
            admin.status = input.status;
            admin.gender = input.gender;
            admin.instructorId = input.id;
            admin.isInstructor = true;
            admin.isAdmin = true;
            admin.adminType = AdminType.BRANCH;
            admin.createdById = admin.createdById || this.context.adminId
            admin.lastUpdatedById = this.context.adminId;
            if ('password' in input) {
                admin.password = input.password;
            }
            input.gyms = [input.gymId];
            await transactionalEntityManager.save(admin);
            const promises = [
                this.saveGymAdmin(transactionalEntityManager, input.gymId, admin.id),
                this.deleteBrandAdmin(transactionalEntityManager, admin.id),
                this.saveRoles(transactionalEntityManager, input.roles, admin.id)
            ]
            if(!existingEntity){
                const gym = await this.context.gym.repository.findOneBy({id:input.gymId})
                const emailObj = {to: admin.email, subject: 'Welcome to '+gym.name, template: 'invitation', logo: '', data: {}}
                emailObj.logo = gym.logo ? basePath+'/uploads'+UPLOAD_DIR.GYM+gym.logo : ''
                emailObj.data = { firstName: admin.firstName ,role: Roles.PT_ADMIN, adminPlatformUrl: adminPlatformUrl+'/invitation/'+admin.inviteLink }
                promises.push(sendEmail(emailObj))
            }
            await Promise.all(promises)

            return admin
        } catch (error: any) {
            console.log('Error saving instructor admin account:', error.message);
        }
    }

    async saveRoles(transactionalEntityManager:any, roles:Role[], adminId: string) {
        const _roles = uniq(roles || []);
        const adminRoles:any[] = map(_roles, (role:Role) => {
            return {
                adminId,
                roleId:role.id
            };
        });

        // First delete all rows
        await transactionalEntityManager
            .createQueryBuilder()
            .delete()
            .from(AdminRoleEntity)
            .where('admin_id = :adminId', {adminId})
            .execute();

        // Start adding new ones from the table
        if (!isEmpty(adminRoles)) {
            await transactionalEntityManager.createQueryBuilder().insert().into(AdminRoleEntity).values(adminRoles).execute();
        }
    }

    async deleteGymAdmin(transactionalEntityManager: any, adminId: string) {
        await transactionalEntityManager
            .createQueryBuilder()
            .delete()
            .from(GymAdminEntity)
            .where('admin_id = :adminId', {adminId})
            .execute();
    }

    async deleteBrandAdmin(transactionalEntityManager:any,adminId:string) {
        await transactionalEntityManager
            .createQueryBuilder()
            .delete()
            .from(BrandAdminEntity)
            .where('admin_id = :adminId', {adminId})
            .execute();
    }

    async saveBrandAdmin(transactionalEntityManager: any, brandId: string, adminId: string) {
        const brandAdmin = await this.context.brandAdmin.getByBrandAndAdminId(brandId, adminId);
        if (isEmpty(brandAdmin)) {
            await transactionalEntityManager
                .createQueryBuilder()
                .insert()
                .into(BrandAdminEntity)
                .values({brandId, adminId})
                .execute();
        }
    }

    async saveGymAdmin(transactionalEntityManager:any, gymId:string, adminId:string) {
        const gymAdmin = await this.context.gymAdmin.getByGymAndAdminId(gymId, adminId);
        if (isEmpty(gymAdmin)) {
            await transactionalEntityManager
                .createQueryBuilder()
                .insert()
                .into(GymAdminEntity)
                .values({gymId, adminId})
                .execute();
        }
    }

    /**
    * Admin's invite to reset password
    * */
    async invite(input:InviteParams){
        const { inviteLink, password } = input
        const admin = await this.validateInvite(inviteLink)
        if(!admin){
            return this.formatErrors([OtpError.NOT_FOUND],'Invitation not found or expired. Please consider to reset your password.')
        }
        if(!isValidPassword(password)){
            return this.formatErrors([OtpError.WEAK_PASSWORD],'Password must have at least one uppercase letter, one lowercase letter, one number, and one special character')
        }
        admin.password = await hash(password, 10)
        admin.inviteLink = null
        admin.inviteExpiry = null
        await admin.save()
        return this.successResponse({})
    }

    async validateInvite(inviteLink:string){
        return this.repository.findOneBy({ inviteLink, inviteExpiry: MoreThanOrEqual(new Date())})
    }

    async userPermissions(role:Role, brand:any){
        const userPermissions = await this.context.rolePermission.repository.find({
            relations: ['permission'],
            where: { roleId: role.id }
        })
        let permissions = userPermissions.map((rp:any) => rp.permission.name)

        if (role.name !== Roles.SUPER_ADMIN) {
            const subscriptionPlanPermission = await this.context.subscriptionPlanPermission.repository.find({
                relations: ['permission'],
                where: {subscriptionPlanId: brand.subscription.subscriptionPaymentPlan.subscriptionPlanId}
            })
            const subscriptionPermissions = subscriptionPlanPermission.map((e:any) => e.permission.name)
            /**
             * Add some explicit logical permission for brand admin
             * */
            if(role.name === Roles.BRAND_ADMIN){
                subscriptionPermissions.push(PERMISSIONS.SUBSCRIPTION.PURCHASE.NAME)
            }
            permissions = permissions.filter((permission:any) => subscriptionPermissions.includes(permission))
        }

        return permissions
    }

    async _getGymBasedAdmins(gymId:string) {
        let query = this.repository.createQueryBuilder('a')
            .innerJoinAndSelect('a.gyms','gyms')
            .where(`gyms.id = '${gymId}'`)
            .andWhere(`a.status = '${Status.ACTIVE}'`)
        return query.getMany()
    }

}
