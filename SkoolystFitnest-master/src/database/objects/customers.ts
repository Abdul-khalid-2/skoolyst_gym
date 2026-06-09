import {CustomerGenderType} from "../entity/root/enums";

interface CustomerSeedInput {
    defaultAdminId:string
    defaultGymId1:string
    defaultLeadId1:string
    defaultLeadId2:string
    defaultLeadId3:string
    defaultCountryId:string
    defaultStateId:string
    defaultCityId:string
    defaultCustomerId1:string
    defaultCustomerId2:string
    defaultCustomerId3:string
}

export const customers = (input:CustomerSeedInput) => [
    {
        id: input.defaultCustomerId1,
        firstName: "Salman",
        lastName: "Kashfy",
        customerCode: "STF-1",
        phoneCode: "92",
        phoneNumber: "3322278636",
        dob: new Date('1994-06-23'),
        gender: CustomerGenderType.MALE,
        gymId: input.defaultGymId1,
        countryId: input.defaultCountryId,
        stateId: input.defaultStateId,
        cityId: input.defaultCityId,
        email: "salmankashfy@gmail.com",
        address: "House no 127, Block 10A Bahria town",
        isParent: true,
        leadId: input.defaultLeadId1,
        createdBy: input.defaultAdminId
    },
    {
        id: input.defaultCustomerId2,
        firstName: "Manahil",
        lastName: "Salman",
        customerCode: "STF-2",
        phoneCode: "92",
        phoneNumber: "3402392289",
        dob: new Date('1999-07-11'),
        gender: CustomerGenderType.FEMALE,
        gymId: input.defaultGymId1,
        countryId: input.defaultCountryId,
        stateId: input.defaultStateId,
        cityId: input.defaultCityId,
        email: "ms@gmail.com",
        address: "House no 127, Block 10A Bahria town",
        isParent: false,
        parentCustomerId:input.defaultCustomerId1,
        leadId: input.defaultLeadId2,
        createdBy: input.defaultAdminId
    },
    {
        id: input.defaultCustomerId3,
        firstName: "Sam",
        lastName: "Lake",
        customerCode: "STF-3",
        phoneCode: "92",
        phoneNumber: "4444444444",
        dob: new Date('1986-03-15'),
        gender: CustomerGenderType.RATHER_NOT_SAY,
        gymId: input.defaultGymId1,
        countryId: input.defaultCountryId,
        stateId: input.defaultStateId,
        cityId: input.defaultCityId,
        email: "samlake@yopmail.com",
        address: "House no 127, Block 10A Bahria town",
        isParent: false,
        parentCustomerId:input.defaultCustomerId1,
        leadId: input.defaultLeadId3,
        createdBy: input.defaultAdminId
    },
]
