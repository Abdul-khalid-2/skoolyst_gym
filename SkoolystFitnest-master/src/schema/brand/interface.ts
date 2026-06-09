import {GlobalStatusType} from "../root/enum";

export interface BrandFilter {
    searchText?: string;
    status?: string;
    countryId?: string;
    appId?: string
}

export interface BrandInput {
    id?: string
    name: string
    email: string
    logo: string
    legalName: string
    phoneCode: string
    phoneNumber: string
    countryId:string
}

export interface UpdateBrandStatusInput {
    id: string
    status: GlobalStatusType
}