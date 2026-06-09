import BaseModel from '../baseModel';
import Context from '../context';
import {FreezeType as FreezeTypeEntity} from "../../database/entity/FreezeType";
import {FreezeTypeInput} from "./interface";
import {accessRulesByRoleHierarchy, addQueryBuilderFiltersForBrands} from "../../shared/directives/DataRoleUtils";
import {GlobalError} from "../root/enum";
import {Brand} from "../../database/entity/Brand";
import {Status} from "../../database/entity/root/enums";

export default class FreezeType extends BaseModel {
    repository: any;
    connection: any;
    constructor(connection: any, context:Context) {
        super(connection, connection.getRepository(FreezeTypeEntity), context);
    }

    async getAll(paging: any, params: any) {
        const { brandId } = params
        if (!(await accessRulesByRoleHierarchy(this.context, {brandId}))) {
            return []
        }
        let query = this.repository.createQueryBuilder();
        const filteredQuery = await addQueryBuilderFiltersForBrands(this.context, query, params, 'brand_id');
        query = filteredQuery.query;
        params = filteredQuery.params;
        query = this.resolveParamsToFilters(query, params);
        query = this.sort(query, [{ field: 'createdAt', order: 'DESC' }]);
        return this.paginator(query, paging);
    }

    resolveParamsToFilters( query: any, params: { brandId: string }) {
        if (params.brandId) {
          query.andWhere('brand_id = :brandId');
        }
        query.setParameters(params);
        return query;
    }

    async save(input:FreezeTypeInput){
        const { id, brandId, name, numberDays, price } = input
        if (!(await accessRulesByRoleHierarchy(this.context, {brandId}))) {
            return this.formatErrors([GlobalError.NOT_ALLOWED])
        }
        const brand:Brand = await this.context.brand.repository.findOne({
            relations: ['country'],
            where: { id: brandId }
        })
        const freezeType = id ? await this.getById(id) : new FreezeTypeEntity()
        freezeType.id = id || undefined
        freezeType.name = name
        freezeType.brandId = freezeType.brandId || brandId
        freezeType.numberDays = numberDays
        freezeType.price = price
        freezeType.currency = brand.country!.currency!.code
        freezeType.createdById = freezeType.createdById || this.context.adminId;
        freezeType.lastUpdatedById = this.context.adminId;
        await freezeType.save()
        return { freezeType }
    }

    async delete(id:string) {
        const row = await this.getById(id)
        if (!row) {
            return this.formatErrors([GlobalError.RECORD_NOT_FOUND])
        }
        if (!(await accessRulesByRoleHierarchy(this.context, {brandId: row.brandId}))) {
            return this.formatErrors([GlobalError.NOT_ALLOWED])
        }
        row.status = Status.INACTIVE
        row.lastUpdatedById = this.context.adminId;
        await row.save()
        return { status: true }
    }
}