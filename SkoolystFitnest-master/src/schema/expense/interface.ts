import {GlobalStatusType} from "../root/enum";

interface ExpenseInput {
    amount: number
    categoryId: string
}

export interface UpdateExpenseInput {
    id: string
    gymId: string
    amount: number
    date: Date
    categoryId: string
    status: GlobalStatusType
}

export interface CreateExpenseInput {
    gymId: string
    date: Date
    expenses: ExpenseInput[]
}

export interface ExpenseParams {
    gymId: string
    startDate: Date
    endDate: Date
    status: GlobalStatusType
    categoryId: string
}

export interface ExpenseStatsInput {
    start: Date
    end: Date
    gymId: string
    gmtOffset: number
}