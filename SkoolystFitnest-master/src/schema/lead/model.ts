// Models
import BaseModel from '../baseModel';
import Context from '../context';

// Orm entities
import { Lead as LeadEntity } from '../../database/entity/Lead';
import {Brackets, DataSource, In, SelectQueryBuilder} from 'typeorm';

import { isEmpty, map, difference } from 'lodash'
import { isValidPhoneNumber } from 'libphonenumber-js';
import camelcaseKeys from 'camelcase-keys';

import {LeadError, LeadsFilterSorting} from './enum';
import {GlobalError, GlobalStatusType} from "../root/enum";
import { accessRulesByRoleHierarchy, addQueryBuilderFilters } from "../../shared/directives/DataRoleUtils";
import {LeadTimelineType, Status} from "../../database/entity/root/enums";
import {SaveLeadTimeline} from "../lead-timeline/enum";
import moment from 'moment';
import { validate } from 'class-validator';
import {CloneChampionLead} from "./interface";
import {Customer} from "../../database/entity/Customer";
import {LeadCustomerDuplicate} from "../../database/entity/LeadCustomerDuplicate";
import {membershipActiveStatuses} from "../../shared/lib/util";
import {Gym} from "../../database/entity/Gym";

export default class Lead extends BaseModel {
    connection: any;
    loaders: any;

    constructor(connection: DataSource, context: Context) {
        super(connection, connection.getRepository(LeadEntity), context);
        this.context = context;
    }

    async getAll(paging: { limit: number; page: number }, params: any) {
        params = params || {};
        let query = this.repository.createQueryBuilder('lead');
        const filteredQuery = await addQueryBuilderFilters(this.context, query, params, 'gym_id');
        query = filteredQuery.query;
        params = filteredQuery.params;

        query.andWhere('customer_id IS NULL')
        let sortFields: any = this.getSortFields(query, params);
        query = this.setLeadsParams(query, params);

        query.setParameters(params);
        query = this.sort(query, sortFields);
        return this.paginator(query, paging);
    }

