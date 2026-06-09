import BaseModel from '../baseModel';
import { MembershipPlanGroup as MembershipPlanGroupEntity } from '../../database/entity/MembershipPlanGroup';
import Context from '../context';
import { isEmpty } from "lodash";
import { accessRulesByRoleHierarchy, addQueryBuilderFiltersForBrands } from "../../shared/directives/DataRoleUtils";
import { GlobalError } from "../root/enum";
import { validate } from "class-validator";
import { Status } from "../../database/entity/root/enums";

export default class MembershipPlanGroup extends BaseModel {
    repository: any;
    connection: any;
    constructor(connection: any, context: Context) {
        super(connection, connection.getRepository(MembershipPlanGroupEntity), context);
    }

    async getAll(paging: { limit: number; page: number }, params: any) {
        let query = this.repository.createQueryBuilder('pg')
            .leftJoinAndSelect('pg.brand', 'brand')
            .leftJoinAndSelect('pg.createdBy', 'cb')
            .leftJoinAndSelect('pg.lastUpdatedBy', 'ub')
            .andWhere('pg.brand_id = :brandId')
        if(params.searchText){
            query.andWhere(`(pg.name ILIKE '%${params.searchText.trim()}%')`)
        }
        const filteredQuery = await addQueryBuilderFiltersForBrands(this.context, query, params, 'brand_id');
        query = filteredQuery.query;
        params = filteredQuery.params;

        query.setParameters(params);
        return this.paginator(query, paging)
    }

    /**
     * Retrieve a plan group based on admin role.
     * */
    async show(id:string) {
        const planGroup:MembershipPlanGroupEntity = await this.repository.findOne({
            relations:['brand','createdBy','lastUpdatedBy'],
            where: {id},
        })
        if(!planGroup){
            return this.formatErrors([GlobalError.RECORD_NOT_FOUND],'Record not found.')
        }
        if (!(await accessRulesByRoleHierarchy(this.context, {brandId: planGroup.brandId}))) {
            return this.formatErrors([GlobalError.NOT_ALLOWED],'Permission denied')
        }
        return this.successResponse(planGroup)
    }

    async save(input:any) {
        let resErrors: any[] = []
        try {
            const { errors, errorMessage, data } = await this.saveValidate(input);
            if (!isEmpty(errors)) {
                return { error: errors[0], errorMessage, errors };
            }

            const membershipPlanGroup = data.existingEntity || new MembershipPlanGroupEntity()
            membershipPlanGroup.name = input.name
            membershipPlanGroup.brandId = input.brandId
            membershipPlanGroup.description = input.description
            membershipPlanGroup.adminId = membershipPlanGroup.adminId || this.context.adminId
            membershipPlanGroup.lastUpdatedById = input.id ? this.context.adminId : null
            await membershipPlanGroup.save()
            return this.successResponse(membershipPlanGroup);
        } catch (error: any) {
            console.log(error);
            return {errors: [GlobalError.INTERNAL_SERVER_ERROR], errorMessage: error.message};
        }
    }

    async saveValidate(input: any) {
        let errors:any = [], errorMessage = null, data:any
        data = {
            existingEntity: await this.getById(input.id),
            brand: await this.context.brand.getById(input.brandId),
        }
        if(input.id && !data.existingEntity){
            errors.push(GlobalError.RECORD_NOT_FOUND);
            errorMessage = 'Record not found';
            return { errors, data, errorMessage };
        }
        if(!data.brand){
            errors.push(GlobalError.BRAND_NOT_FOUND);
            errorMessage = 'Brand not found';
            return { errors, data, errorMessage };
        }

        if (!(await accessRulesByRoleHierarchy(this.context, { brandId: input.brandId }))) {
            errors.push(GlobalError.NOT_ALLOWED);
            errorMessage = 'Permission denied';
        }
        return { errors, data, errorMessage };
    }

    async delete(id:any) {
        let errors:any = [], errorMessage = null, status = false
        const row = await this.getById(id)
        if(!row){
            errors.push(GlobalError.RECORD_NOT_FOUND);
            errorMessage = 'Record not found';
            return { errors, errorMessage, status };
        }else if(row.status === Status.INACTIVE){
            errors.push(GlobalError.ALREADY_DELETED);
            errorMessage = 'Record already deleted';
            return { errors, errorMessage, status };
        }
        if (!(await accessRulesByRoleHierarchy(this.context, { gymId: row.gymId }))) {
            errors.push(GlobalError.NOT_ALLOWED);
            errorMessage = 'You are not allowed to perform this operation.';
            return { errors, errorMessage, status };
        }
        const membershipPlan = await this.context.membershipPlan.repository.findOneBy({ membershipPlanGroupId: id })
        if(membershipPlan){
            errors.push(GlobalError.NOT_ALLOWED);
            errorMessage = 'Record is associated with membership plans.';
            return { errors, errorMessage, status };
        }
        row.status = Status.INACTIVE
        await row.save()
        return { errors, errorMessage, status: true };
    }

}