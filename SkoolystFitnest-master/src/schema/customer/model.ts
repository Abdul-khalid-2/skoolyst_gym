import BaseModel from '../baseModel';
import Context from '../context';
import { Customer as CustomerEntity } from '../../database/entity/Customer';
import {DataSource, EntityManager, Brackets, Between, In} from 'typeorm';
import {CustomerError, LeadConversionInput, MembershipStatus as CustomerMembershipStatus} from "./enum";
import { LeadsFilterSorting } from "../lead/enum";
import {LeadTimelineType, Status} from "../../database/entity/root/enums";
import {SaveLeadTimeline} from "../lead-timeline/enum";
import {accessRulesByRoleHierarchy, addQueryBuilderFilters} from "../../shared/directives/DataRoleUtils";
import {isEmpty, map} from "lodash";
import {validate} from "class-validator";
import moment from "moment";
import camelcaseKeys from "camelcase-keys";
import {GlobalError, PaymentStatus} from "../root/enum";
import {DashboardStatsInput} from "../admin/interfaces";
import {SubscriptionStatus} from "../subscription/enum";
import {MembershipStatus} from "../membership/enum";
import { UPLOAD_DIR, UPLOAD_DIR_PATH } from '../../shared/config';
import { _deleteFile, moveTempFileToUploads } from '../../shared/lib/util';

export default class Customer extends BaseModel {
    connection: any;
    loaders: any;

    constructor(connection: DataSource, context: Context) {
        super(connection, connection.getRepository(CustomerEntity), context);
        this.context = context;
    }

    async getAll(paging: { limit: number; page: number }, params: any) {
        params = params || {};
        let query = this.repository.createQueryBuilder('customer');
        const filteredQuery = await addQueryBuilderFilters(this.context, query, params, 'gym_id');
        query = filteredQuery.query;
        params = filteredQuery.params;

        let sortFields: any = this.getSortFields(query, params);
        query = this.setCustomerParams(query, params);

        query.setParameters(params);
        query = this.sort(query, sortFields);
        return this.paginator(query, paging);
    }

    getSortFields(query: any, params: any): any {
        query.addSelect('customer.firstName || customer.lastName', 'customer_sorting_name_1');
        query.addSelect('COALESCE(customer.firstName, customer.middleName, customer.lastName)', 'customer_sorting_name_2');
        let sortFields: any = [{ field: 'createdAt', order: 'DESC' }];
        if (params.sorting) {
            switch (params.sorting) {
                case LeadsFilterSorting.DATE_ASC:
                    sortFields = [{ field: 'createdAt', order: 'ASC' }];
                    break;
                case LeadsFilterSorting.DATE_DESC:
                    sortFields = [{ field: 'createdAt', order: 'DESC' }];
                    break;
                case LeadsFilterSorting.ALPHABETIC:
                    sortFields = [
                        { field: 'customer_sorting_name_1', order: 'ASC' },
                        { field: 'customer_sorting_name_2', order: 'ASC' },
                    ];
                    break;
            }
        }
        return sortFields;
    }

    setCustomerParams(
        query: any,
        params: {
            searchText?: any;
            status?: string;
            customerType?: string;
            customerStatus?: string;
            dbStatus?: string;
            gender?: string;
            membershipStatus?: MembershipStatus;
            gymId?: string;
            isParent?: boolean;
        }
    ) {
        params = params || {};
        if (params.searchText) {
            const originalSearchText = params.searchText.trim();
            params.searchText = `%${originalSearchText.replace(/\+/g,'')}%`;
            query.andWhere(
                new Brackets((qb) => {
                    qb.where(`(customer.first_name ILIKE '${params.searchText}')`)
                        .orWhere(`(customer.last_name ILIKE '${params.searchText}')`)
                        .orWhere(`(customer.first_name || ' ' || customer.last_name ILIKE '${params.searchText}')`)
                        .orWhere(`(customer.last_name || ' ' || customer.first_name ILIKE '${params.searchText}')`)
                        .orWhere(`(customer.first_name || ' ' || customer.middle_name || ' ' || customer.last_name ILIKE '${params.searchText}')`)
                        .orWhere(`(customer.email ILIKE '${params.searchText}')`)
                        .orWhere(`(customer.phone_code || '' || customer.phone_number ILIKE '${params.searchText}')`)
                        .orWhere(`(customer.customer_code = '${originalSearchText}')`)
                })
            );

            params.searchText = originalSearchText
        }
        if (!params.dbStatus) {
            params.dbStatus = Status.ACTIVE;
        }
        if (params.dbStatus) {
            query.andWhere('customer.status = :dbStatus');
        }
        if (params.gender) {
            query.andWhere('customer.gender = :gender');
        }
        if (params.membershipStatus) {
            query.andWhere('customer.membership_status = :membershipStatus');
        }
        if (params.gymId) {
            query.andWhere('customer.gym_id = :gymId');
        }
        return query;
    }

