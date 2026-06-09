import {CustomerGenderType, LeadSource, LeadStatus} from "../entity/root/enums";
interface LeadSeedInput {
    defaultAdminId:string
    defaultGymId1:string
    defaultLeadId1:string
    defaultLeadId2:string
    defaultLeadId3:string
    defaultCustomerId1:string
    defaultCustomerId2:string
    defaultCustomerId3:string
    defaultCountryId:string
    defaultStateId:string
    defaultCityId:string
}

export const leads = (input:LeadSeedInput) => [
    {
        id:input.defaultLeadId1,
        firstName: "Salman",
        lastName: "Kashfy",
        phoneCode: "92",
        phoneNumber: "2222222222",
        dob: new Date('1994-06-23'),
        source: LeadSource.CORPORATE,
        gender: CustomerGenderType.MALE,
        leadStatus: LeadStatus.COLD,
        gymId: input.defaultGymId1,
        countryId: input.defaultCountryId,
        stateId: input.defaultStateId,
        cityId: input.defaultCityId,
        email: "salmankashfy@gmail.com",
        address: "House no 127, Block 10A Bahria town",
        customerId: input.defaultCustomerId1,
        createdById: input.defaultAdminId,
        lastUpdatedById: input.defaultAdminId
    },
    {
        id:input.defaultLeadId2,
        firstName: "Manahil",
        lastName: "Salman",
        phoneCode: "92",
        phoneNumber: "3333333333",
        dob: new Date('1999-07-11'),
        source: LeadSource.CORPORATE,
        gender: CustomerGenderType.FEMALE,
        leadStatus: LeadStatus.COLD,
        gymId: input.defaultGymId1,
        countryId: input.defaultCountryId,
        stateId: input.defaultStateId,
        cityId: input.defaultCityId,
        email: "ms@yopmail.com",
        address: "House no 127, Block 10A Bahria town",
        isParent: false,
        leadId:input.defaultLeadId1,
        customerId: input.defaultCustomerId2,
        createdById: input.defaultAdminId,
        lastUpdatedById: input.defaultAdminId
    },
    {
        id:input.defaultLeadId3,
        firstName: "Sam",
        lastName: "Lake",
        phoneCode: "92",
        phoneNumber: "4444444444",
        dob: new Date('1986-03-15'),
        source: LeadSource.CORPORATE,
        gender: CustomerGenderType.RATHER_NOT_SAY,
        leadStatus: LeadStatus.COLD,
        gymId: input.defaultGymId1,
        countryId: input.defaultCountryId,
        stateId: input.defaultStateId,
        cityId: input.defaultCityId,
        email: "samlake@yopmail.com",
        address: "House no 127, Block 10A Bahria town",
        isParent: false,
        leadId:input.defaultLeadId1,
        customerId: input.defaultCustomerId3,
        createdById: input.defaultAdminId,
        lastUpdatedById: input.defaultAdminId
    },
]
