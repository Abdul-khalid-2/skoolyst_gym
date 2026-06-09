import BaseModel from '../baseModel';
import {Discount as DiscountEntity} from '../../database/entity/Discount';
import moment from 'moment-timezone';
import Context from '../context';
import {accessRulesByRoleHierarchy, addQueryBuilderFiltersForBrands} from '../../shared/directives/DataRoleUtils';
import {DiscountError, DiscountOn, DiscountStatus, DiscountType} from './enum';
import {isEmpty} from 'lodash';
import validator from 'validator';
import {In} from 'typeorm';

export default class Discount extends BaseModel {
	repository: any;
	connection: any;
	constructor(connection: any, context: Context) {
		super(connection, connection.getRepository(DiscountEntity), context);
	}

	resolveParamsToFilters(
		query: any,
		params: { 
			searchText?: string; 
			status?: string; 
			brandId?: string;
            discountOn?: string;
            discountType?: string;
			startDate?: Date;
			endDate?: Date; 
			membershipPlanId?: string;
			serviceId?: string;
			classId?: string;
			posProductId?: string;
		}
	): void {
		const filterParams = params || {};
		if (filterParams.searchText) {
			params.searchText = `%${params.searchText}%`;
			query.andWhere('(d.name ILIKE :searchText)');
		}
		if (filterParams.brandId) {
			query.andWhere('d.brand_id = :brandId', { brandId: filterParams.brandId });
		}
		if (filterParams.discountOn) {
			query.andWhere('d.discount_on = :discountOn');
		}
		if (filterParams.discountType) {
			query.andWhere('d.discount_type = :discountType');
		}
		if (filterParams.status) {
			query.andWhere('d.status = :status');
		}
		if (filterParams.startDate && filterParams.endDate) {
			query.andWhere('d.start_date BETWEEN :startDate AND :endDate', {
				startDate: filterParams.startDate,
				endDate: filterParams.endDate,
			});
		} else if (filterParams.startDate) {
			query.andWhere('d.start_date >= :startDate', {
				startDate: filterParams.startDate,
			});
		} else if (filterParams.endDate) {
			query.andWhere('d.end_date <= :endDate', {
				endDate: filterParams.endDate,
			});
		}
		if (filterParams.membershipPlanId) {
			query.andWhere('(:membershipPlanId = ANY(d.membership_plan_ids) OR d.membership_plan_ids = :emptyArray)', {
				membershipPlanId: filterParams.membershipPlanId,
				emptyArray: [],
			});
		}
		if (filterParams.serviceId) {
			query.andWhere('(:serviceId = ANY(d.service_ids) OR d.service_ids = :emptyArray)', {
				serviceId: filterParams.serviceId,
				emptyArray: [],
			});
		}
		if (filterParams.classId) {
			query.andWhere('(:classId = ANY(d.class_ids) OR d.class_ids = :emptyArray)', {
				classId: filterParams.classId,
				emptyArray: [],
			});
		}
		if (filterParams.posProductId) {
			query.andWhere('(:posProductId = ANY(d.pos_product_ids) OR d.pos_product_ids = :emptyArray)', {
				posProductId: filterParams.posProductId,
				emptyArray: [],
			});
		}
		query.setParameters(filterParams);
		return query;
	}

	getByIdOrExternalId(id: string) {
		if(!id) {
			return [];
		}
		let condition = {}
		if(!validator.isUUID(id)){
			condition = {
				externalId: id
			}
		} else {
			condition = { id: id };
		}
		return this.repository.findOne({ 
			where: condition
		});
	}

	getByExternalIds(ids: string[]) {
		if (!ids || (ids && ids.length === 0)) {
		  return [];
		}
		return this.repository.find({ where: { externalId: In(ids) } });
	}

	async getAll(paging: object, params: { 
			searchText?: string; 
			status?: string, 
			brandId?: string, 
			startDate?: Date, 
			endDate?: Date,
			membershipPlanId?: string
			serviceId?: string
			classId?: string
			posProductId?: string
		}) {
		try {
			let query = this.repository.createQueryBuilder('d')
                .innerJoinAndSelect('d.brand','b')
                .innerJoinAndSelect('b.country','c')
                .orderBy('d.createdAt','DESC')
			const filteredQuery = await addQueryBuilderFiltersForBrands(this.context, query, params, 'brand_id');
			query = filteredQuery.query;
			params = filteredQuery.params;
			query = this.resolveParamsToFilters(query, params);

			const res = await this.paginator(query, paging);
			res.list.map((discount: any) => {
				if (moment(discount.endDate).endOf('day').isBefore(moment())) {
					discount.status = 'EXPIRED';
				}
			})
			return res;
		} catch (error: any) {
			console.log("error:", error);
			return { errorMessage: error.message };
		}

	}

	/**
     * Retrieve a discount based on admin role.
     * */
    async show(id:string) {
        const discount = await this.repository.findOne({
            relations: ['brand', 'brand.country','createdBy','lastUpdatedBy'],
            where: {id}
        })
        if(!discount){
            return this.formatErrors([DiscountError.INVALID_ID],'Discount not found.')
        }
        if (!(await accessRulesByRoleHierarchy(this.context, {brandId: discount.brandId}))) {
            return this.formatErrors([DiscountError.NOT_ALLOWED],'Permission denied')
        }
        return this.successResponse(discount)
    }