    async show(id: string) {
        const customer =
            camelcaseKeys(
                await this.connection.manager.query(
                    `
            SELECT c.*, c.created_by_id as created_by_id,
            CASE
                WHEN COUNT(cu.id) > 0 THEN
                    json_agg(json_build_object(
                        'id', cu.id,
                        'firstName', cu.first_name,
                        'lastName', cu.last_name,
                        'gender', cu.gender,
                        'dob', cu.dob,
                        'email', cu.email,
                        'phoneCode', cu.phone_code,
                        'phoneNumber', cu.phone_number,
                        'photo', cu.photo,
                        'gymId', cu.gym_id
                    ))
                ELSE
                    NULL
                    END AS "linkedCustomers"
                    from customers c
                    LEFT JOIN customers AS cu ON cu.parent_customer_id = c.id
                    WHERE c.id = '${id}'
                    GROUP BY c.id
                    limit 1
            `
                )
            )[0];
        if (!(await accessRulesByRoleHierarchy(this.context, {gymId: customer.gymId}))) {
            return this.formatErrors([GlobalError.NOT_ALLOWED],'Permission denied')
        }
        customer.gym = this.context.gym.getById(customer.gymId)
        customer.country = this.context.country.getById(customer.countryId)
        return this.successResponse(customer)
    }

    async convertLeadToCustomer(input:LeadConversionInput){
        let errors = [], message = null, parentLead:any
        try{
            const lead:any = await this.context.lead.repository.findOne({
                relations: ['gym'],
                where: { id:input.leadId }
            })
            if(!lead){
                return this.formatErrors([CustomerError.INVALID_ID], 'Lead not found')
            }
            if(lead.customerId) {
                return this.formatErrors([CustomerError.ALREADY_A_MEMBER],'Lead is already a member.')
            }
            if(!lead.isParent){
                const parentCustomer = await this.repository.findOneBy({ leadId:lead.leadId })
                if(!parentCustomer){
                    errors.push(CustomerError.INVALID_ID)
                    message = 'Convert parent lead prior to its child.'
                }
                parentLead = await this.context.lead.repository.findOneBy({ id:lead.leadId })
            }
            if(errors.length > 0){
                return this.formatErrors(errors,message)
            }

            const fields = ['firstName','middleName','lastName','gymId','email','phoneCode','phoneNumber','isEmailVerified','isPhoneVerified','status','gender','photo','dob','address','cityId','stateId','countryId','isParent','companyId','parqHealth','gfpHealth']

            /**
             * Save customer
             * */
            const customer = await this.connection.manager.transaction(async (transactionalEntityManager:EntityManager) => {
                const customer:any = new CustomerEntity()
                customer.leadId = input.leadId
                customer.customerCode = await this.generateNextCustomerCode(lead.gym.prefix)
                for (const field of fields) {
                    customer[field] = lead[field]
                }
                if(parentLead){
                    customer.parentCustomerId = parentLead.customerId
                }

                customer.createdById = this.context.adminId;
                return transactionalEntityManager.save(customer);
            })
            lead.customerId = customer.id
            await lead.save()

            /**
             * Record Lead Timeline
             * */
            const leadTimeline:SaveLeadTimeline = {
                type: LeadTimelineType.LEAD_CONVERT_TO_CUSTOMER,
                leadId: lead.id,
                gymId: lead.gymId,
                createdBy: this.context.adminId,
                customerDetails: JSON.stringify(customer),
            };
            this.context.leadTimeline.save(leadTimeline);
            return this.successResponse(customer)
        }catch (e:any) {
            console.log(e)
            return { error: CustomerError.INTERNAL_SERVER_ERROR, errorMessage: e.message, errors };
        }
    }

