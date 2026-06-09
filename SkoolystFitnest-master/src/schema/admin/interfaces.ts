import {GenderType, Status} from '../../database/entity/root/enums';
import {Role} from "../../database/entity/Role";
import {GlobalStatusType} from "../root/enum";

export interface IInstructorAdminAccount {
    id: string;
    firstName: string;
    lastName: string|undefined;
    email: string;
    phoneCode: string;
    phoneNumber: string;
    password: string;
    countryId: string;
    brandId: string;
    gymId: string;
    status: Status;
    gender: GenderType;
    createdById: string;
    lastUpdatedById: string;
    roles: Role[] | [];
    gyms?: [string] | [];
    brands?: [string] | [];
}

// the interface used while sending email to a Admin
export interface IAdminEmailInput {
    email: string;
    password: string;
    userId: string;
    firstName: string;
    lastName: string;
    gymIds: string[];
    gymName: string;
    phoneNumber?: string;
    userType?: string;
}

export interface AdminFilter {
    searchText?: string;
    status: GlobalStatusType;
    gymId?: string;
    roleId?: string;
}

export interface InviteParams {
    password: string
    inviteLink: string
}

export interface DashboardStatsInput {
    start: Date
    end: Date
    gymId: string
}