    getSortFields(query: any, params: any): any {
        query.addSelect('lead.firstName || lead.lastName', 'lead_sorting_name_1');
        query.addSelect('COALESCE(lead.firstName, lead.middleName, lead.lastName)', 'lead_sorting_name_2');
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
                        { field: 'lead_sorting_name_1', order: 'ASC' },
                        { field: 'lead_sorting_name_2', order: 'ASC' },
                    ];
                    break;
            }
        }
        return sortFields;
    }

    setLeadsParams(
        query: any,
        params: {
            searchText?: any;
            status?: string;
            leadType?: string;
            leadSource?: string;
            leadStatus?: string;
            dbStatus?: string;
            gender?: string;
            gymId?: string;
            isParent?: boolean;
        }
    ) {
        params = params || {};
        if (params.searchText) {
            const originalSearchText = params.searchText;
            params.searchText = `%${params.searchText.replace(/\+/g,'').trim()}%`;
            query.andWhere(
                new Brackets((qb) => {
                    qb.where(`(lead.first_name ILIKE '${params.searchText}')`)
                        .orWhere(`(lead.last_name ILIKE '${params.searchText}')`)
                        .orWhere(`(lead.first_name || ' ' || lead.last_name ILIKE '${params.searchText}')`)
                        .orWhere(`(lead.last_name || ' ' || lead.first_name ILIKE '${params.searchText}')`)
                        .orWhere(`(lead.first_name || ' ' || lead.middle_name || ' ' || lead.last_name ILIKE '${params.searchText}')`)
                        .orWhere(`(lead.email ILIKE '${params.searchText}')`)
                        .orWhere(`(lead.phone_code || '' || lead.phone_number ILIKE '${params.searchText}')`)
                })
            );

            params.searchText = originalSearchText
        }
        if (!params.dbStatus) {
            params.dbStatus = Status.ACTIVE;
        }
        if (params.dbStatus) {
            query.andWhere('lead.status = :dbStatus');
        }
        if (params.leadStatus) {
            query.andWhere('lead.lead_status = :leadStatus');
        }
        if (params.leadType) {
            query.andWhere('lead.lead_type = :leadType');
        }
        if (params.gender) {
            query.andWhere('lead.gender = :gender');
        }
        if (params.gymId) {
            query.andWhere('lead.gym_id = :gymId');
        }
        if (params.leadSource) {
            query.andWhere('lead.source = :leadSource');
        }
        return query;
    }

    async show(id: string) {
        let lead =
            camelcaseKeys(
                await this.connection.manager.query(
                    `
            SELECT l.*, l.created_by_id as created_by_id,
            CASE
                WHEN COUNT(la.id) > 0 THEN
                    json_agg(json_build_object(
                        'id', la.id,
                        'firstName', la.first_name,
                        'lastName', la.last_name,
                        'gender', la.gender,
                        'dob', la.dob,
                        'email', la.email,
                        'phoneCode', la.phone_code,
                        'phoneNumber', la.phone_number,
                        'photo', la.photo,
                        'gymId', la.gym_id
                    ))
                ELSE
                    NULL
                    END AS "linkedAccounts"
                    from leads l
                    LEFT JOIN leads AS la ON la.lead_id = l.id
                    WHERE l.id = '${id}'
                    GROUP BY l.id
                    limit 1
            `
                )
            )[0];
        if (!(await accessRulesByRoleHierarchy(this.context, {gymId: lead.gymId}))) {
            return this.formatErrors([GlobalError.NOT_ALLOWED],'Permission denied')
        }
        lead.gym = this.context.gym.getById(lead.gymId)
        lead.country = this.context.country.getById(lead.countryId)
        lead.createdBy = this.context.admin.getById(lead.createdById)
        lead.updatedBy = lead.lastUpdatedById ? this.context.admin.getById(lead.lastUpdatedById) : null
        lead.parentLead = !lead.isParent ? this.getById(lead.leadId) : null
        return this.successResponse(lead)
    }

    async saveValidate(input: any) {
        let errors = [];
        let message = null;
        let data: any = null;

        if(isValidPhoneNumber(input.phoneCode + input.phoneNumber)){
            errors.push(LeadError.INVALID_PHONE_NUMBER_FORMAT);
            message = 'Invalid phone number format!';
        }

        if (!input.external && !(await accessRulesByRoleHierarchy(this.context, { gymId: input.gymId }))) {
            errors.push(LeadError.NOT_ALLOWED);
            message = 'Not allowed to add lead';
            return { errors, data, message };
        }
        data = {
            existingEntity: await this.repository.createQueryBuilder()
                .where('status = :status AND gym_id = :gymId',{status:GlobalStatusType.ACTIVE,gymId:input.gymId})
                .andWhere(new Brackets((qb) => {
                    if (input.email) {
                        qb.where("email = :email", { email: input.email });
                    }
                    qb.orWhere("(phone_code = :phoneCode AND phone_number = :phoneNumber)", {
                        phoneCode: input.phoneCode,
                        phoneNumber: input.phoneNumber,
                    });
                })).getOne(),
        };
        if (data.existingEntity) {
            errors.push(LeadError.ALREADY_A_MEMBER);
            message = 'A lead exists with the same Email or Phone Number!';
        }
        if(!input.gymId){
            errors.push(LeadError.GYM_ID_REQUIRED);
            message = 'Please provide a valid gym id.';
        }
        if (input.dob) {
            if (moment(input.dob).isAfter(moment())) {
                errors.push(LeadError.INVALID_DOB);
                message = 'Please provide a valid date of birth.';
            }
        }
        if(input.contacts?.length) {
            const regPhone = /^\+[1-9]\d{10,14}$/;
            for (const contact of input.contacts) {
                if ( !regPhone.test(contact.phoneCode+contact.phoneNumber) ) {
                    errors.push(LeadError.INVALID_PHONE_NUMBER_FORMAT);
                    return { errors };
                }
            }
        }
        return { errors, data, message };
    }

    async save(input:any) {
        let resErrors: any[] = [];
        try {
            const { errors, message } = await this.saveValidate(input);
            if (!isEmpty(errors)) {
                return this.formatErrors(errors,message)
            }
            let lead: any = new LeadEntity();
            lead.firstName = input.firstName;
            lead.middleName = input.middleName;
            lead.lastName = input.lastName;
            lead.dob = input.dob || null;
            lead.photo = input.photo;
            lead.source = input.source;
            lead.gender = input.gender;
            lead.address = input.address;
            lead.email = input.email;
            lead.phoneCode = input.phoneCode;
            lead.phoneNumber = input.phoneNumber;
            lead.leadType = input.leadType;
            lead.leadStatus = input.leadStatus;
            lead.leadStatusUpdatedAt = new Date();
            lead.workStatus = input.workStatus;
            lead.batchNo = input.batchNo || null;
            lead.customerId = input.customerId || null;
            lead.customerCode = input.customerCode || null;
            lead.externalId = input.externalId || null;
            lead.nickName = input.nickName || null;
            lead.jobTitle = input.jobTitle
            lead.companyId = input.companyId || null
            lead.country = input.country;
            lead.marketingConsentSms = input.marketingConsentSms;
            lead.marketingConsentEmail = input.marketingConsentEmail;
            lead.externalMembershipCode = input.externalMembershipCode;
            lead.linkedAccountIds = input.linkedAccounts;
            lead.leadCreatedById = input.adminId || this.context.adminId;
            lead.createdById = this.context.adminId;
            lead.lastUpdatedById = input.id ? this.context.adminId : null
            lead.gymId = input.gymId;
            lead.cityId = input.cityId
            lead.stateId = input.stateId
            lead.countryId = input.countryId
            lead.firstSignup = input.firstSignup
            lead.leadReferalStatus = input.leadReferalStatus
            lead.referredById = input.referredById
            lead.referredByName = input.referredByName
            lead.leadCreatedByName = input.leadCreatedByName
            lead.landingPageName = input.landingPageName
            lead.landingPageOffer = input.landingPageOffer

            const validationErrors = await validate(lead);
            if (validationErrors && validationErrors[0]?.constraints) {
                return {
                    errors: [LeadError.INVALID_FIELD_FORMAT, ...resErrors],
                    errorMessage:"Please check the lead's fields format : " +
                        validationErrors[0].constraints[Object.keys(validationErrors[0].constraints)[0]],
                    error: LeadError.INVALID_FIELD_FORMAT,
                };
            }

            /**
             * Create linked accounts
             * */
            let linkedAccounts: any[] = [];
            if (input.linkedAccounts) {
                linkedAccounts = map(input.linkedAccounts, (node) => {
                    let account = new LeadEntity();
                    account.firstName = node.firstName;
                    account.lastName = node.lastName;
                    account.gender = node.gender;
                    account.dob = node.dob || null;
                    account.email = node.email;
                    account.phoneCode = node.phoneCode;
                    account.phoneNumber = node.phoneNumber;
                    account.photo = node.photo;
                    account.leadType = input.leadType;
                    account.leadStatus = input.leadStatus;
                    account.source = input.source;
                    account.leadStatusUpdatedAt = new Date();
                    account.country = input.country;
                    account.marketingConsentSms = input.marketingConsentSms;
                    account.marketingConsentEmail = input.marketingConsentEmail;
                    account.gymId = input.gymId;
                    account.isParent = false;
                    account.cityId = lead.cityId;
                    account.stateId = lead.stateId;
                    account.countryId = lead.countryId;
                    account.externalId = node.externalId
                    account.externalMembershipCode = node.externalMembershipCode
                    account.batchNo = node.batchNo
                    account.createdById = node.createdById ? node.createdById : this.context.adminId;
                    account.lastUpdatedById = node.lastUpdatedById ? node.lastUpdatedById : this.context.adminId;
                    return account;
                });
                lead.linkedAccounts = linkedAccounts;
            }

            await this.connection.manager.save(lead);

            /**
             * Record Lead Timeline
             * */
            const leadTimeline:SaveLeadTimeline = {
                type: LeadTimelineType.LEAD_CREATION,
                leadId: lead.id,
                gymId: input.gymId,
                createdBy: input.adminId || this.context.adminId,
                leadDetails: JSON.stringify(lead),
                external: input.external
            };

            await this.context.leadTimeline.save(leadTimeline);
            return this.successResponse(lead)
        } catch (error:any) {
            console.log(error)
            if (Object.values(LeadError).includes(error?.message)) {
                resErrors.push(error?.message);
            } else {
                resErrors.push('INTERNAL_SERVER_ERROR');
            }
            return { errors: [...resErrors], errorMessage: error!.message, error: resErrors[0] };
        }
    }

    async getAllFollowUps(
        paging: any,
        params: {
            leadId?: string;
        }
    ) {
        params = params || {};
        // pagination params :
        const limit = paging.limit > 10 ? 10 : paging.limit;
        const offset = (paging.page - 1) * limit > 1 ? (paging.page - 1) * limit : 0;

        let queryRawSQL = await this.connection.manager.query(
            '\
                SELECT \'CALL\' AS type, \
                      "call"."id" AS "id", \
                      "call"."lead_id" AS "leadId", \
                      "call"."call_created_by" AS "followupCreatedBy", \
                      cast("call"."call_date" as varchar) AS "followupDate", \
                      cast("call"."call_time" as varchar) AS "followupTime", \
                      \'\' AS "startDate", \
                      \'\' AS "endDate", \
                      \'\' AS "priority", \
                      \'\' AS "status", \
                      "call"."last_updated_by_id" AS "lastUpdatedBy", \
                      "call"."created_by_id" AS "createdBy", \
                      "call"."created_at" AS "createdAt",\
                      \'Call\' AS "title", \
                      "call"."note" AS "note" \
                FROM "lead_calls" "call" \
                WHERE ' +
            (params.leadId ? '"call"."lead_id" = $3 AND ' : ' ') +
            ' "call"."db_status" = \'ACTIVE\' \
              UNION ALL\
                SELECT \'NOTE\' AS type, \
                      "note"."id" AS "id", \
                      "note"."lead_id" AS "leadId", \
                      "note"."note_created_by" AS "followupCreatedBy", \
                      cast("note"."created_at" as varchar) AS "followupDate", \
                      \'\' AS "followupTime", \
                      \'\' AS "startDate", \
                      \'\' AS "endDate", \
                      \'\' AS "priority", \
                      \'\' AS "status", \
                      "note"."last_updated_by_id" AS "lastUpdatedBy", \
                      "note"."created_by_id" AS "createdBy", \
                      "note"."created_at" AS "createdAt",\
                      \'Note\' AS "title", \
                      "note"."note" AS "note" \
                FROM "lead_notes" "note" \
                WHERE ' +
            (params.leadId ? '"note"."lead_id" = $3 AND ' : ' ') +
            ' "note"."db_status" = \'ACTIVE\' \
              UNION ALL\
                SELECT \'TASK\' AS type, \
                      "task"."id" AS "id", \
                      "task"."lead_id" AS "leadId", \
                      "task"."task_created_by" AS "followupCreatedBy", \
                      \'\' AS "followupDate", \
                      \'\' AS "followupTime", \
                      cast("task"."start_date" as varchar) AS "startDate", \
                      cast("task"."end_date" as varchar) AS "endDate", \
                      cast("task"."priority" as varchar) AS "priority", \
                      cast("task"."status" as varchar) AS "status", \
                      "task"."last_updated_by_id" AS "lastUpdatedBy", \
                      "task"."created_by_id" AS "createdBy", \
                      "task"."created_at" AS "createdAt",\
                      \'Task\' AS "title", \
                      "task"."notes" AS "note" \
                FROM "lead_tasks" "task" \
                WHERE ' +
            (params.leadId ? '"task"."lead_id" = $3 AND ' : ' ') +
            ' "task"."db_status" = \'ACTIVE\' \
                UNION ALL\
                SELECT \'NOTIFICATION\' AS type, \
                      "notification"."id" AS "id", \
                      "notification"."lead_id" AS "leadId", \
                      "notification"."notification_created_by" AS "followupCreatedBy", \
                      \'\' AS "followupDate", \
                      \'\' AS "followupTime", \
                      \'\' AS "startDate", \
                      \'\' AS "endDate", \
                      \'\' AS "priority", \
                      \'\' AS "status", \
                      "notification"."last_updated_by_id" AS "lastUpdatedBy", \
                      "notification"."created_by_id" AS "createdBy", \
                      "notification"."created_at" AS "createdAt",\
                      \'Notification\' AS "title", \
                      "notification"."description" AS "note" \
                FROM "lead_notifications" "notification" \
                WHERE ' +
            (params.leadId ? '"notification"."lead_id" = $3 AND ' : ' ') +
            ' "notification"."db_status" = \'ACTIVE\' \
                UNION ALL\
                SELECT \'Email\' AS type, \
                      "email"."id" AS "id", \
                      "email"."lead_id" AS "leadId", \
                      "email"."email_created_by" AS "followupCreatedBy", \
                      \'\' AS "followupDate", \
                      \'\' AS "followupTime", \
                      \'\' AS "startDate", \
                      \'\' AS "endDate", \
                      \'\' AS "priority", \
                      \'\' AS "status", \
                      "email"."last_updated_by_id" AS "lastUpdatedBy", \
                      "email"."created_by_id" AS "createdBy", \
                      "email"."created_at" AS "createdAt",\
                      \'Email\' AS "title", \
                      "email"."description" AS "note" \
                FROM "lead_emails" "email" \
                WHERE ' +
            (params.leadId ? '"email"."lead_id" = $3 AND ' : ' ') +
            ' "email"."db_status" = \'ACTIVE\' \
                UNION ALL\
                SELECT \'APPOINTMENT\' AS type, \
                      "appointment"."id" AS "id", \
                      "appointment"."lead_id" AS "leadId", \
                      "appointment"."appointment_created_by" AS "followupCreatedBy", \
                      cast("appointment"."appointment_date" as varchar) AS "followupDate", \
                      cast("appointment"."appointment_time" as varchar) AS "followupTime", \
                      \'\' AS "startDate", \
                      \'\' AS "endDate", \
                      \'\' AS "priority", \
                      \'\' AS "status", \
                      "appointment"."last_updated_by_id" AS "lastUpdatedBy", \
                      "appointment"."created_by_id" AS "createdBy", \
                      "appointment"."created_at" AS "createdAt",\
                      \'Appointment\' AS "title", \
                      "appointment"."note" AS "note" \
                FROM "lead_appointments" "appointment" \
                WHERE ' +
            (params.leadId ? '"appointment"."lead_id" = $3 AND ' : ' ') +
            ' "appointment"."db_status" = \'ACTIVE\' \
            ORDER BY "createdAt" DESC  \
            LIMIT $1 \
            OFFSET $2 \
            ;',
            // check whether we have a leadId filter or not !
            params.leadId ? [limit, offset, params.leadId] : [limit, offset]
        );

        return {
            list: queryRawSQL || [],
            paging,
        };
    }

    async updateValidate(input: any) {
        let errors = [];
        let message = null;
        let data: any = null;

        data = {
            existingEntity: await this.repository.findOne({ where: { id: input.id } }),
        };
        if (!data.existingEntity) {
            errors.push(LeadError.INVALID_ID);
            message = 'No lead found';
        } else {
            if (!(await accessRulesByRoleHierarchy(this.context, {
                    gymId: input.gymId ? input.gymId : data.existingEntity.gymId,
                }))
            ) {
                errors.push(LeadError.NOT_ALLOWED);
                message = 'Not allowed to update lead';
                return { errors, data, message };
            }
            if(data.existingEntity.customerId){
                errors.push(LeadError.ALREADY_A_MEMBER);
                message = 'Converted leads cannot be updated.';
            }
        }
        if (input.dob) {
            if (moment(input.dob).isAfter(moment())) {
                errors.push(LeadError.INVALID_DOB);
                message = 'Please provide a valid date of birth.';
            }
        }
        if (input.phoneNumber) {
            const existingPhoneNumber = await this.repository.findOne({
                where: { gymId: input.gymId, phoneNumber: input.phoneNumber },
            });
            if (existingPhoneNumber && existingPhoneNumber?.id !== data.existingEntity?.id) {
                errors.push(LeadError.ALREADY_A_MEMBER);
                message = 'Phone number already registered for this gym.';
            }
        }
        if (input.email) {
            const existingPhoneNumber = await this.repository.findOne({ where: { gymId: input.gymId, email: input.email } });
            if (existingPhoneNumber && existingPhoneNumber?.id !== data.existingEntity?.id) {
                errors.push(LeadError.ALREADY_A_MEMBER);
                message = 'Email already registered for this gym.';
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
            const { existingEntity: lead } = data

            let oldPhoneNumber = lead.phoneCode + lead.phoneNumber
            let newPhoneNumber = input.phoneCode + input.phoneNumber

            const fields = ['firstName','middleName', 'lastName', 'email', 'phoneCode', 'phoneNumber',
                'dob', 'photo', 'source', 'gender', 'address', 'leadType', 'leadStatus', 'workStatus',
                'jobTitle', 'companyId', 'gymId', 'batchNo', 'externalId', 'marketingConsentSms',
                'marketingConsentEmail', 'cityId', 'stateId', 'countryId', 'status']

            for (const field of fields) {
                if(field in input){
                    lead[field] = input[field];
                }
            }

            if ('leadStatus' in input) {
                if (input.leadStatus !== lead.leadStatus) {
                    lead.leadStatusUpdatedAt = new Date();
                }
            }

            lead.lastUpdatedById = this.context.adminId;

            const validationErrors = await validate(lead);
            if (validationErrors && validationErrors[0]?.constraints) {
                return {
                    errors: [LeadError.INVALID_FIELD_FORMAT, ...resErrors],
                    errorMessage: "Please check the lead's fields format : " + validationErrors[0].constraints[Object.keys(validationErrors[0].constraints)[0]],
                    error: LeadError.INVALID_FIELD_FORMAT,
                };
            }

            if (input.contacts?.length) {
                lead.contacts = input.contacts;
            }

            let linkedAccounts: any[] = [];
            if (input.linkedAccounts) {
                linkedAccounts = map(input.linkedAccounts, (node) => {
                    let account = new LeadEntity();
                    if (node.id) {
                        account.id = node.id;
                    }
                    account.firstName = node.firstName;
                    account.lastName = node.lastName;
                    account.gender = node.gender;
                    account.customerId = node.customerId;
                    account.dob = node.dob || null;
                    account.email = node.email;
                    account.phoneCode = node.phoneCode;
                    account.phoneNumber = node.phoneNumber;
                    account.photo = node.photo;
                    account.leadType = input.leadType;
                    account.leadStatus = input.leadStatus;
                    account.source = input.source;
                    account.leadStatusUpdatedAt = new Date();
                    account.country = input.country;
                    account.marketingConsentSms = input.marketingConsentSms;
                    account.marketingConsentEmail = input.marketingConsentEmail;
                    account.gymId = input.gymId;
                    account.isParent = false;
                    account.cityId = lead.cityId;
                    account.stateId = lead.stateId;
                    account.countryId = lead.countryId;
                    account.lastUpdatedById = this.context.adminId;
                    return account;
                });

                lead.linkedAccounts = linkedAccounts;
            }

            lead.lastUpdatedById = input.adminId || this.context.adminId;
            await this.connection.manager.save(lead);

            /**
             * Record Lead Timeline
             * */
            const leadTimeline: SaveLeadTimeline = {
                type: LeadTimelineType.LEAD_MODIFICATION,
                leadId: lead.id,
                gymId: lead.gymId,
                createdBy: input.adminId || this.context.adminId || '',
                leadDetails: JSON.stringify(lead),
            };
            await this.context.leadTimeline.save(leadTimeline);

            if (oldPhoneNumber !== newPhoneNumber) {
                let leadDetails = {
                    type: 'Lead',
                    oldPhoneNumber,
                    newPhoneNumber,
                };
                const leadTimeline: SaveLeadTimeline = {
                    type: LeadTimelineType.PHONE_NUMBER_UPDATED,
                    leadId: lead.id,
                    gymId: lead.gymId,
                    createdBy: input.adminId || this.context.adminId || '',
                    leadDetails: JSON.stringify(leadDetails),
                };
                await this.context.leadTimeline.save(leadTimeline);
            }

            return this.successResponse(lead)
        } catch (error:any) {
            console.log(error)
            return { errors: [error.message], errorMessage, error: resErrors[0] };
        }
    }

    async deleteValidate(input: any) {
        let errors = [];
        let message = null;
        let data: any = null;
        data = {
            existingEntity: await this.repository.findOne({ where: { id: input.id } }),
        };
        if (!data.existingEntity) {
            errors.push(LeadError.INVALID_ID);
        } else {
            if (!(await accessRulesByRoleHierarchy(this.context, {
                    gymId: input.gymId || data.existingEntity.gymId,
                }))) {
                errors.push(LeadError.NOT_ALLOWED);
                message = 'Not allowed to delete lead';
                return { errors, data, message };
            }
            if(data.existingEntity.customerId){
                errors.push(LeadError.NOT_ALLOWED);
                message = 'Cannot delete leads converted to a customer.';
                return { errors, data, message };
            }
        }
        return { errors, data, message };
    }

    async deleteLead(id:string){
        const { data, errors, message } = await this.deleteValidate({ id });
        if (!isEmpty(errors)) {
            return { status: false, error: errors[0], errorMessage: message, errors };
        }
        try {
            const lead = data.existingEntity;
            lead.status = Status.INACTIVE;
            await this.connection.manager.transaction(async (transactionalEntityManager: any) => {
                await transactionalEntityManager.save(lead);
            });
            return { status: true };
        } catch (error: any) {
            console.log('deleteLead:', error);
            errors.push(LeadError.INTERNAL_SERVER_ERROR);
            return { status: false, error: errors[0], errorMessage: error.message, errors };
        }
    }

    /**
     * Clone parent/child leads on gyms where champion membership applies.
     * */
    // async syncLeadWithBrandGyms(gymId:string, options:any = {}){
    //     const customer:any = options.customer || {}
    //     const lastChampId:string = options.lastChampId || ''
    //     /**
    //      * Get only the customers having champion membership.
    //      * */
    //     const params = customer?.id ? { customerId:customer.id, champId:customer.champId } : {}
    //     const championMembers = await this.context.membershipUtils.getGymsWithChampionMembers(gymId, params)
    //     if(!championMembers){ return }
    //     /**
    //      * Refactor above championMembers object for parent/child if child lead has membership.
    //      * */
    //     for (const champId of Object.keys(championMembers)) {
    //         const championMember = championMembers[champId]
    //         const customer = await this.context.customer.repository.findOne({
    //             where: { id: championMember.membership.customerId }
    //         })
    //         championMembers[champId].isParent = customer.isParent
    //         championMembers[champId].parentCustomerId = customer.parentCustomerId
    //     }
    //
    //     /**
    //      * Loop through each champion member and clone its lead in associated gyms.
    //      * */
    //     for (const champId of Object.keys(championMembers)) {
    //         const championMember = championMembers[champId]
    //         let leads:any, gymIds:any = []
    //         if(lastChampId){
    //             leads = await this.context.lead.repository.find({
    //                 select: { gymId: true },
    //                 where: { champId: lastChampId, status: Status.ACTIVE }
    //             })
    //         }else{
    //             leads = await this.context.lead.repository.find({
    //                 select: { gymId: true },
    //                 where: { champId, gymId: In(championMember.associatedGymIds), status: Status.ACTIVE }
    //             })
    //         }
    //         gymIds = leads.map((lead: {gymId:string}) => lead.gymId)
    //         if( gymIds.length !== championMember.associatedGymIds){
    //             /**
    //              * Differentiate lead existence in gyms with its membership associated gyms .
    //              * */
    //             const leadNotExistInGymIds:any = difference(championMember.associatedGymIds,gymIds)
    //             /**
    //              * If difference is found, lead have an associated gym where it does'nt exist.
    //              * */
    //             if(leadNotExistInGymIds.length){
    //                 const membershipGymLead = await this.context.lead.repository.findOne({
    //                     where: { champId, gymId: championMember.membershipGymId }
    //                 })
    //                 for (const leadNotExistInGymId of leadNotExistInGymIds) {
    //                     if(championMember.isParent){
    //                         const exist = await this.context.lead.repository.findOne({
    //                             where: { customerId: championMember.membership.customerId, gymId: leadNotExistInGymId }
    //                         })
    //                         if(exist){
    //                             continue
    //                         }
    //                         await this.cloneChampionLead({gymId:leadNotExistInGymId, leadClone:membershipGymLead, champId})
    //                     }else{
    //                         /**
    //                          * Check if parent already exists (case for 2nd child where parent will already exist)
    //                          * */
    //                         let parentLead = await this.context.lead.repository.findOne({
    //                             where: { customerId:championMember.parentCustomerId, gymId: leadNotExistInGymId }
    //                         }), parentLeadCustomer:any = {}
    //                         if(!parentLead){
    //                             /**
    //                              * Create parent (case for 1st child)
    //                              * */
    //                             parentLead = await this.context.lead.repository.createQueryBuilder()
    //                                 .where('customer_id = :customerId',{customerId:championMember.parentCustomerId})
    //                                 .andWhere('gym_id = :gymId',{gymId:championMember.membershipGymId})
    //                                 .getOne()
    //                             const { lead, customer }:any = await this.cloneChampionLead({ gymId:leadNotExistInGymId, leadClone:parentLead })
    //                             parentLead = lead
    //                             parentLeadCustomer = customer
    //                         }
    //                         const exist = await this.context.lead.repository.findOne({
    //                             where: { customerId: championMember.membership.customerId, gymId: leadNotExistInGymId }
    //                         })
    //                         if(exist){
    //                             continue
    //                         }
    //                         await this.cloneChampionLead({gymId:leadNotExistInGymId, leadClone:membershipGymLead, leadId: parentLead.id, champId, parentCustomerId:parentLeadCustomer?.id})
    //                     }
    //                 }
    //             }
    //         }
    //     }
    //
    //     if(lastChampId){
    //         await this.connection.manager.query(`UPDATE leads SET champ_id = '${customer.champId}' WHERE champ_id = '${lastChampId}'`)
    //         await this.connection.manager.query(`UPDATE customers SET champ_id = '${customer.champId}' WHERE champ_id = '${lastChampId}'`)
    //     }
    // }

    /**
     * Clone parent/child leads on gyms where champion membership applies.
     * */
    async syncLeadWithBrandGyms(gymId:string, customerId = null){

        /**
         * Get only the customers having champion membership.
         * */
        const championMembers = await this.context.membershipUtils.getGymsWithChampionMembers({ gymId, customerId, status:membershipActiveStatuses() })
        if(isEmpty(championMembers)){ return }

        for (const championMember of championMembers) {
            const { customerId, associatedGymIds, isParent, parentCustomerId }:any = championMember
            for (const associatedGymId of associatedGymIds) {
                let parentLead:any = {}, parentCustomer:any = {}

                /**
                * Clone parent lead/customer if not exist.
                * */
                if(!isParent){
                    const _lcd:LeadCustomerDuplicate = await this.context.leadCustomerDuplicate.repository.findOne({
                        where: [{ customerId: parentCustomerId, gymId:associatedGymId },{ duplicateCustomerId: parentCustomerId, gymId:associatedGymId }]
                    })
                    if(!_lcd){
                        const _customer:Customer = await this.context.customer.repository.findOne({
                            relations: ['lead'],
                            where: { id:parentCustomerId }
                        })

                        const { lead, customer } = await this.cloneChampionLead({ gymId:associatedGymId, leadClone:_customer.lead, customerId:parentCustomerId })
                        parentLead = lead
                        parentCustomer = customer
                    }else{
                        parentLead = { id: _lcd.duplicateLeadId }
                        parentCustomer = { id: _lcd.duplicateCustomerId }
                    }
                }

                /**
                 * Clone lead/customer if not exist.
                 * */
                const lcd = await this.context.leadCustomerDuplicate.repository.findOne({
                    relations: ['lead'],
                    where: [{ customerId: customerId, gymId:associatedGymId },{ duplicateCustomerId: customerId, gymId:associatedGymId }]
                })
                if(!lcd){
                    const customer:Customer = await this.context.customer.repository.findOne({
                        relations: ['lead'],
                        where: { id:customerId }
                    })
                    await this.cloneChampionLead({ gymId:associatedGymId, leadClone:customer.lead, parentLeadId: parentLead?.id || null, parentCustomerId: parentCustomer?.id || null, customerId })
                }
            }
        }
    }

    async cloneChampionLead(input:CloneChampionLead):Promise<any> {
        try{
            const { gymId, customerId, parentLeadId, parentCustomerId, leadClone }:any = input
            const gym:Gym = await this.context.gym.repository.findOneBy({id:gymId})
            /**
             * Clone lead and bind with above created customer.
             * */
            let lead:any = new LeadEntity()
            for (const key of Object.keys(leadClone)) {
                if(!['id','createdAt','updatedAt','linkedAccounts','leadNo','externalId','batchNo'].includes(key)){
                    lead[key] = leadClone[key]
                }
            }

            lead.gymId = gymId
            lead.leadId = parentLeadId || null
            lead.description = 'Auto-generated lead to sync with champion membership'
            lead = await lead.save()

            /**
             * Clone customer.
             * */
            const customerClone = await this.context.customer.repository.findOneBy({ id: leadClone.customerId })
            let customer:any = new Customer()
            for (const key of Object.keys(customerClone)) {
                if (!['id', 'createdAt', 'updatedAt'].includes(key)) {
                    customer[key] = leadClone[key]
                }
            }

            customer.gymId = gymId
            customer.parentCustomerId = parentCustomerId || null
            customer.isParent = !customer.parentCustomerId
            customer.contactNumber = leadClone.phoneNumber
            customer.customerCode = await this.context.customer.generateNextCustomerCode(gym.prefix)
            customer.description = `Auto-generated customer to sync with champion membership ${gymId}`
            customer.leadId = lead.id
            customer = await customer.save()
            lead.customerId = customer.id

            const lcd = new LeadCustomerDuplicate()
            lcd.leadId = leadClone.id
            lcd.customerId = customerId
            lcd.duplicateLeadId = lead.id
            lcd.duplicateCustomerId = customer.id
            lcd.gymId = gymId
            await Promise.all([lead.save(),lcd.save()])

            return { lead, customer }
        }catch (e) {
            console.log('Error while cloning lead:',e)
        }

    }
}