    async generateNextCustomerCode(prefix:string){
        const lastCustomer = await this.repository.createQueryBuilder()
            .where("customer_code LIKE :prefix", { prefix: `${prefix}-%` }) // Match existing codes
            .orderBy("LENGTH(customer_code)", "DESC") // Order by length first
            .addOrderBy("customer_code", "DESC") // Then by value
            .getOne();
        let nextNumber = 1;
        if (lastCustomer && lastCustomer.customerCode) {
            const match = lastCustomer.customerCode.match(/-(\d+)$/); // Extract the number part
            if (match) {
                nextNumber = parseInt(match[1]) + 1;
            }
        }
        return `${prefix}-${nextNumber}`;
    }

    async updateValidate(input: any) {
        let errors = [];
        let message = null;
        let data: any = null, gymId = null;

        data = {
            existingEntity: await this.repository.findOne({
                relations: ['gym'],
                where: { id: input.id }
            }),
        };
        if (!data.existingEntity) {
            errors.push(CustomerError.INVALID_ID);
        } else {
            gymId = input.gymId ? input.gymId : data.existingEntity.gymId
            if (!(await accessRulesByRoleHierarchy(this.context, { gymId }))) {
                errors.push(CustomerError.NOT_ALLOWED);
                message = 'Not allowed to update lead';
                return { errors, data, message };
            }
        }
        if (input.dob) {
            if (moment(input.dob).isAfter(moment())) {
                errors.push(CustomerError.INVALID_DOB);
                message = 'Please provide a valid date of birth.';
            }
        }
        if (input.phoneNumber) {
            const existingPhoneNumber = await this.repository.findOne({
                where: { gymId: input.gymId, phoneNumber: input.phoneNumber },
            });
            if (existingPhoneNumber && existingPhoneNumber?.id !== data.existingEntity?.id) {
                errors.push(CustomerError.ALREADY_A_MEMBER);
                message = 'Phone number already registered for this gym.';
            }
        }
        if (input.biometricUserId) {
            const existingBiometricUserId = await this.repository.findOne({
                where: { gymId, biometricUserId: input.biometricUserId },
            });
            if (existingBiometricUserId && existingBiometricUserId?.id !== data.existingEntity?.id) {
                errors.push(CustomerError.INVALID_ID);
                message = 'Biometric ID already taken for customer';
            }
            const admins = await this.context.admin.repository.createQueryBuilder('a')
                .innerJoinAndSelect('a.gyms','gyms')
                .where(`gyms.id = '${gymId}' AND a.biometric_user_id = '${input.biometricUserId}'`)
                .getCount()
            if(admins){
                errors.push(CustomerError.INVALID_ID);
                message = 'Biometric ID already taken for admin';
            }
        }
        return { errors, data, message };
    }

