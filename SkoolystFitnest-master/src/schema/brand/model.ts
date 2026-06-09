import BaseModel from "../baseModel";
import {Brand as BrandEntity} from "../../database/entity/Brand";
import {createLoaders} from "../admin/loaders";
import {BrandFilter, BrandInput, UpdateBrandStatusInput} from "./interface";
import {PagingInterface, QueryParamFilter} from "../../interfaces";
import {validate} from "class-validator"
import {accessRulesByRoleHierarchy, addQueryBuilderFiltersForBrands} from "../../shared/directives/DataRoleUtils";
import {v4 as uuidv4} from "uuid";
import {BrandError} from "./enum";
import {_deleteFile, moveTempFileToUploads} from "../../shared/lib/util";
import {UPLOAD_DIR, UPLOAD_DIR_PATH} from "../../shared/config";
import {PaymentStatus} from "../root/enum";

export default class Brand extends BaseModel {
    repository: any;
    connection: any;
    loaders: any;

    constructor(connection: any, context: any) {
        super(connection, connection.getRepository(BrandEntity), context);
        this.loaders = createLoaders(this);
    }

    /**
    * List of brands based on admin role.
    * */
    async index(paging:PagingInterface, params:BrandFilter){
        let { query } = await this.mainQuery('b',params)
        query = this.resolveParamsToFilters(query, params);
        query.orderBy('b.name', 'ASC');
        return this.paginator(query, paging)
    }

    async saveValidate(input:BrandInput){
        let errors = [], errorMessage = null, data:any = {}
        const { id, name, email } = input
        if(id){
            const brand:BrandEntity = await this.repository.findOneBy({id})
            if(!brand){
                errors.push(BrandError.BRAND_NOT_FOUND)
                errorMessage = 'Brand not found.'
            }
        }else{
            data = await this.repository.findOne({
                where: { name }
            })
            if(data?.id){
                errorMessage = 'Brand name already taken.'
                errors.push(BrandError.DUPLICATE_RECORD)
            }else{
                data = await this.repository.findOne({
                    where: { email }
                })
                if(data?.id){
                    errorMessage = 'Brand email already taken.'
                    errors.push(BrandError.DUPLICATE_RECORD)
                }
            }
        }
        return { errors, errorMessage }
    }

    /**
     * Create or update a brand.
     * */
    async save(input:BrandInput) {
        try{
            let brand, promises:any = [], subscribe = false
            const {errors, errorMessage} = await this.saveValidate(input);
            if (errors.length > 0) {
                return this.formatErrors(errors,errorMessage)
            }
            if(input?.id){
                if (!(await accessRulesByRoleHierarchy(this.context, { brandId: input.id }))) {
                    return this.errorResponse(BrandError.NOT_ALLOWED)
                }
                brand = await this.getById(input?.id)
                if(!brand){
                    return this.formatErrors([BrandError.BRAND_NOT_FOUND],'Brand not found')
                }
                brand.lastUpdatedById = this.context.adminId
            }else{
                brand = new BrandEntity()
                subscribe = true
                brand.createdById = this.context.adminId
            }
            brand.name = input.name
            brand.email = input.email
            brand.legalName = input.legalName
            brand.phoneCode = input.phoneCode
            brand.phoneNumber = input.phoneNumber
            brand.countryId = input.countryId
            brand.appId = brand.appId ?? uuidv4()
            const validationErrors = await validate(brand)
            if(validationErrors.length>0){
                return this.validationErrorResponse(validationErrors)
            }
            if(!brand.logo || input.logo !== brand.logo){
                promises.push(moveTempFileToUploads(input.logo, UPLOAD_DIR.BRANDS+input.logo))
                if(brand.logo && input.logo !== brand.logo){
                    promises.push(_deleteFile(UPLOAD_DIR_PATH+UPLOAD_DIR.BRANDS+brand.logo))
                }
            }
            brand.logo = input.logo
            const record = await brand.save()
            if(subscribe){
                promises.push(this.context.subscription.assignSubscriptionPlan({
                    brandId: record.id,
                    paymentStatus: PaymentStatus.PENDING_PAYMENT
                }))
            }
            await Promise.all(promises)
            return this.successResponse(record)
        }catch (e:any) {
            console.log(e)
            return this.errorResponse(e.message)
        }
    }

    /**
     * Retrieve a brand based on admin role.
     * */
    async show(id:string) {
        if (!(await accessRulesByRoleHierarchy(this.context, {brandId: id}))) {
            return this.formatErrors([BrandError.NOT_ALLOWED],'Permission denied')
        }
        const { query, params } = await this.mainQuery('b' , {})
        const data = query.leftJoinAndSelect('b.subscription','sub')
            .andWhere('b.id = :id', { id })
            .setParameters(params)
            .limit(1)
            .getOne()
        return { data }
    }

    /**
    * Query filters
    * */
    resolveParamsToFilters(query:any, params:BrandFilter) {
        params = params || {};
        if (params?.searchText) {
            params.searchText = `%${params.searchText}%`;
            query.andWhere('(b.name ILIKE :searchText)');
        }
        if (params?.status) {
            query.andWhere('b.status = :status');
        }
        if (params?.countryId) {
            query.andWhere('b.country_id = :countryId');
        }
        if (params?.appId) {
            query.andWhere(`b.app_id = (SELECT id FROM app_ids WHERE app_ids.app_id = :appId)`);
        }
        query.setParameters(params);
        return query;
    }

    /**
    * This method serves as a scope.
    * */
    mainQuery(alias:string, params:any = {}, primaryKey:string = 'id'):Promise<QueryParamFilter> {
        const query = this.repository.createQueryBuilder(alias);
        query.innerJoinAndSelect(alias+'.country', 'country');
        query.leftJoinAndSelect(alias+'.gyms', 'gyms');
        query.leftJoinAndSelect(alias+'.createdBy', 'createdBy');
        query.leftJoinAndSelect(alias+'.lastUpdatedBy', 'lastUpdatedBy');
        return addQueryBuilderFiltersForBrands(this.context, query, params, primaryKey);
    }

    /**
     * Activate/Deactivate brand.
     * */
    async updateBrandStatus(input:UpdateBrandStatusInput) {
        const {id, status} = input
        const brand = await this.repository.findOneBy({id})
        if (!brand) {
            return this.formatErrors([BrandError.BRAND_NOT_FOUND], 'Brand not found')
        }
        if (!(await accessRulesByRoleHierarchy(this.context, {brandId: input.id}))) {
            return this.errorResponse(BrandError.NOT_ALLOWED)
        }
        brand.status = status
        await brand.save()
        return this.successResponse(brand)
    }
}