	async updateDiscountUsageCount(discountId: string) {
		try {
			const discount = await this.getById(discountId);
			console.log(discount);
			discount.usageCount++;
			return await this.connection.manager.save(discount);

		} catch (error) {
			console.log("error in updating discount usage count: ", error);
		}
	} 

	private async saveValidate(input: any) {
		const errors = [];
		let errorMessage = null;
		const data = {
			existingEntity: await this.getById(input.id)
		}

		if (!(await accessRulesByRoleHierarchy(this.context, { brandId: input.brandId }))) {
			errors.push(DiscountError.NOT_ALLOWED);
			errorMessage = 'Permission denied.';
			return { errors, data, errorMessage };
		}

		if (input.id && !data.existingEntity) {
            errors.push(DiscountError.INVALID_ID);
		}

        if (!isEmpty(input.startDate) && !isEmpty(input.endDate)) {
            if (moment(input.endDate).isBefore(moment(input.startDate))) {
                errors.push(DiscountError.INVALID_DATE_RANGE);
                errorMessage = 'The date range is invalid!';
            }
        }

		if (!input.percentage && !input.fixedAmount) {
			errors.push(DiscountError.OFFER_VALUE_MISSING);
			errorMessage = 'Please provide at least one offer value.';
			return { errors, data, errorMessage };
		}

		return { errors, data, errorMessage };
	}

	async save(input: any) {
		const { data, errors, errorMessage } = await this.saveValidate(input);
		if (!isEmpty(errors)) {
			return this.formatErrors(errors, errorMessage);
		}
		try {
			const discount:DiscountEntity = data.existingEntity || new DiscountEntity()
            const transaction = await this.connection.manager.transaction(async (transactionalEntityManager: any) => {
                discount.name = input.name;
                discount.status = input.status;
                discount.discountOn = input.discountOn;
                discount.discountType = input.discountType;
                discount.brandId = input.brandId;
                discount.percentage = input.discountType === DiscountType.PERCENTAGE ? input.percentage : 0;
                discount.fixedAmount = input.discountType === DiscountType.FIXED ? input.fixedAmount : 0;
                discount.maxLimit = input.discountType === DiscountType.PERCENTAGE ? input.maxLimit : 0;
                discount.forMembers = input.forMembers;
                discount.forNonMembers = input.forNonMembers;
                discount.startDate = input.startDate;
                discount.endDate = input.endDate;
                discount.externalId = input.externalId;
                discount.membershipPlanIds = input.membershipPlanIds;
                discount.serviceIds = input.serviceIds;
                discount.classIds = input.classIds;
                discount.posProductIds = input.posProductIds;
                discount.createdById = discount.createdById || this.context.adminId
                discount.lastUpdatedById = input.id ? this.context.adminId : null
                await transactionalEntityManager.save(discount);
            })
            if (transaction && transaction.error && transaction.error.length > 0) {
                console.log(transaction.error);
                throw {message: transaction.error};
            }
            return this.successResponse(discount)
		} catch (error: any) {
			console.log('error', error);
			return { errorMessage: error.message };
		}
	}

	private async deleteValidate(discountId: string) {
		const errors = [];
		const data = {
			discount: await this.getById(discountId),
		};

		if (isEmpty(data.discount)) {
			errors.push(DiscountError.DISCOUNT_NOT_FOUND);
			return { errors, data };
		}

		const isAuthorized = await accessRulesByRoleHierarchy(this.context, { brandId: data.discount.brandId });
		if (!isAuthorized) {
			errors.push(DiscountError.NOT_ALLOWED);
		}

		return { errors, data };
	}

	async delete(discountId: string) {
		try {
			const { data, errors } = await this.deleteValidate(discountId);
			if (!isEmpty(errors)) {
				return this.formatErrors(errors);
			}

			let discount = data.discount;
			await this.connection.manager.remove(discount);

			return { success: true, errors };
		} catch (error: any) {
			console.log('Delete Discount error: ', error);
			return { errorMessage: error.message };
		}
	}

    async getApplicableDiscount(id: string, discountOn: DiscountOn): Promise<Discount | null> {
        const currentDate = moment().format('YYYY-MM-DD')
        const query = this.repository.createQueryBuilder('discount')
            .where('discount.discountOn = :discountOn', { discountOn })
            .andWhere('discount.startDate <= :currentDate AND discount.endDate >= :currentDate', { currentDate })
            .andWhere('discount.status = :status', { status: DiscountStatus.ACTIVE });

        switch (discountOn) {
            case DiscountOn.GYM_CLASS:
                query.andWhere('discount.classIds IS NULL OR :id = ANY(discount.classIds)', { id });
                break;
            case DiscountOn.MEMBERSHIP:
                query.andWhere('discount.membershipPlanIds IS NULL OR :id = ANY(discount.membershipPlanIds)', { id });
                break;
            case DiscountOn.PRIVATE_COACH:
                query.andWhere('discount.serviceIds IS NULL OR :id = ANY(discount.serviceIds)', { id });
                break;
        }
        return query.getOne();
    }

    async expireDiscounts () {
        const query = `UPDATE discounts SET status = '${DiscountStatus.EXPIRED}' WHERE end_date < CURRENT_DATE AND status = '${DiscountStatus.ACTIVE}'`
        return this.connection.manager.query(query)
    }
}