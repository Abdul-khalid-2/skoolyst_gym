import BaseModel from '../baseModel';
import Context from '../context';
import {Expense as ExpenseEntity} from '../../database/entity/Expense';
import {Connection,Between} from "typeorm";
import {GlobalError, GlobalStatusType} from "../root/enum";
import {accessRulesByRoleHierarchy, addQueryBuilderFilters} from "../../shared/directives/DataRoleUtils";
import {isEmpty,first} from "lodash";
import {CreateExpenseInput, UpdateExpenseInput, ExpenseParams, ExpenseStatsInput} from "./interface";
import {PagingInterface} from "../../interfaces";
import moment from "moment";
import Money from "../../shared/lib/currency";

export default class Expense extends BaseModel {

    constructor(connection: Connection, context: Context) {
        super(connection, connection.getRepository(ExpenseEntity), context);
    }

    async index(paging:PagingInterface, params:ExpenseParams) {
        let query = this.repository.createQueryBuilder('e').innerJoinAndSelect('e.expenseCategory','c')
        const filteredQuery = await addQueryBuilderFilters(this.context, query, params, 'gym_id');
        query = filteredQuery.query;
        params = filteredQuery.params;
        query.andWhere('e.gymId = :gymId')
        if(params.startDate){
            query.andWhere('e.date >= :startDate');
        }
        if(params.endDate){
            query.andWhere('e.date <= :endDate');
        }
        if(params.status){
            query.andWhere('e.status = :status');
        }
        if(params.categoryId){
            query.andWhere('e.categoryId = :categoryId');
        }
        query.orderBy('e.createdAt','DESC')

        query.setParameters(params);
        return this.paginator(query, paging);
    }

    async saveValidate(input:any) {
        const errors: string[] = [];
        let errorMessage = '';
        const data:any = {
            existingEntity: input.id ? await this.getById(input.id) : null,
            gym: await this.context.gym.repository.findOne({
                relations: ['brand','brand.country'],
                where: {id: input.gymId}
            }),
        }

        if (!data.gym) {
            return this.formatErrors([GlobalError.GYM_NOT_FOUND],'Gym not found')
        }

        if (!(await accessRulesByRoleHierarchy(this.context, {gymId: data.gym.id}))) {
            return this.formatErrors([GlobalError.NOT_ALLOWED],'Permission denied!')
        }

        if (input.id) {
            if (!data.existingEntity) {
                return this.formatErrors([GlobalError.RECORD_NOT_FOUND],'Record not found')
            }
        }
        return {errors, data, errorMessage};
    }

    async create(input:CreateExpenseInput) {
        try {
            const {data, errors, errorMessage} = await this.saveValidate(input);
            if (!isEmpty(errors)) {
                return this.formatErrors(errors, errorMessage);
            }
            const {gym} = data
            const {country} = gym.brand
            const {date, gymId, expenses} = input
            const transaction = await this.connection.manager.transaction(async (transactionalEntityManager: any) => {
                const promises = []
                for (const _expense of expenses) {
                    const expense = new ExpenseEntity()
                    expense.gymId = gymId;
                    expense.date = date;
                    expense.amount = _expense.amount;
                    expense.categoryId = _expense.categoryId;
                    expense.currencyCode = country.currency.code;
                    expense.currencySymbol = country.currency.symbol;
                    expense.createdById = this.context.adminId;
                    expense.lastUpdatedById = this.context.adminId;
                    promises.push(transactionalEntityManager.save(expense))
                }
                await Promise.all(promises)
            });

            if (transaction && transaction.error && transaction.error.length > 0) {
                console.log(transaction.error);
                throw {message: transaction.error};
            }
            return this.successResponse(true);
        }catch (error:any) {
            console.log(error);
            return {errors: [GlobalError.INTERNAL_SERVER_ERROR], message: error.message};
        }
    }

    async update(input:UpdateExpenseInput) {
        try {
            const {data, errors, errorMessage} = await this.saveValidate(input);
            if (!isEmpty(errors)) {
                return this.formatErrors(errors, errorMessage);
            }
            const {existingEntity} = data
            const {date, gymId, amount, status, categoryId} = input
            const expense:ExpenseEntity = existingEntity;
            const transaction = await this.connection.manager.transaction(async (transactionalEntityManager: any) => {
                expense.date = date;
                expense.gymId = gymId;
                expense.amount = amount;
                expense.status = status;
                expense.categoryId = categoryId;
                expense.lastUpdatedById = this.context.adminId
                await transactionalEntityManager.save(expense);
            });

            if (transaction && transaction.error && transaction.error.length > 0) {
                console.log(transaction.error);
                throw {message: transaction.error};
            }
            return this.successResponse(expense);
        }catch (error:any) {
            console.log(error);
            return {errors: [GlobalError.INTERNAL_SERVER_ERROR], message: error.message};
        }
    }

    async totalExpense(input:ExpenseStatsInput): Promise<string|number>{
        const { start, end, gymId, gmtOffset } = input
        const startDate = moment(start).add(gmtOffset,'hours').toISOString().split('T')[0]
        const endDate = moment(end).add(gmtOffset,'hours').toISOString().split('T')[0]
        const expenses:ExpenseEntity[] = await this.repository.findBy({
            gymId,
            date: Between(startDate,endDate)
        })
        let amount:any = expenses.reduce((sum, expense) => sum + Number(expense.amount), 0)
        if(expenses.length){
            amount = Money.displayAmount(first(expenses)!.currencySymbol,Math.round(amount));
        }
        return amount
    }
}