    async update(input: any) {
        let errorMessage = ' ';
        let resErrors: any[] = [];
        try {
            const { data, errors, message } = await this.updateValidate(input);
            if (!isEmpty(errors)) {
                return this.formatErrors(errors,message)
            }
            const { existingEntity: customer } = data

            const fields = ['firstName','middleName','lastName','email','phoneCode','phoneNumber','gender','dob','address','cityId','stateId','countryId','companyId','biometricUserId']

            for (const field of fields) {
                if(field in input){
                    customer[field] = input[field] || null;
                }
            }

            const validationErrors = await validate(customer);
            if (validationErrors && validationErrors[0]?.constraints) {
                return {
                    errors: [CustomerError.INVALID_FIELD_FORMAT, ...resErrors],
                    errorMessage: "Please check the customer's fields format : " + validationErrors[0].constraints[Object.keys(validationErrors[0].constraints)[0]],
                    error: CustomerError.INVALID_FIELD_FORMAT,
                };
            }

            if (input.contacts?.length) {
                customer.contacts = input.contacts;
            }

            let linkedCustomers: any[] = [];
            
            if (input.linkedCustomers) {
                const customerCode = await this.generateNextCustomerCode(customer.gym.prefix)
                const newCustomerCode = parseInt(customerCode.match(/-(\d+)$/)![1])
                let count = 0
                linkedCustomers = await Promise.all(
                    map(input.linkedCustomers, async (node) => {
                        let account = new CustomerEntity();
                        if (node.id) {
                            const child = await this.getById(node.id);
                            account.customerCode = child.customerCode;
                            account.id = node.id;
                        } else {
                            account.customerCode = `${customer.gym.prefix}-${newCustomerCode + count}`;
                            count++
                        }

                        account.firstName = node.firstName;
                        account.lastName = node.lastName;
                        account.gender = node.gender;
                        if (node.dob) {
                            account.dob = node.dob;
                        }
                        account.email = node.email;
                        account.phoneCode = node.phoneCode;
                        account.phoneNumber = node.phoneNumber;
                        account.photo = node.photo;

                        account.country = input.country;
                        account.marketingConsentSms = input.marketingConsentSms;
                        account.marketingConsentEmail = input.marketingConsentEmail;
                        account.gymId = input.gymId;
                        account.isParent = false;
                        account.cityId = customer.cityId;
                        account.stateId = customer.stateId;
                        account.countryId = customer.countryId;
                        account.createdById = input.adminId || this.context.adminId;
                        account.lastUpdatedById = input.adminId || this.context.adminId;

                        return account;
                    })
                );

                customer.linkedCustomers = linkedCustomers;
            }

            customer.lastUpdatedById = input.adminId || this.context.adminId;

            if(!customer.photo || input.photo !== customer.photo){
                await moveTempFileToUploads(input.photo, UPLOAD_DIR.CUSTOMERS+input.photo)
                if(customer.photo && input.photo !== customer.photo){
                    await _deleteFile(UPLOAD_DIR_PATH+UPLOAD_DIR.CUSTOMERS+customer.photo)
                }
            }
            customer.photo = input.photo

            await this.connection.manager.save(customer);

            /**
             * Record Lead Timeline
             * */
            const leadTimeline: SaveLeadTimeline = {
                type: LeadTimelineType.CUSTOMER_MODIFICATION,
                leadId: customer.leadId,
                gymId: customer.gymId,
                createdBy: input.adminId || this.context.adminId,
                customerDetails: JSON.stringify(customer),
            };
            await this.context.leadTimeline.save(leadTimeline);
            return this.successResponse(customer)
        } catch (error:any) {
            console.log(error)
            return { errors: [error.message], errorMessage, error: resErrors[0] };
        }
    }

    /**
    * Dashboard Stats
    * */
    async leadConversionRate(input:DashboardStatsInput): Promise<number>{
        const { start, end, gymId } = input
        const customers:CustomerEntity[] = await this.repository.findBy({
            gymId,
            createdAt: Between(start,end)
        })

        const leadIds = customers.filter(c => !!c.leadId).map(c => c.leadId);
        const leads = await this.context.lead.repository.find({
            where: [
                {
                    createdAt: Between(start, end),
                    gymId
                },
                {
                    id: In(leadIds),
                    gymId
                }
            ]
        })

        return Math.round((customers.length / leads.length) * 100) || 0;
    }

    /**
     * A Cron method.
     * */
    async manageCustomerStatus() {
        const query = `UPDATE customers
        SET membership_status = CASE
            WHEN EXISTS (
                SELECT 1 FROM memberships
                WHERE memberships.customer_id = customers.id
                AND memberships.status = '${MembershipStatus.ACTIVE}'
            )
            THEN '${CustomerMembershipStatus.MEMBER}'::customers_membership_status_enum
            ELSE '${CustomerMembershipStatus.EXPIRED}'::customers_membership_status_enum
        END;`
        return this.connection.manager.query(query)
    }

}